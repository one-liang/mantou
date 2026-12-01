import { describe, expect, it } from 'vitest'
import type { DriveEntry } from './api'
import { FOLDER_MIME, planDriveFolder } from './plan'

// 假的雲端硬碟：資料夾 id → 裡面的東西
const folder = (id: string, name: string): DriveEntry => ({ id, name, mimeType: FOLDER_MIME })
const image = (id: string, name: string, size = 100): DriveEntry => ({ id, name, mimeType: 'image/jpeg', size })

const tree: Record<string, DriveEntry[]> = {
  lib: [folder('a', '葬送的芙莉蓮'), folder('b', '海賊王'), { id: 'doc', name: '清單', mimeType: 'application/vnd.google-apps.document' }],
  a: [folder('a2', '第02卷'), folder('a1', '第01卷')],
  a1: [image('a1-10', '10.jpg'), image('a1-2', '2.jpg'), image('a1-1', '1.jpg'), { id: 't', name: 'Thumbs.db', mimeType: 'application/octet-stream' }],
  a2: [image('a2-1', '001.jpg', 250)],
  b: [folder('b105', '海賊王 第105卷'), { id: 'cbz', name: '海賊王 第106卷.cbz', mimeType: 'application/zip', size: 9 }],
  b105: [image('b105-1', '001.png')],
}

function deps() {
  const listed: string[] = []
  return {
    listed,
    listChildren: async (id: string) => {
      listed.push(id)
      return tree[id] ?? []
    },
    download: async (id: string) => new Blob([id]),
  }
}

const summary = (books: Awaited<ReturnType<typeof planDriveFolder>>['books']) =>
  books.map((b) => [b.seriesTitle, b.title, b.pages.length, b.source?.id])

describe('planDriveFolder', () => {
  it('選書庫根：每部作品分開、每卷一本，作品名取作品資料夾', async () => {
    const plan = await planDriveFolder({ id: 'lib', name: '我的漫畫' }, deps())
    expect(summary(plan.books)).toEqual([
      ['海賊王', '海賊王 第105卷', 1, 'b105'],
      ['葬送的芙莉蓮', '第01卷', 3, 'a1'],
      ['葬送的芙莉蓮', '第02卷', 1, 'a2'],
    ])
    expect(plan).toMatchObject({ seriesCount: 2, pageCount: 5, totalBytes: 100 * 4 + 250 })
    expect(plan.folderBytes).toEqual({ a1: 300, a2: 250, b105: 100 })
    expect(plan.skipped).toEqual(['清單', '海賊王 第106卷.cbz（雲端硬碟裡的 ZIP、CBZ 下一版才支援）'])
  })

  it('選某部作品：卷照順序分好', async () => {
    const plan = await planDriveFolder({ id: 'a', name: '葬送的芙莉蓮' }, deps(), '我的漫畫')
    expect(summary(plan.books)).toEqual([
      ['葬送的芙莉蓮', '第01卷', 3, 'a1'],
      ['葬送的芙莉蓮', '第02卷', 1, 'a2'],
    ])
  })

  it('選只叫「第01卷」的卷資料夾：作品名用上一層資料夾', async () => {
    const plan = await planDriveFolder({ id: 'a1', name: '第01卷' }, deps(), '葬送的芙莉蓮')
    expect(summary(plan.books)).toEqual([['葬送的芙莉蓮', '第01卷', 3, 'a1']])
  })

  it('卷資料夾名裡就有作品名：從名字推，不用上一層', async () => {
    const plan = await planDriveFolder({ id: 'b105', name: '海賊王 第105卷' }, deps(), '某個分類')
    expect(summary(plan.books)).toEqual([['海賊王', '海賊王 第105卷', 1, 'b105']])
  })

  it('在根目錄選「第01卷」又沒有上一層：作品名留空，等使用者選', async () => {
    const plan = await planDriveFolder({ id: 'a1', name: '第01卷' }, deps())
    expect(plan.books[0]?.seriesTitle).toBeNull()
  })

  it('頁面依檔名自然排序，載入時下載對應的檔案', async () => {
    const plan = await planDriveFolder({ id: 'a1', name: '第01卷' }, deps(), '葬送的芙莉蓮')
    const pages = plan.books[0]!.pages
    expect(pages.map((p) => p.name)).toEqual(['1.jpg', '2.jpg', '10.jpg'])
    expect(await (await pages[2]!.load()).text()).toBe('a1-10')
  })

  it('最多往下打開 3 層資料夾，太深的列進略過清單', async () => {
    const d = deps()
    const deep: Record<string, DriveEntry[]> = {
      r: [folder('l1', '一')],
      l1: [folder('l2', '二')],
      l2: [folder('l3', '三'), image('x', '1.jpg')],
    }
    const plan = await planDriveFolder({ id: 'r', name: '根' }, { ...d, listChildren: async (id) => deep[id] ?? [] })
    expect(summary(plan.books)).toEqual([['一', '二', 1, 'l2']])
    expect(plan.skipped).toEqual(['根/一/二/三（資料夾太多層，請直接選更裡面的資料夾）'])
  })
})
