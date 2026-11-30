// 書背色：把封面主色轉成 OKLCH，壓成平塗印刷的彩度與明度範圍

function toLinear(channel: number): number {
  const c = channel / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

export function hexToOklch(hex: string): { l: number; c: number; h: number } {
  const value = hex.replace('#', '')
  const r = toLinear(parseInt(value.slice(0, 2), 16))
  const g = toLinear(parseInt(value.slice(2, 4), 16))
  const b = toLinear(parseInt(value.slice(4, 6), 16))

  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)

  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  const C = Math.sqrt(A * A + B * B)
  const H = ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360
  return { l: L, c: C, h: H }
}

export interface SpineColor {
  background: string
  foreground: string
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

/** 依封面主色決定書背底色與字色 */
export function spineColor(hex: string | undefined): SpineColor {
  if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) {
    return { background: 'oklch(0.36 0.01 70)', foreground: 'oklch(0.94 0.012 85)' }
  }
  const { l, c, h } = hexToOklch(hex)
  let L = clamp(l, 0.36, 0.74)
  let C = clamp(c, 0, 0.13)
  // 黃、赭色系的封面會撞到栞的芥末金：壓成橄欖、牛皮紙那種低彩度的深色
  if (h >= 55 && h <= 100) {
    L = Math.min(L, 0.55)
    C = Math.min(C, 0.05)
  }
  const light = L > 0.6
  return {
    background: `oklch(${L.toFixed(3)} ${C.toFixed(3)} ${h.toFixed(1)})`,
    foreground: light ? 'oklch(0.2 0.015 70)' : 'oklch(0.95 0.012 85)',
  }
}
