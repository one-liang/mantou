// 把使用者選的檔案整理成「一本一本的書」
import { listZipEntries, readZipEntry } from './zip'
import {
  baseName,
  inferSeriesTitle,
  isArchiveName,
  isImageName,
  mimeFromName,
  naturalSortBy,
  normalizeText,
  stripExtension,
} from './naming'

export interface PageSource {
  name: string
  load: () => Promise<Blob>
}

/** 書是從哪裡匯入的：雲端來的書記住來源，重新匯入時才能跳過已經有的卷 */
export interface BookSource {
  kind: 'drive'
  /** Google 雲端硬碟上這一卷的資料夾 id */
  id: string
}

export interface DraftBook {
  title: string
  /** null = 從檔名和資料夾看不出作品名，匯入前要問使用者 */
  seriesTitle: string | null
  pages: PageSource[]
  source?: BookSource
}

/** 丟出這種錯誤會讓整批匯入停下來（例如雲端連線過期），已經匯入完成的書會保留 */
export class ImportStoppedError extends Error {
  override name = 'ImportStoppedError'
}

/** 拖進來的資料夾裡的檔案：瀏覽器不會幫我們填路徑，要自己帶著 */
export interface PickedFile {
  file: File
  path: string
}

export interface ImportPlan {
  books: DraftBook[]
  /** 無法辨識或讀取失敗的檔案，給使用者看 */
  skipped: string[]
}

export interface PathItem {
  path: string
  source: PageSource
  /** 這張圖所屬那一本的來源；同一本裡的圖都一樣 */
  bookSource?: BookSource
}

function dirOf(path: string): string {
  const index = path.replace(/\\/g, '/').lastIndexOf('/')
  return index < 0 ? '' : path.slice(0, index)
}

/**
 * 依資料夾分組：同一個資料夾裡的圖片 = 一本。
 * 書名 = 資料夾名；作品名 = 上一層資料夾名，沒有上一層就從書名推，推不出來是 null。
 */
export function groupIntoBooks(
  items: PathItem[],
  fallback: { title: string; seriesTitle?: string | null },
): DraftBook[] {
  const groups = new Map<string, PathItem[]>()
  for (const item of items) {
    const dir = dirOf(item.path)
    const list = groups.get(dir) ?? []
    list.push(item)
    groups.set(dir, list)
  }

  const books: DraftBook[] = []
  for (const [dir, groupItems] of groups) {
    const pages = naturalSortBy(groupItems, (i) => i.path).map((i) => i.source)
    const parent = dirOf(dir)
    const title = dir ? normalizeText(baseName(dir)) : fallback.title
    let seriesTitle: string | null = null
    if (fallback.seriesTitle !== undefined) seriesTitle = fallback.seriesTitle
    else if (parent) seriesTitle = normalizeText(baseName(parent))
    else if (dir) seriesTitle = inferSeriesTitle(title)
    const source = groupItems[0]?.bookSource
    books.push(source ? { title, seriesTitle, pages, source } : { title, seriesTitle, pages })
  }
  return naturalSortBy(books, (b) => `${b.seriesTitle ?? ''}/${b.title}`)
}

async function planArchive(file: File, relativePath: string): Promise<DraftBook[]> {
  const entries = (await listZipEntries(file)).filter((e) => isImageName(e.name))
  if (entries.length === 0) return []
  const stem = normalizeText(stripExtension(file.name))
  const items: PathItem[] = entries.map((entry) => ({
    path: entry.name,
    source: { name: entry.name, load: () => readZipEntry(file, entry, mimeFromName(entry.name)) },
  }))

  const dirs = new Set(items.map((i) => dirOf(i.path)))
  const parentDir = dirOf(relativePath)
  if (dirs.size <= 1) {
    // 一個壓縮檔 = 一本；檔名看不出作品名就看裡面的資料夾名
    const innerDir = [...dirs][0] ?? ''
    const seriesTitle = parentDir
      ? normalizeText(baseName(parentDir))
      : (inferSeriesTitle(stem) ?? (innerDir ? inferSeriesTitle(baseName(innerDir)) : null))
    const pages = naturalSortBy(items, (i) => i.path).map((i) => i.source)
    return [{ title: stem, seriesTitle, pages }]
  }
  // 壓縮檔裡有多個資料夾：每個資料夾一本，作品名用壓縮檔名
  const seriesTitle = parentDir ? normalizeText(baseName(parentDir)) : inferSeriesTitle(stem)
  return groupIntoBooks(items, { title: stem, seriesTitle })
}

function looseTitle(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `匯入的圖片 ${now.getMonth() + 1}/${now.getDate()} ${pad(now.getHours())}:${pad(now.getMinutes())}`
}

export async function planImport(inputs: Array<File | PickedFile>): Promise<ImportPlan> {
  const skipped: string[] = []
  const imageItems: PathItem[] = []
  const books: DraftBook[] = []

  for (const input of inputs) {
    const { file, path } = input instanceof File ? { file: input, path: input.webkitRelativePath || input.name } : input
    if (isImageName(path)) {
      imageItems.push({ path, source: { name: file.name, load: async () => file } })
    } else if (isArchiveName(path)) {
      try {
        const archiveBooks = await planArchive(file, path)
        if (archiveBooks.length === 0) skipped.push(`${file.name}（裡面沒有圖片）`)
        books.push(...archiveBooks)
      } catch (error) {
        skipped.push(`${file.name}（${error instanceof Error ? error.message : '讀取失敗'}）`)
      }
    } else if (!path.split('/').some((p) => p.startsWith('.'))) {
      skipped.push(file.name)
    }
  }

  if (imageItems.length > 0) {
    books.push(...groupIntoBooks(imageItems, { title: looseTitle() }))
  }
  return { books, skipped }
}
