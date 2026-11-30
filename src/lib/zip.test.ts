import { strToU8, zipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { listZipEntries, readZipEntry } from './zip'

function makeZip(level: 0 | 6) {
  const bytes = zipSync(
    {
      '作品/第01卷/001.jpg': strToU8('page-one'),
      '作品/第01卷/002.jpg': strToU8('page-two'.repeat(50)),
      '作品/第01卷/': new Uint8Array(),
    },
    { level },
  )
  return new Blob([bytes as Uint8Array<ArrayBuffer>])
}

describe('ZIP 讀取', () => {
  it.each([
    ['未壓縮（CBZ 常見）', 0 as const],
    ['Deflate 壓縮', 6 as const],
  ])('%s：列出檔案並讀出內容', async (_label, level) => {
    const blob = makeZip(level)
    const entries = await listZipEntries(blob)
    expect(entries.map((e) => e.name)).toEqual(['作品/第01卷/001.jpg', '作品/第01卷/002.jpg'])

    const second = await readZipEntry(blob, entries[1]!, 'image/jpeg')
    expect(second.type).toBe('image/jpeg')
    expect(await second.text()).toBe('page-two'.repeat(50))
  })

  it('不是 ZIP 時給出看得懂的錯誤', async () => {
    await expect(listZipEntries(new Blob(['hello']))).rejects.toThrow('不是有效的 ZIP')
  })
})
