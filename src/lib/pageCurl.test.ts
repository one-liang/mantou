import { describe, expect, it } from 'vitest'
import { curlGeometry, curlPoint, type CurlLayout } from './pageCurl'

const phone: CurlLayout = { stageWidth: 400, stageHeight: 800, pageWidth: 400, pageHeight: 600, rtl: false }
const desktop: CurlLayout = { stageWidth: 1440, stageHeight: 900, pageWidth: 600, pageHeight: 900, rtl: false }

function corners(layout: CurlLayout) {
  const { pageWidth: W, pageHeight: H } = layout
  return [
    [0, 0],
    [W, 0],
    [0, H],
    [W, H],
  ] as const
}

describe('curlGeometry', () => {
  it('還沒開始翻時整頁平放', () => {
    const g = curlGeometry(phone, { curl: 0, tilt: 0.4, anchor: 0.5 })
    expect(g.active).toBe(false)
    for (const [x, y] of corners(phone)) expect(curlPoint(g, x, y)).toEqual([x, y, 0])
  })

  it('翻完時整頁（連書背那一邊）都離開畫面', () => {
    for (const layout of [phone, desktop]) {
      const off = (layout.stageWidth - layout.pageWidth) / 2
      for (const tilt of [-0.5, 0, 0.5]) {
        const g = curlGeometry(layout, { curl: 1, tilt, anchor: 0.8 })
        for (const [x, y] of corners(layout)) expect(curlPoint(g, x, y)[0]).toBeLessThan(-off)
      }
    }
  })

  it('手指抓住的那一點跟著往書背方向走', () => {
    let last = Infinity
    for (let curl = 0.05; curl <= 1; curl += 0.05) {
      const g = curlGeometry(phone, { curl, tilt: 0, anchor: 0.5 })
      const [x] = curlPoint(g, phone.pageWidth, phone.pageHeight / 2)
      expect(x).toBeLessThan(last)
      last = x
    }
  })

  it('翻到一半時書背那一邊還貼在原位', () => {
    const g = curlGeometry(phone, { curl: 0.35, tilt: 0.35, anchor: 0.5 })
    expect(curlPoint(g, 0, 0)).toEqual([0, 0, 0])
    expect(curlPoint(g, 0, phone.pageHeight)).toEqual([0, phone.pageHeight, 0])
  })

  it('傾斜為正時下面的角捲得比上面多', () => {
    const g = curlGeometry(phone, { curl: 0.25, tilt: 0.4, anchor: 0.5 })
    const [topX] = curlPoint(g, phone.pageWidth, 0)
    const [bottomX] = curlPoint(g, phone.pageWidth, phone.pageHeight)
    expect(bottomX).toBeLessThan(topX)
  })
})
