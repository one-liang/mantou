// 封面縮圖、封面主色、書的指紋

async function decode(blob: Blob, width?: number): Promise<ImageBitmap> {
  return width
    ? createImageBitmap(blob, { resizeWidth: width, resizeQuality: 'medium' })
    : createImageBitmap(blob)
}

function canvasFor(width: number, height: number): OffscreenCanvas | HTMLCanvasElement {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

async function toBlob(canvas: OffscreenCanvas | HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  if ('convertToBlob' in canvas) return canvas.convertToBlob({ type, quality })
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('縮圖產生失敗'))), type, quality),
  )
}

/** 產生封面縮圖並取主色 */
export async function makeCover(blob: Blob): Promise<{ cover: Blob; color: string }> {
  const bitmap = await decode(blob, 360)
  const canvas = canvasFor(bitmap.width, bitmap.height)
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()
  const cover = await toBlob(canvas, 'image/webp', 0.82)

  // 縮到很小再算顏色：飽和度越高的像素權重越大，避免整片白底灰字把顏色洗掉
  const small = canvasFor(24, 36)
  const sctx = small.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
  sctx.drawImage(canvas as CanvasImageSource, 0, 0, 24, 36)
  const { data } = sctx.getImageData(0, 0, 24, 36)
  let r = 0, g = 0, b = 0, total = 0
  for (let i = 0; i < data.length; i += 4) {
    const pr = data[i]!, pg = data[i + 1]!, pb = data[i + 2]!
    const max = Math.max(pr, pg, pb), min = Math.min(pr, pg, pb)
    const weight = 0.05 + (max - min) / 255
    r += pr * weight; g += pg * weight; b += pb * weight; total += weight
  }
  const hex = (v: number) => Math.round(v / total).toString(16).padStart(2, '0')
  return { cover, color: `#${hex(r)}${hex(g)}${hex(b)}` }
}

/** 指紋 = 頁數 + 第一頁前 256KB 的 SHA-256，換檔名也認得出是同一本 */
export async function fingerprint(firstPage: Blob, pageCount: number): Promise<string> {
  const head = await firstPage.slice(0, 256 * 1024).arrayBuffer()
  const digest = await crypto.subtle.digest('SHA-256', head)
  const hex = [...new Uint8Array(digest)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('')
  return `${pageCount}-${hex}`
}

/** 量圖片長寬比，閱讀器預留空間用 */
export async function imageSize(blob: Blob): Promise<{ width: number; height: number }> {
  const bitmap = await decode(blob)
  const size = { width: bitmap.width, height: bitmap.height }
  bitmap.close()
  return size
}
