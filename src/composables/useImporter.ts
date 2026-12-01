// 匯入流程：選檔 → 整理成書 → 存進資料庫，並回報進度
import { ref } from 'vue'
import { toast } from 'vue-sonner'
import { demoDrafts } from '@/lib/demo'
import { planImport, type DraftBook, type ImportPlan, type PickedFile } from '@/lib/importer'
import { importBooks, type ImportProgress, type ImportResult } from '@/storage/library'

const busy = ref(false)
const progress = ref<ImportProgress | null>(null)
/** 有書看不出作品名：先停在這裡，等使用者在匯入面板選好作品 */
const pending = ref<ImportPlan | null>(null)
/** 問完作品名、匯入結束後要通知誰（例如雲端匯入要知道有沒有中途停下來） */
let pendingDone: ((result: ImportResult | undefined) => void) | null = null

/** 匯入可能要好幾分鐘：請手機不要自動關螢幕，不然下載會停 */
async function keepScreenOn(): Promise<{ release: () => Promise<void> } | null> {
  try {
    return (await navigator.wakeLock?.request('screen')) ?? null
  } catch {
    return null
  }
}

async function run(drafts: DraftBook[], skipped: string[] = []): Promise<ImportResult | undefined> {
  if (drafts.length === 0) {
    toast.error('沒有找到可以匯入的漫畫', {
      description: skipped.length ? `略過：${skipped.slice(0, 3).join('、')}${skipped.length > 3 ? ' 等' : ''}` : '支援圖片（jpg、png、webp）、ZIP 和 CBZ。',
    })
    return
  }
  busy.value = true
  const screenLock = await keepScreenOn()
  try {
    const result = await importBooks(drafts, (p) => (progress.value = p))
    const { imported, failed, stopped } = result
    const problems = [...skipped, ...failed]
    if (stopped) {
      // 中途停下來（例如 Google 連線過期）：畫面上會顯示「繼續匯入」，這裡只先告知
      toast.error(stopped.message, {
        description: `已匯入 ${imported.length} 本。按「繼續匯入」重新連線，已經匯入的卷不會重抓。`,
      })
    } else if (imported.length) {
      toast.success(`匯入了 ${imported.length} 本`, {
        description: problems.length ? `有 ${problems.length} 個檔案略過：${problems.slice(0, 2).join('、')}` : undefined,
      })
    } else {
      toast.error('匯入失敗', { description: problems.slice(0, 3).join('、') })
    }
    return result
  } catch (error) {
    // 最常見：手機空間不夠
    const quota = error instanceof Error && /quota/i.test(error.name + error.message)
    toast.error(quota ? '裝置空間不夠了' : '匯入時出了問題', {
      description: quota ? '先刪掉幾本看完的書，再試一次。' : error instanceof Error ? error.message : undefined,
    })
  } finally {
    busy.value = false
    progress.value = null
    void screenLock?.release().catch(() => {})
  }
}

export function useImporter() {
  async function importFiles(files: FileList | Array<File | PickedFile> | null) {
    if (!files || files.length === 0) return
    busy.value = true
    try {
      return await importPlan(await planImport([...files]))
    } finally {
      busy.value = false
    }
  }

  /**
   * 已經整理好的書（例如從 Google 雲端硬碟來的）：看不出作品名就先問，不然直接匯入。
   * onDone 在真的匯入完才呼叫（要先問作品名的話，是使用者選好、匯入完之後）。
   */
  async function importPlan(plan: ImportPlan, onDone?: (result: ImportResult | undefined) => void) {
    if (plan.books.some((b) => b.seriesTitle === null)) {
      pending.value = plan
      pendingDone = onDone ?? null
      return
    }
    const result = await run(plan.books, plan.skipped)
    onDone?.(result)
    return result
  }

  /** 使用者選好作品後，把看不出作品名的書都放進去再匯入 */
  async function confirmPending(seriesTitle: string) {
    const plan = pending.value
    const done = pendingDone
    pending.value = null
    pendingDone = null
    if (!plan) return
    const result = await run(
      plan.books.map((b) => (b.seriesTitle === null ? { ...b, seriesTitle } : b)),
      plan.skipped,
    )
    done?.(result)
    return result
  }

  function cancelPending() {
    pending.value = null
    pendingDone = null
  }

  function importDemo() {
    return run(demoDrafts())
  }

  return { busy, progress, pending, importFiles, importPlan, confirmPending, cancelPending, importDemo }
}
