// 書庫的所有讀寫都走這裡。UI 只呼叫這些函式，不直接碰資料庫。
// v0.2 會在這一層加上 Supabase 同步（進度、書庫清單），UI 不用改。
import { liveQuery } from 'dexie'
import { fingerprint, makeCover } from '@/lib/images'
import { ImportStoppedError, type DraftBook } from '@/lib/importer'
import { naturalCompare, seriesKey } from '@/lib/naming'
import { db, type Book, type ReaderSettings, type Series } from './db'

export type { Book, ReaderSettings, Series } from './db'
export type { ReadingDirection, ReadingMode } from './db'

export interface ShelfSeries {
  series: Series
  books: Book[]
  lastReadAt: number
}

export interface LibrarySnapshot {
  shelves: ShelfSeries[]
  /** 最近在看、還沒看完的那本 */
  current: Book | null
  bookCount: number
}

export function isFinished(book: Book): boolean {
  return !!book.progress && book.progress.page >= book.pageCount - 1
}

export function pagesLeft(book: Book): number {
  const read = book.progress ? book.progress.page + 1 : 0
  return Math.max(0, book.pageCount - read)
}

async function readSnapshot(): Promise<LibrarySnapshot> {
  const [seriesList, books] = await Promise.all([db.series.toArray(), db.books.toArray()])
  const bySeries = new Map<string, Book[]>()
  for (const book of books) {
    const list = bySeries.get(book.seriesId) ?? []
    list.push(book)
    bySeries.set(book.seriesId, list)
  }
  const shelves: ShelfSeries[] = seriesList
    .map((series) => {
      const list = (bySeries.get(series.id) ?? []).sort((a, b) => naturalCompare(a.title, b.title))
      const lastReadAt = Math.max(0, ...list.map((b) => b.lastReadAt ?? 0))
      return { series, books: list, lastReadAt }
    })
    .filter((s) => s.books.length > 0)

  const current =
    books
      .filter((b) => b.lastReadAt && !isFinished(b))
      .sort((a, b) => (b.lastReadAt ?? 0) - (a.lastReadAt ?? 0))[0] ?? null

  return { shelves, current, bookCount: books.length }
}

/** 會自動更新的書庫內容（資料一變，畫面就跟著變） */
export function observeLibrary() {
  return liveQuery(readSnapshot)
}

export function observeBook(id: string) {
  return liveQuery(() => db.books.get(id))
}

export async function getBook(id: string): Promise<Book | undefined> {
  return db.books.get(id)
}

export async function getSeriesBooks(seriesId: string): Promise<Book[]> {
  const books = await db.books.where('seriesId').equals(seriesId).toArray()
  return books.sort((a, b) => naturalCompare(a.title, b.title))
}

export async function getPage(bookId: string, index: number): Promise<Blob | undefined> {
  const record = await db.pages.get([bookId, index])
  return record?.blob
}

export async function saveProgress(bookId: string, page: number): Promise<void> {
  const now = Date.now()
  await db.books.update(bookId, { progress: { page, updatedAt: now }, lastReadAt: now, updatedAt: now })
}

export async function saveReaderSettings(bookId: string, settings: ReaderSettings): Promise<void> {
  await db.books.update(bookId, { readerSettings: settings, updatedAt: Date.now() })
}

export async function renameBook(bookId: string, title: string): Promise<void> {
  const clean = title.trim()
  if (clean) await db.books.update(bookId, { title: clean, updatedAt: Date.now() })
}

/** 改作品名；改成跟另一部作品同名時，兩部直接合併成一部 */
export async function renameSeries(seriesId: string, title: string): Promise<'renamed' | 'merged'> {
  const clean = title.trim()
  if (!clean) return 'renamed'
  const twin = (await db.series.where('key').equals(seriesKey(clean)).toArray()).find((s) => s.id !== seriesId)
  if (twin) {
    await moveBooks(await db.books.where('seriesId').equals(seriesId).primaryKeys(), twin.title)
    return 'merged'
  }
  await db.series.update(seriesId, { title: clean, key: seriesKey(clean), updatedAt: Date.now() })
  return 'renamed'
}

/** 把幾本書移到某部作品（同名就併進去，沒有就新建）；搬空的作品順手刪掉 */
export async function moveBooks(bookIds: string[], seriesTitle: string): Promise<void> {
  const clean = seriesTitle.trim()
  if (!clean || bookIds.length === 0) return
  await db.transaction('rw', db.books, db.series, async () => {
    const targetId = await findOrCreateSeries(clean)
    const now = Date.now()
    const emptied = new Set<string>()
    for (const book of await db.books.bulkGet(bookIds)) {
      if (!book || book.seriesId === targetId) continue
      emptied.add(book.seriesId)
      await db.books.update(book.id, { seriesId: targetId, updatedAt: now })
    }
    await db.series.update(targetId, { updatedAt: now })
    for (const id of emptied) {
      if ((await db.books.where('seriesId').equals(id).count()) === 0) await db.series.delete(id)
    }
  })
}

