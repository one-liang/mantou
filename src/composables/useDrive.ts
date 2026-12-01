// 從 Google 雲端硬碟匯入：連線、一層層瀏覽資料夾、匯入前先算好要下載多少、匯入、連線過期時接著匯入
// 狀態放在模組層級：關掉匯入面板再打開，還停在剛剛的資料夾
import { ref, shallowRef } from 'vue'
import { useImporter } from '@/composables/useImporter'
import { downloadBlob, DriveAuthExpiredError, listChildren, type DriveEntry } from '@/lib/drive/api'
import { accessToken, connectDrive, isDriveConfigured, isGisLoaded, preloadGis, tokenTimeLeft } from '@/lib/drive/auth'
import { FOLDER_MIME, planDriveFolder, type DriveFolderRef, type DrivePlan } from '@/lib/drive/plan'
import { naturalSortBy } from '@/lib/naming'
import { importedSourceIds, storageEstimate, type ImportResult } from '@/storage/library'

export const DRIVE_ROOT: DriveFolderRef = { id: 'root', name: '我的雲端硬碟' }

export interface DriveReview {
  folder: DriveFolderRef
  plan: DrivePlan
  /** 這次真的要匯入的書（已經在書架上的卷跳過） */
  books: DrivePlan['books']
  alreadyCount: number
  bytes: number
  pageCount: number
  seriesCount: number
  /** 這台裝置還剩多少空間；瀏覽器不告訴我們時是 null */
  freeBytes: number | null
}

export type DrivePhase =
  | { kind: 'browse' }
  | { kind: 'planning'; folder: DriveFolderRef; scanned: number }
  | { kind: 'review'; review: DriveReview }
  | { kind: 'stopped'; folder: DriveFolderRef; parentName?: string; importedCount: number }

const ready = ref(isGisLoaded())
const connected = ref(false)
const connecting = ref(false)
const error = ref<string | null>(null)
const trail = ref<DriveFolderRef[]>([DRIVE_ROOT])
const entries = shallowRef<DriveEntry[] | null>(null)
const loading = ref(false)
const phase = shallowRef<DrivePhase>({ kind: 'browse' })
const importedIds = shallowRef<Set<string>>(new Set())
/** 每完成一次雲端匯入加一，匯入面板看到就自己關起來 */
const completed = ref(0)
let loadTicket = 0

function messageOf(e: unknown): string {
  return e instanceof Error ? e.message : '發生了沒預期的錯誤，請再試一次'
}

/** 連線過期就回到「請連線」畫面；其他錯誤顯示說明 */
function handleError(e: unknown) {
  if (e instanceof DriveAuthExpiredError) {
    connected.value = false
    error.value = 'Google 連線過期了（大約一小時會過期一次），再連一次就好。'
  } else {
    error.value = messageOf(e)
  }
}

function parentOf(index: number): string | undefined {
  const parent = trail.value[index - 1]
  return parent && parent.id !== DRIVE_ROOT.id ? parent.name : undefined
}

async function refreshImported() {
  importedIds.value = await importedSourceIds()
}

async function load() {
  const ticket = ++loadTicket
  const folder = trail.value[trail.value.length - 1]!
  loading.value = true
  error.value = null
  try {
    const [list] = await Promise.all([listChildren(folder.id), refreshImported()])
    if (ticket !== loadTicket) return
    entries.value = naturalSortBy(list, (e) => e.name)
  } catch (e) {
    if (ticket === loadTicket) handleError(e)
  } finally {
    if (ticket === loadTicket) loading.value = false
  }
}

async function planFolder(folder: DriveFolderRef, parentName: string | undefined): Promise<DriveReview> {
  phase.value = { kind: 'planning', folder, scanned: 0 }
  const plan = await planDriveFolder(
    folder,
    {
      listChildren,
      download: downloadBlob,
      onFolder: (scanned) => {
        if (phase.value.kind === 'planning') phase.value = { kind: 'planning', folder, scanned }
      },
    },
    parentName,
  )
  await refreshImported()
  const books = plan.books.filter((b) => !b.source || !importedIds.value.has(b.source.id))
  const estimate = await storageEstimate()
  return {
    folder,
    plan,
    books,
    alreadyCount: plan.books.length - books.length,
    bytes: books.reduce((sum, b) => sum + (b.source ? (plan.folderBytes[b.source.id] ?? 0) : 0), 0),
    pageCount: books.reduce((sum, b) => sum + b.pages.length, 0),
    seriesCount: new Set(books.map((b) => b.seriesTitle ?? '')).size,
    freeBytes: estimate && estimate.quota > 0 ? Math.max(0, estimate.quota - estimate.usage) : null,
  }
}

