// Google 登入（Google Identity Services 的 token model）：跳出小視窗授權，瀏覽器直接拿到 access token。
// 安全規則：token 和到期時間只放在這個模組的變數裡（記憶體），不寫進 localStorage、IndexedDB 或任何儲存；
// 關掉分頁就沒了，約一小時也會自己過期。
import { DRIVE_SCOPE, GIS_SCRIPT_URL, GOOGLE_CLIENT_ID } from './config'

interface TokenResponse {
  access_token: string
  expires_in: number | string
  scope: string
  error?: string
  error_description?: string
}

interface TokenClient {
  requestAccessToken(overrides?: { prompt?: string }): void
}

interface GoogleOAuth2 {
  initTokenClient(config: {
    client_id: string
    scope: string
    prompt?: string
    callback: (response: TokenResponse) => void
    error_callback?: (error: { type: string; message?: string }) => void
  }): TokenClient
  hasGrantedAllScopes(response: TokenResponse, scope: string): boolean
}

declare global {
  interface Window {
    google?: { accounts?: { oauth2?: GoogleOAuth2 } }
  }
}

/** 連線失敗：使用者關掉視窗、彈窗被擋、沒勾權限… message 是給人看的說明 */
export class DriveConnectError extends Error {
  override name = 'DriveConnectError'
}

// 只在記憶體裡
let token: string | null = null
let expiresAt = 0
let client: TokenClient | null = null
let waiting: { resolve: () => void; reject: (error: Error) => void } | null = null
let scriptLoading: Promise<void> | null = null

export const isDriveConfigured = () => GOOGLE_CLIENT_ID !== ''

/** 還有效的 token；快過期（剩不到 1 分鐘）就當作沒有，避免請求打到一半失效 */
export function accessToken(): string | null {
  return token && Date.now() < expiresAt - 60_000 ? token : null
}

/** token 還剩幾毫秒 */
export function tokenTimeLeft(): number {
  return accessToken() ? expiresAt - Date.now() : 0
}

export function forgetToken() {
  token = null
  expiresAt = 0
}

function gis(): GoogleOAuth2 | undefined {
  return window.google?.accounts?.oauth2
}

export function isGisLoaded(): boolean {
  return !!gis()
}

/**
 * 預先載入 Google 登入腳本。匯入面板一打開就呼叫：
 * 之後按「連線」時必須「同步」呼叫 requestAccessToken，不能先 await 載入，不然彈窗會被瀏覽器擋掉。
 */
export function preloadGis(): Promise<void> {
  if (gis()) return Promise.resolve()
  scriptLoading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = GIS_SCRIPT_URL
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      scriptLoading = null
      script.remove()
      reject(new DriveConnectError('載入 Google 登入失敗，請檢查網路後再試一次'))
    }
    document.head.appendChild(script)
  })
  return scriptLoading
}

function connectErrorMessage(type: string): string {
  if (type === 'popup_failed_to_open') return '登入視窗被瀏覽器擋住了：請允許這個網站開啟彈出式視窗，再按一次連線'
  if (type === 'popup_closed') return '登入視窗關掉了，還沒連上。要匯入的話再按一次連線'
  if (type === 'access_denied') return '你沒有同意讀取雲端硬碟，所以沒連上。要匯入的話再按一次連線，並按「繼續」'
  return `連線 Google 失敗（${type}），請再試一次`
}

function ensureClient(oauth2: GoogleOAuth2): TokenClient {
  client ??= oauth2.initTokenClient({
    client_id: GOOGLE_CLIENT_ID,
    scope: DRIVE_SCOPE,
    // 空字串：只有第一次會問同意，之後視窗閃一下就拿到新 token
    prompt: '',
    callback: (response) => {
      const pending = waiting
      waiting = null
      if (response.error) {
        pending?.reject(new DriveConnectError(connectErrorMessage(response.error)))
        return
      }
      if (!oauth2.hasGrantedAllScopes(response, DRIVE_SCOPE)) {
        pending?.reject(
          new DriveConnectError('還沒給讀取雲端硬碟的權限：再按一次連線，記得勾選「查看及下載 Google 雲端硬碟中的所有檔案」'),
        )
        return
      }
      token = response.access_token
      expiresAt = Date.now() + Number(response.expires_in) * 1000
      pending?.resolve()
    },
    error_callback: (error) => {
      const pending = waiting
      waiting = null
      pending?.reject(new DriveConnectError(connectErrorMessage(error.type)))
    },
  })
  return client
}

/**
 * 跳出 Google 授權小視窗。一定要在點擊事件裡直接呼叫（前面不能有 await），
 * 所以這個函式本身不是 async：彈窗在呼叫當下就打開，回傳的 Promise 等使用者按完。
 */
export function connectDrive(): Promise<void> {
  const oauth2 = gis()
  if (!isDriveConfigured()) return Promise.reject(new DriveConnectError('還沒設定 Google Client ID'))
  if (!oauth2) return Promise.reject(new DriveConnectError('Google 登入還在載入，等一下再按一次'))
  const tokenClient = ensureClient(oauth2)
  waiting?.reject(new DriveConnectError('已經重新開了一個登入視窗'))
  const result = new Promise<void>((resolve, reject) => {
    waiting = { resolve, reject }
  })
  tokenClient.requestAccessToken()
  return result
}