export async function deleteBook(bookId: string): Promise<void> {
  await db.transaction('rw', db.books, db.pages, db.series, async () => {
    const book = await db.books.get(bookId)
    await db.pages.where('bookId').equals(bookId).delete()
    await db.books.delete(bookId)
    if (book && (await db.books.where('seriesId').equals(book.seriesId).count()) === 0) {
      await db.series.delete(book.seriesId)
    }
  })
}

export async function deleteSeries(seriesId: string): Promise<void> {
  const books = await db.books.where('seriesId').equals(seriesId).toArray()
  for (const book of books) await deleteBook(book.id)
  await db.series.delete(seriesId)
}

/** 瀏覽器給這個網站的空間：已用 / 上限 */
export async function storageEstimate(): Promise<{ usage: number; quota: number } | null> {
  if (!navigator.storage?.estimate) return null
  const { usage = 0, quota = 0 } = await navigator.storage.estimate()
  return { usage, quota }
}

/** 請瀏覽器不要在空間不足時自動清掉我們的資料 */
export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false
  if (await navigator.storage.persisted()) return true
  return navigator.storage.persist()
}

/** 匯入時沒選作品的書放這裡 */
export const UNSORTED_SERIES = '未分類'

async function findOrCreateSeries(title: string): Promise<string> {
  const key = seriesKey(title)
  const existing = await db.series.where('key').equals(key).first()
  if (existing) return existing.id
  const now = Date.now()
  const id = crypto.randomUUID()
  await db.series.add({ id, title, key, createdAt: now, updatedAt: now })
  return id
}

export interface ImportProgress {
  bookIndex: number
  bookCount: number
  bookTitle: string
  page: number
  pageCount: number
}

/** 已經從雲端匯入過的資料夾 id（書被刪掉就不算） */
export async function importedSourceIds(): Promise<Set<string>> {
  const keys = await db.books.orderBy('source.id').uniqueKeys()
  return new Set(keys.map(String))
}

const PAGE_BATCH = 16

export interface ImportResult {
  imported: string[]
  failed: string[]
  /** 整批中途停下來的原因（例如雲端連線過期）；停下來之前完成的書照樣保留 */
  stopped?: ImportStoppedError
}

/** 把整理好的書存進資料庫；回傳成功匯入的書 id */
export async function importBooks(
  drafts: DraftBook[],
  onProgress?: (progress: ImportProgress) => void,
): Promise<ImportResult> {
  void requestPersistentStorage()
  const imported: string[] = []
  const failed: string[] = []

  for (const [bookIndex, draft] of drafts.entries()) {
    const id = crypto.randomUUID()
    const report = (page: number) =>
      onProgress?.({ bookIndex, bookCount: drafts.length, bookTitle: draft.title, page, pageCount: draft.pages.length })
    try {
      report(0)
      let firstPage: Blob | null = null
      let sizeBytes = 0
      for (let start = 0; start < draft.pages.length; start += PAGE_BATCH) {
        const batch = draft.pages.slice(start, start + PAGE_BATCH)
        const blobs = await Promise.all(batch.map((p) => p.load()))
        firstPage ??= blobs[0] ?? null
        sizeBytes += blobs.reduce((sum, b) => sum + b.size, 0)
        await db.pages.bulkPut(blobs.map((blob, i) => ({ bookId: id, index: start + i, name: batch[i]!.name, blob })))
        report(Math.min(start + PAGE_BATCH, draft.pages.length))
      }
      if (!firstPage) throw new Error('沒有頁面')

      const [{ cover, color }, print] = await Promise.all([
        makeCover(firstPage),
        fingerprint(firstPage, draft.pages.length),
      ])
      const seriesId = await findOrCreateSeries(draft.seriesTitle ?? UNSORTED_SERIES)
      const now = Date.now()
      await db.books.add({
        id,
        seriesId,
        title: draft.title,
        pageCount: draft.pages.length,
        cover,
        coverColor: color,
        fingerprint: print,
        sizeBytes,
        createdAt: now,
        updatedAt: now,
        lastReadAt: null,
        progress: null,
        readerSettings: null,
        ...(draft.source ? { source: draft.source } : {}),
      })
      await db.series.update(seriesId, { updatedAt: now })
      imported.push(id)
    } catch (error) {
      await db.pages.where('bookId').equals(id).delete()
      if (error instanceof ImportStoppedError) return { imported, failed, stopped: error }
      failed.push(`${draft.title}（${error instanceof Error ? error.message : '匯入失敗'}）`)
    }
  }
  return { imported, failed }
}
