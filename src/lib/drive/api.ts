// 呼叫 Google Drive API：帶 token、限速、遇到「太快了」自動等一下再試
import { ImportStoppedError } from '@/lib/importer'
import { accessToken, forgetToken } from './auth'

const API = 'https://www.googleapis.com/drive/v3'
const SHORTCUT_MIME = 'application/vnd.google-apps.shortcut'

/** Google 連線過期（約一小時）或還沒連線：要使用者按按鈕重新連線 */
export class DriveAuthExpiredError extends ImportStoppedError {
  override name = 'DriveAuthExpiredError'
  constructor() {
    super('Google 連線過期了')
  }
}

export class DriveRequestError extends Error {
  override name = 'DriveRequestError'
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export interface DriveEntry {
  id: string
  name: string
  mimeType: string
  /** 位元組；資料夾和 Google 文件沒有 */
  size?: number
}

// 配額：每人每分鐘 325,000 單位，下載一次 200 單位，約每秒 27 次。抓每秒 16 次，留餘裕
const MIN_INTERVAL_MS = 1000 / 16
const MAX_ATTEMPTS = 6
let nextSlot = 0

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** 排隊：每個請求的開始時間至少間隔 MIN_INTERVAL_MS */
async function throttle() {
  const now = Date.now()
  const start = Math.max(now, nextSlot)
  nextSlot = start + MIN_INTERVAL_MS
  if (start > now) await sleep(start - now)
}

async function errorReason(response: Response): Promise<{ reason: string; message: string }> {
  try {
    const body = (await response.json()) as { error?: { message?: string; errors?: Array<{ reason?: string }> } }
    return { reason: body.error?.errors?.[0]?.reason ?? '', message: body.error?.message ?? '' }
  } catch {
    return { reason: '', message: '' }
  }
}

function backoff(attempt: number) {
  // 1、2、4、8、16 秒，再加最多 1 秒的亂數，避免一起重試
  return Math.min(16_000, 1000 * 2 ** attempt) + Math.random() * 1000
}

/** 帶著 Bearer token 打 Drive API；401 丟 DriveAuthExpiredError，限速和伺服器錯誤會自動重試 */
export async function driveFetch(url: string): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const token = accessToken()
    if (!token) throw new DriveAuthExpiredError()
    await throttle()

    let response: Response
    try {
      response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
    } catch {
      // 網路斷線：等一下再試，試太多次就放棄
      if (attempt + 1 >= MAX_ATTEMPTS) throw new DriveRequestError('連不上 Google，請檢查網路', 0)
      await sleep(backoff(attempt))
      continue
    }
    if (response.ok) return response

    if (response.status === 401) {
      forgetToken()
      throw new DriveAuthExpiredError()
    }
    const { reason, message } = await errorReason(response)
    const rateLimited =
      response.status === 429 || (response.status === 403 && /rateLimitExceeded|userRateLimitExceeded/.test(reason))
    if ((rateLimited || response.status >= 500) && attempt + 1 < MAX_ATTEMPTS) {
      await sleep(backoff(attempt))
      continue
    }
    if (response.status === 403 && /insufficient/i.test(reason + message)) {
      throw new DriveRequestError('沒有讀取雲端硬碟的權限：重新連線時，記得勾選「查看及下載 Google 雲端硬碟中的所有檔案」', 403)
    }
    if (response.status === 404) throw new DriveRequestError('找不到這個檔案或資料夾，可能已經被移動或刪除', 404)
    throw new DriveRequestError(message || `Google 回應錯誤（${response.status}）`, response.status)
  }
}

interface ListResponse {
  nextPageToken?: string
  files: Array<{
    id: string
    name: string
    mimeType: string
    size?: string
    shortcutDetails?: { targetId: string; targetMimeType: string }
  }>
}

/** 列出資料夾裡的東西（不含垃圾桶）；捷徑會換成它指向的檔案或資料夾 */
export async function listChildren(folderId: string): Promise<DriveEntry[]> {
  const entries: DriveEntry[] = []
  let pageToken: string | undefined
  do {
    const params = new URLSearchParams({
      q: `'${folderId.replace(/['\\]/g, '\\$&')}' in parents and trashed = false`,
      fields: 'nextPageToken,files(id,name,mimeType,size,shortcutDetails(targetId,targetMimeType))',
      pageSize: '1000',
      spaces: 'drive',
    })
    if (pageToken) params.set('pageToken', pageToken)
    const data = (await (await driveFetch(`${API}/files?${params}`)).json()) as ListResponse
    for (const file of data.files) {
      if (file.mimeType === SHORTCUT_MIME && file.shortcutDetails) {
        entries.push({ id: file.shortcutDetails.targetId, name: file.name, mimeType: file.shortcutDetails.targetMimeType })
      } else {
        entries.push({ id: file.id, name: file.name, mimeType: file.mimeType, size: file.size ? Number(file.size) : undefined })
      }
    }
    pageToken = data.nextPageToken
  } while (pageToken)
  return entries
}

/** 下載一個檔案的內容 */
export async function downloadBlob(fileId: string): Promise<Blob> {
  const response = await driveFetch(`${API}/files/${encodeURIComponent(fileId)}?alt=media`)
  return response.blob()
}
