// 瀏覽器內建資料庫（IndexedDB）的結構，用 Dexie 操作
// UI 不要直接 import 這個檔案，一律透過 ./library.ts，v0.2 才能在那一層加上雲端同步
import Dexie, { type EntityTable } from 'dexie'
import type { BookSource } from '@/lib/importer'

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
  /** 從 Google 雲端硬碟匯入的書才有：記住是哪個資料夾，重新匯入時跳過 */
  source?: BookSource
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

// v2：加上「從哪裡匯入」的索引（Google 雲端硬碟的資料夾 id），舊資料不用轉換
db.version(2).stores({
  books: 'id, seriesId, lastReadAt, createdAt, fingerprint, source.id',
})
