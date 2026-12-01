// 把雲端硬碟上選到的資料夾整理成「一本一本的書」：
// 走訪資料夾樹，每張圖變成「作品/卷/001.jpg」這種路徑，再交給本機匯入共用的 groupIntoBooks()
import { groupIntoBooks, type ImportPlan, type PathItem } from '@/lib/importer'
import { inferSeriesTitle, isArchiveName, isImageName, isJunkPath } from '@/lib/naming'
import type { DriveEntry } from './api'

export const FOLDER_MIME = 'application/vnd.google-apps.folder'

export interface DriveFolderRef {
  id: string
  name: string
}

export interface DrivePlan extends ImportPlan {
  /** 要下載的總大小（位元組，依雲端硬碟回報的檔案大小加總） */
  totalBytes: number
  pageCount: number
  seriesCount: number
  /** 每個卷資料夾的大小，跳過已匯入的卷後重算總大小用 */
  folderBytes: Record<string, number>
}

export interface DrivePlanDeps {
  listChildren: (folderId: string) => Promise<DriveEntry[]>
  download: (fileId: string) => Promise<Blob>
  /** 每打開一個資料夾回報一次，給畫面顯示「讀了幾個資料夾」 */
  onFolder?: (count: number) => void
}

/** 雲端硬碟的檔名可以有斜線，會被當成路徑分隔：換成全形 */
const safeName = (name: string) => name.replace(/[/\\]/g, '／')

/** 選到的資料夾往下最多打開幾層（書庫根 → 作品 → 卷） */
export const MAX_DEPTH = 3

/**
 * @param folder 使用者選的資料夾
 * @param parentName 它的上一層資料夾名（從麵包屑來，在根目錄時不給）：
 *   選到只叫「第01卷」的卷資料夾時，拿上一層當作品名
 */
export async function planDriveFolder(
  folder: DriveFolderRef,
  deps: DrivePlanDeps,
  parentName?: string,
): Promise<DrivePlan> {
  const items: PathItem[] = []
  const skipped: string[] = []
  let totalBytes = 0
  let opened = 0
  const folderBytes: Record<string, number> = {}

  const rootPath =
    parentName && inferSeriesTitle(folder.name) === null ? `${safeName(parentName)}/${safeName(folder.name)}` : safeName(folder.name)

  async function walk(folderId: string, path: string, depth: number): Promise<void> {
    const children = await deps.listChildren(folderId)
    deps.onFolder?.(++opened)
    const subfolders: Array<Promise<void>> = []
    for (const child of children) {
      const childPath = `${path}/${safeName(child.name)}`
      if (isJunkPath(child.name)) continue
      if (child.mimeType === FOLDER_MIME) {
        if (depth + 1 < MAX_DEPTH) subfolders.push(walk(child.id, childPath, depth + 1))
        else skipped.push(`${childPath}（資料夾太多層，請直接選更裡面的資料夾）`)
      } else if (isImageName(child.name)) {
        totalBytes += child.size ?? 0
        folderBytes[folderId] = (folderBytes[folderId] ?? 0) + (child.size ?? 0)
        items.push({
          path: childPath,
          source: { name: child.name, load: () => deps.download(child.id) },
          bookSource: { kind: 'drive', id: folderId },
        })
      } else if (isArchiveName(child.name)) {
        skipped.push(`${child.name}（雲端硬碟裡的 ZIP、CBZ 下一版才支援）`)
      } else {
        skipped.push(child.name)
      }
    }
    await Promise.all(subfolders)
  }

  await walk(folder.id, rootPath, 0)
  const books = groupIntoBooks(items, { title: folder.name })
  return {
    books,
    skipped,
    totalBytes,
    pageCount: items.length,
    seriesCount: new Set(books.map((b) => b.seriesTitle ?? '')).size,
    folderBytes,
  }
}
