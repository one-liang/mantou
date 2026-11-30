// 閱讀器的頁面圖片：只把目前頁附近的幾頁轉成網址，離太遠的就釋放記憶體
import { onScopeDispose, reactive } from 'vue'
import { getPage } from '@/storage/library'

export interface PageSize {
  width: number
  height: number
}

export function usePageUrls(bookId: string, pageCount: number) {
  const urls = reactive(new Map<number, string>())
  const sizes = reactive(new Map<number, PageSize>())
  const loading = new Map<number, Promise<string | undefined>>()

  async function ensure(index: number): Promise<string | undefined> {
    if (index < 0 || index >= pageCount) return undefined
    const existing = urls.get(index)
    if (existing) return existing
    const pending = loading.get(index)
    if (pending) return pending
    const promise = getPage(bookId, index).then((blob) => {
      loading.delete(index)
      if (!blob) return undefined
      const url = URL.createObjectURL(blob)
      urls.set(index, url)
      return url
    })
    loading.set(index, promise)
    return promise
  }

  /** 預先載入 around 前 behind 頁、後 ahead 頁，並釋放更遠的 */
  function keepAround(around: number, behind = 2, ahead = 4, keep = 8) {
    for (let i = around - behind; i <= around + ahead; i++) void ensure(i)
    for (const index of [...urls.keys()]) {
      if (index < around - keep || index > around + keep) {
        URL.revokeObjectURL(urls.get(index)!)
        urls.delete(index)
      }
    }
  }

  function setSize(index: number, img: HTMLImageElement) {
    if (img.naturalWidth && !sizes.has(index)) sizes.set(index, { width: img.naturalWidth, height: img.naturalHeight })
  }

  onScopeDispose(() => {
    for (const url of urls.values()) URL.revokeObjectURL(url)
    urls.clear()
  })

  return { urls, sizes, ensure, keepAround, setSize }
}
