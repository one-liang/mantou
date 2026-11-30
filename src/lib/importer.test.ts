import { strToU8, zipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { groupIntoBooks, planImport } from './importer'

const page = (path: string) => ({ path, source: { name: path, load: async () => new Blob([path]) } })

describe('groupIntoBooks', () => {
  it('作品/卷/頁 的資料夾結構：每個卷資料夾一本，作品名取上一層', () => {
    const books = groupIntoBooks(
      [page('作品/第02卷/001.jpg'), page('作品/第01卷/010.jpg'), page('作品/第01卷/002.jpg')],
      { title: 'x' },
    )
    expect(books.map((b) => [b.seriesTitle, b.title, b.pages.map((p) => p.name)])).toEqual([
      ['作品', '第01卷', ['作品/第01卷/002.jpg', '作品/第01卷/010.jpg']],
      ['作品', '第02卷', ['作品/第02卷/001.jpg']],
    ])
  })

  it('直接選單卷資料夾時，作品名從書名推', () => {
    const [book] = groupIntoBooks([page('海賊王 第105卷/001.jpg')], { title: 'x' })
    expect(book).toMatchObject({ title: '海賊王 第105卷', seriesTitle: '海賊王' })
  })

  it('資料夾只叫「第01卷」推不出作品名：作品名留空，等使用者選', () => {
    const books = groupIntoBooks([page('第02卷/001.jpg'), page('第01卷/001.jpg')], { title: 'x' })
    expect(books.map((b) => [b.title, b.seriesTitle])).toEqual([
      ['第01卷', null],
      ['第02卷', null],
    ])
  })

  it('沒有資料夾的散圖：作品名留空', () => {
    const [book] = groupIntoBooks([page('001.jpg')], { title: '匯入的圖片' })
    expect(book).toMatchObject({ title: '匯入的圖片', seriesTitle: null })
  })
})

function fileFrom(bytes: Uint8Array, name: string, relativePath = ''): File {
  const file = new File([bytes as Uint8Array<ArrayBuffer>], name)
  if (relativePath) Object.defineProperty(file, 'webkitRelativePath', { value: relativePath })
  return file
}

describe('planImport', () => {
  it('一個 CBZ = 一本，作品名從檔名推', async () => {
    const cbz = zipSync({ '10.jpg': strToU8('b'), '9.jpg': strToU8('a'), 'info.txt': strToU8('x') }, { level: 0 })
    const plan = await planImport([fileFrom(cbz, '葬送的芙莉蓮 第03卷.cbz')])
    expect(plan.books).toHaveLength(1)
    expect(plan.books[0]).toMatchObject({ title: '葬送的芙莉蓮 第03卷', seriesTitle: '葬送的芙莉蓮' })
    expect(plan.books[0]!.pages.map((p) => p.name)).toEqual(['9.jpg', '10.jpg'])
    expect(await (await plan.books[0]!.pages[0]!.load()).text()).toBe('a')
  })

  it('從資料夾選到的壓縮檔，作品名用所在資料夾', async () => {
    const zip = zipSync({ '001.png': strToU8('a') })
    const plan = await planImport([fileFrom(zip, 'v01.zip', '我的作品/v01.zip')])
    expect(plan.books[0]).toMatchObject({ title: 'v01', seriesTitle: '我的作品' })
  })

  it('拖進來的資料夾帶著路徑：作品/卷 結構照樣分好', async () => {
    const plan = await planImport([
      { file: fileFrom(strToU8('a'), '001.jpg'), path: '作品/第01卷/001.jpg' },
      { file: fileFrom(strToU8('b'), '001.jpg'), path: '作品/第02卷/001.jpg' },
    ])
    expect(plan.books.map((b) => [b.seriesTitle, b.title])).toEqual([
      ['作品', '第01卷'],
      ['作品', '第02卷'],
    ])
  })

  it('壓縮檔名看不出作品名時，改看裡面的資料夾名', async () => {
    const zip = zipSync({ '葬送的芙莉蓮 第01卷/001.jpg': strToU8('a') })
    const plan = await planImport([fileFrom(zip, 'v01.zip')])
    expect(plan.books[0]).toMatchObject({ title: 'v01', seriesTitle: '葬送的芙莉蓮' })
  })

  it('壓縮檔名和內容都看不出作品名：作品名留空', async () => {
    const zip = zipSync({ '001.jpg': strToU8('a') })
    const plan = await planImport([fileFrom(zip, '第03卷.cbz')])
    expect(plan.books[0]).toMatchObject({ title: '第03卷', seriesTitle: null })
  })

  it('不支援的檔案列進略過清單', async () => {
    const plan = await planImport([fileFrom(strToU8('x'), 'book.pdf')])
    expect(plan.books).toHaveLength(0)
    expect(plan.skipped).toEqual(['book.pdf'])
  })
})
