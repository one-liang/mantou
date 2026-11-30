// 示範漫畫：全部用程式畫出來的合成頁面，沒有用到任何別人的作品。
// 讓第一次打開、手上還沒有檔案時也能試翻頁。
import type { DraftBook } from './importer'

const W = 900
const H = 1350

interface DemoSeries {
  title: string
  hue: number
  volumes: number
  pages: number
}

const SERIES: DemoSeries[] = [
  { title: '示範｜饅頭日和', hue: 28, volumes: 3, pages: 12 },
  { title: '示範｜夜行列車', hue: 220, volumes: 2, pages: 10 },
  { title: '示範｜屋頂的貓', hue: 140, volumes: 1, pages: 8 },
]

function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

function canvas(): [OffscreenCanvas | HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H })
  return [c, c.getContext('2d') as CanvasRenderingContext2D]
}

async function toBlob(c: OffscreenCanvas | HTMLCanvasElement): Promise<Blob> {
  if ('convertToBlob' in c) return c.convertToBlob({ type: 'image/webp', quality: 0.85 })
  return new Promise((resolve) => c.toBlob((b) => resolve(b!), 'image/webp', 0.85))
}

const FONT = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif'

function drawCover(ctx: CanvasRenderingContext2D, series: DemoSeries, volume: number) {
  ctx.fillStyle = `hsl(${series.hue + volume * 18} 55% 44%)`
  ctx.fillRect(0, 0, W, H)
  // 大色塊與網點
  ctx.fillStyle = `hsl(${series.hue + volume * 18} 60% 30%)`
  ctx.beginPath()
  ctx.arc(W * 0.7, H * 0.45, 330, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,0.14)'
  for (let y = 0; y < H; y += 22) for (let x = (y / 22) % 2 ? 11 : 0; x < W; x += 22) {
    ctx.beginPath()
    ctx.arc(x, y, 3.2, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = '#fff'
  ctx.font = `900 92px ${FONT}`
  ctx.fillText(series.title.replace('示範｜', ''), 70, 210)
  ctx.font = `900 300px "Archivo Variable", ${FONT}`
  ctx.fillText(String(volume), 70, H - 160)
  ctx.font = `700 40px ${FONT}`
  ctx.fillText('MANTOU 示範漫畫・程式合成', 74, H - 90)
}

function drawPage(ctx: CanvasRenderingContext2D, series: DemoSeries, volume: number, page: number, total: number) {
  const rand = rng(volume * 1000 + page * 37 + series.hue)
  ctx.fillStyle = '#f7f5ef'
  ctx.fillRect(0, 0, W, H)
  const m = 54
  const gutter = 18
  // 隨機切格
  const rows = 2 + Math.floor(rand() * 2)
  const rowHeights: number[] = []
  let remain = H - m * 2 - gutter * (rows - 1)
  for (let r = 0; r < rows; r++) {
    const h = r === rows - 1 ? remain : Math.round(remain * (0.3 + rand() * 0.3))
    rowHeights.push(h)
    remain -= h
  }
  let y = m
  rowHeights.forEach((rh, r) => {
    const cols = 1 + Math.floor(rand() * 2.4)
    const widths: number[] = []
    let rw = W - m * 2 - gutter * (cols - 1)
    for (let c = 0; c < cols; c++) {
      const w = c === cols - 1 ? rw : Math.round(rw * (0.35 + rand() * 0.3))
      widths.push(w)
      rw -= w
    }
    // 日漫由右往左排
    let x = W - m
    widths.forEach((w, c) => {
      x -= w
      const tone = 0.82 + rand() * 0.12
      ctx.fillStyle = `hsl(${series.hue} 10% ${Math.round(tone * 100)}%)`
      ctx.fillRect(x, y, w, rh)
      // 畫面內容：地平線、圓、速度線
      ctx.strokeStyle = '#1b1b1b'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(x, y + rh * (0.55 + rand() * 0.25))
      ctx.lineTo(x + w, y + rh * (0.5 + rand() * 0.25))
      ctx.stroke()
      ctx.fillStyle = '#2a2a2a'
      ctx.beginPath()
      ctx.arc(x + w * (0.3 + rand() * 0.4), y + rh * (0.35 + rand() * 0.2), Math.min(w, rh) * (0.12 + rand() * 0.1), 0, Math.PI * 2)
      ctx.fill()
      if (rand() > 0.6) {
        ctx.lineWidth = 1.5
        for (let i = 0; i < 18; i++) {
          ctx.beginPath()
          ctx.moveTo(x + w / 2, y + rh / 2)
          const a = rand() * Math.PI * 2
          ctx.lineTo(x + w / 2 + Math.cos(a) * w, y + rh / 2 + Math.sin(a) * rh)
          ctx.stroke()
        }
      }
      // 對話框
      if (rand() > 0.35) {
        const bx = x + w * 0.62
        const by = y + rh * 0.24
        ctx.fillStyle = '#fff'
        ctx.strokeStyle = '#111'
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.ellipse(bx, by, Math.min(90, w * 0.22), Math.min(120, rh * 0.2), 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = '#111'
        ctx.font = `700 30px ${FONT}`
        const words = ['示範', '翻頁', '試試', '饅頭', '下一頁']
        ctx.fillText(words[Math.floor(rand() * words.length)]!, bx - 30, by + 10)
      }
      ctx.strokeStyle = '#111'
      ctx.lineWidth = 5
      ctx.strokeRect(x, y, w, rh)
      x -= gutter
      void c
    })
    y += rh + gutter
    void r
  })
  ctx.fillStyle = '#555'
  ctx.font = `600 26px "Archivo Variable", ${FONT}`
  ctx.fillText(`示範頁 ${page + 1} / ${total}`, W / 2 - 80, H - 18)
}

/** 產生示範書（封面 + 內頁），回傳可直接匯入的草稿 */
export function demoDrafts(): DraftBook[] {
  const drafts: DraftBook[] = []
  for (const series of SERIES) {
    for (let v = 1; v <= series.volumes; v++) {
      const pages = Array.from({ length: series.pages }, (_, i) => ({
        name: `${String(i + 1).padStart(3, '0')}.webp`,
        load: async () => {
          const [c, ctx] = canvas()
          if (i === 0) drawCover(ctx, series, v)
          else drawPage(ctx, series, v, i, series.pages)
          return toBlob(c)
        },
      }))
      drafts.push({ title: `${series.title.replace('示範｜', '')} 第${v}卷`, seriesTitle: series.title, pages })
    }
  }
  return drafts
}
