// 匯入流程：選檔 → 整理成書 → 存進資料庫，並回報進度
import { ref } from 'vue'
import { toast } from 'vue-sonner'
import { demoDrafts } from '@/lib/demo'
import { planImport, type DraftBook } from '@/lib/importer'
import { importBooks, type ImportProgress } from '@/storage/library'

const busy = ref(false)
const progress = ref<ImportProgress | null>(null)

async function run(drafts: DraftBook[], skipped: string[] = []) {
  if (drafts.length === 0) {
    toast.error('沒有找到可以匯入的漫畫', {
      description: skipped.length ? `略過：${skipped.slice(0, 3).join('、')}${skipped.length > 3 ? ' 等' : ''}` : '支援圖片（jpg、png、webp）、ZIP 和 CBZ。',
    })
    return
  }
  busy.value = true
  try {
    const { imported, failed } = await importBooks(drafts, (p) => (progress.value = p))
    const problems = [...skipped, ...failed]
    if (imported.length) {
      toast.success(`匯入了 ${imported.length} 本`, {
        description: problems.length ? `有 ${problems.length} 個檔案略過：${problems.slice(0, 2).join('、')}` : undefined,
      })
    } else {
      toast.error('匯入失敗', { description: problems.slice(0, 3).join('、') })
    }
    return imported
  } catch (error) {
    // 最常見：手機空間不夠
    const quota = error instanceof Error && /quota/i.test(error.name + error.message)
    toast.error(quota ? '裝置空間不夠了' : '匯入時出了問題', {
      description: quota ? '先刪掉幾本看完的書，再試一次。' : error instanceof Error ? error.message : undefined,
    })
  } finally {
    busy.value = false
    progress.value = null
  }
}

export function useImporter() {
  async function importFiles(files: FileList | File[] | null) {
    if (!files || files.length === 0) return
    busy.value = true
    try {
      const plan = await planImport([...files])
      return await run(plan.books, plan.skipped)
    } finally {
      busy.value = false
    }
  }

  function importDemo() {
    return run(demoDrafts())
  }

  return { busy, progress, importFiles, importDemo }
}
