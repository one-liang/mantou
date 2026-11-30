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

  it('不支援的檔案列進略過清單', async () => {
    const plan = await planImport([fileFrom(strToU8('x'), 'book.pdf')])
    expect(plan.books).toHaveLength(0)
    expect(plan.skipped).toEqual(['book.pdf'])
  })
})
