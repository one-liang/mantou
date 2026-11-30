// 瀏覽器內建資料庫（IndexedDB）的結構，用 Dexie 操作
// UI 不要直接 import 這個檔案，一律透過 ./library.ts，v0.2 才能在那一層加上雲端同步
import Dexie, { type EntityTable } from 'dexie'

export type ReadingMode = 'paged' | 'scroll'
export type ReadingDirection = 'rtl' | 'ltr'

export interface ReaderSettings {
  mode: ReadingMode
  direction: ReadingDirection
}

export interface Progress {
  /** 從 0 開始的頁碼 */
  page: number
  updatedAt: number
}

export interface Series {
  id: string
  title: string
  /** 比對同名作品用 */
  key: string
  createdAt: number
  updatedAt: number
}

export interface Book {
  id: string
  seriesId: string
  title: string
  pageCount: number
  /** 小封面（約 360px 寬） */
  cover: Blob
  /** 封面主色，十六進位 */
  coverColor: string
  /** 書的指紋：v0.2 跨裝置認同一本書用 */
  fingerprint: string
  sizeBytes: number
  createdAt: number
  updatedAt: number
  lastReadAt: number | null
  progress: Progress | null
  readerSettings: ReaderSettings | null
}

export interface PageRecord {
  bookId: string
  index: number
  name: string
  blob: Blob
}

export const db = new Dexie('mantou') as Dexie & {
  series: EntityTable<Series, 'id'>
  books: EntityTable<Book, 'id'>
  pages: Dexie.Table<PageRecord, [string, number]>
}

db.version(1).stores({
  series: 'id, key, updatedAt',
  books: 'id, seriesId, lastReadAt, createdAt, fingerprint',
  pages: '[bookId+index], bookId',
})