/** 空間夠不夠：留 5% 給封面和資料庫本身 */
export function hasRoomFor(review: DriveReview): boolean {
  return review.freeBytes === null || review.bytes * 1.05 <= review.freeBytes
}

export function useDrive() {
  const importer = useImporter()

  /** 匯入面板一打開就呼叫：先載入 Google 登入腳本，按「連線」時才能馬上跳出視窗 */
  function prepare() {
    connected.value = !!accessToken()
    if (!isDriveConfigured()) return
    preloadGis()
      .then(() => (ready.value = true))
      .catch((e) => (error.value = messageOf(e)))
  }

  /** 一定要在點擊事件裡直接呼叫（前面不能有 await），不然彈窗會被擋 */
  function connect(then: () => unknown = load): Promise<boolean> {
    error.value = null
    connecting.value = true
    return connectDrive()
      .then(async () => {
        connected.value = true
        connecting.value = false
        await then()
        return true
      })
      .catch((e) => {
        connecting.value = false
        handleError(e)
        return false
      })
  }

  function openFolder(entry: DriveEntry) {
    trail.value = [...trail.value, { id: entry.id, name: entry.name }]
    entries.value = null
    void load()
  }

  function goTo(index: number) {
    if (index === trail.value.length - 1) return
    trail.value = trail.value.slice(0, index + 1)
    entries.value = null
    phase.value = { kind: 'browse' }
    void load()
  }

  /** 「匯入這個資料夾」：先把整棵樹讀過一遍，算出幾部、幾卷、幾頁、多大 */
  async function review() {
    const index = trail.value.length - 1
    const folder = trail.value[index]!
    error.value = null
    try {
      phase.value = { kind: 'review', review: await planFolder(folder, parentOf(index)) }
    } catch (e) {
      phase.value = { kind: 'browse' }
      handleError(e)
    }
  }

  function backToBrowse() {
    phase.value = { kind: 'browse' }
  }

  function afterImport(folder: DriveFolderRef, parentName: string | undefined) {
    return (result: ImportResult | undefined) => {
      void refreshImported()
      if (result?.stopped) {
        connected.value = !!accessToken()
        phase.value = { kind: 'stopped', folder, parentName, importedCount: result.imported.length }
      } else {
        phase.value = { kind: 'browse' }
        if (result?.imported.length) completed.value++
      }
    }
  }

  async function runImport(review: DriveReview, parentName: string | undefined): Promise<ImportResult | undefined> {
    return importer.importPlan({ books: review.books, skipped: review.plan.skipped }, afterImport(review.folder, parentName))
  }

  /**
   * 「開始匯入」：點擊事件裡直接呼叫。
   * token 剩不到 15 分鐘就先順手換一張新的（這時是使用者點擊，彈窗不會被擋），減少匯入到一半過期。
   */
  async function startImport(review: DriveReview): Promise<ImportResult | undefined> {
    const parentName = parentOf(trail.value.length - 1)
    if (tokenTimeLeft() < 15 * 60_000) {
      let result: ImportResult | undefined
      const ok = await connect(async () => {
        result = await runImport(review, parentName)
      })
      return ok ? result : undefined
    }
    try {
      return await runImport(review, parentName)
    } catch (e) {
      handleError(e)
    }
  }

  /** 匯入到一半連線過期：重新連線後重讀資料夾，跳過已經匯入的卷，直接接著匯入 */
  function resume(): Promise<ImportResult | undefined> {
    const stopped = phase.value
    if (stopped.kind !== 'stopped') return Promise.resolve(undefined)
    let result: ImportResult | undefined
    return connect(async () => {
      try {
        const next = await planFolder(stopped.folder, stopped.parentName)
        if (next.books.length === 0) {
          phase.value = { kind: 'browse' }
          return
        }
        result = await importer.importPlan(
          { books: next.books, skipped: next.plan.skipped },
          afterImport(stopped.folder, stopped.parentName),
        )
      } catch (e) {
        phase.value = stopped
        handleError(e)
      }
    }).then(() => result)
  }

  return {
    configured: isDriveConfigured(),
    ready,
    connected,
    connecting,
    error,
    trail,
    entries,
    loading,
    phase,
    importedIds,
    completed,
    prepare,
    connect,
    load,
    openFolder,
    goTo,
    review,
    backToBrowse,
    startImport,
    resume,
  }
}

export const isFolder = (entry: DriveEntry) => entry.mimeType === FOLDER_MIME
