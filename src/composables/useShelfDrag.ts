// 書架拖曳：把書背拖到別排 = 那本移過去；把作品名拖到別排 = 整部合併過去
// 滑鼠：按住拖超過 6px 就開始。手指：長按 0.38 秒才拿起來，免得跟左右滑書架、上下捲頁面打架。
import gsap from 'gsap'
import { onBeforeUnmount, reactive, readonly, toRaw } from 'vue'
import { useSettings } from '@/stores/settings'

export type ShelfDragPayload =
  | { kind: 'book'; bookId: string; seriesId: string; label: string }
  | { kind: 'series'; seriesId: string; label: string }

type DropHandler = (payload: ShelfDragPayload, targetSeriesId: string) => void

const state = reactive({
  /** 正在拖的東西（放開就清掉） */
  payload: null as ShelfDragPayload | null,
  /** 被拿起來、原位要變淡的東西（等飛回去或飛走的動畫結束才清掉） */
  lifted: null as ShelfDragPayload | null,
  /** 手指底下那排（不含原本那排） */
  overSeriesId: null as string | null,
})
let dropHandler: DropHandler | null = null

const LONG_PRESS = 380
const TOUCH_SLOP = 10
const MOUSE_SLOP = 6
const TOP_EDGE = 120 // 頂列 64px + 56px
const BOTTOM_EDGE = 72
const LIFT_SHADOW = '0 18px 40px -18px rgb(0 0 0 / 0.7)'

function makePill(text: string): HTMLElement {
  const pill = document.createElement('div')
  pill.className =
    'rounded-lg border border-border bg-popover px-4 py-2.5 text-[15px] font-semibold whitespace-nowrap text-popover-foreground shadow-lg'
  pill.textContent = text
  return pill
}

export function useShelfDrag(options?: { onDrop: DropHandler }) {
  const store = useSettings()
  if (options) {
    dropHandler = options.onDrop
    onBeforeUnmount(() => {
      if (dropHandler === options.onDrop) dropHandler = null
    })
  }

  /**
   * 在書背或作品名的 pointerdown 呼叫。
   * clone：要複製成「拿在手上」的元素（書背）；不給就顯示一個寫著 pillText 的小浮籤（整部作品）。
   */
  function press(event: PointerEvent, payload: ShelfDragPayload, from: { clone?: HTMLElement; pillText?: string }) {
    if (state.payload || state.lifted || !event.isPrimary || event.button !== 0) return
    const reduced = store.prefersReducedMotion
    const touch = event.pointerType !== 'mouse'
    const pointerId = event.pointerId
    const origin = { x: event.clientX, y: event.clientY }
    const last = { ...origin }
    let started = false
    let ghost: HTMLElement | null = null
    let ghostRect: DOMRect | null = null
    let frame = 0
    const timer = touch ? window.setTimeout(begin, LONG_PRESS) : 0

    function begin() {
      started = true
      state.payload = payload
      state.lifted = payload
      navigator.vibrate?.(12)
      document.documentElement.classList.add('shelf-dragging')

      if (from.clone) {
        ghostRect = from.clone.getBoundingClientRect()
        ghost = from.clone.cloneNode(true) as HTMLElement
        Object.assign(ghost.style, {
          left: `${ghostRect.left}px`,
          top: `${ghostRect.top}px`,
          width: `${ghostRect.width}px`,
          height: `${ghostRect.height}px`,
          boxShadow: LIFT_SHADOW,
        })
      } else {
        // 浮籤放在手指左上方，不被手指蓋住
        ghost = makePill(from.pillText ?? payload.label)
        Object.assign(ghost.style, { left: `${origin.x + 12}px`, top: `${origin.y - 64}px` })
      }
      ghost.setAttribute('aria-hidden', 'true')
      Object.assign(ghost.style, { position: 'fixed', margin: '0', zIndex: '60', pointerEvents: 'none' })
      document.body.append(ghost)
      follow()
      if (reduced) gsap.set(ghost, { rotate: -4 })
      else gsap.fromTo(ghost, { scale: 1, rotate: 0 }, { scale: 1.04, rotate: -4, duration: 0.2, ease: 'power2.out' })
      updateTarget()
      frame = requestAnimationFrame(autoScroll)
    }

    function follow() {
      if (ghost) gsap.set(ghost, { x: last.x - origin.x, y: last.y - origin.y })
    }

    function updateTarget() {
      const row = document.elementFromPoint(last.x, last.y)?.closest<HTMLElement>('[data-drop-series]')
      const id = row?.dataset.dropSeries ?? null
      state.overSeriesId = id && id !== payload.seriesId ? id : null
    }

    // 拖到畫面上下緣時自動捲動，才搆得到畫面外的那排
    function autoScroll() {
      let dy = 0
      if (last.y < TOP_EDGE) dy = -Math.ceil(((TOP_EDGE - last.y) / TOP_EDGE) * 14)
      else if (last.y > window.innerHeight - BOTTOM_EDGE) {
        dy = Math.ceil(((last.y - (window.innerHeight - BOTTOM_EDGE)) / BOTTOM_EDGE) * 14)
      }
      if (dy) {
        window.scrollBy(0, dy)
        updateTarget()
      }
      frame = requestAnimationFrame(autoScroll)
    }

    function onMove(e: PointerEvent) {
      if (e.pointerId !== pointerId) return
      last.x = e.clientX
      last.y = e.clientY
      if (!started) {
        const distance = Math.hypot(last.x - origin.x, last.y - origin.y)
        if (touch) {
          if (distance > TOUCH_SLOP) end(false) // 手指先動了：是在捲動，不是要拖
        } else if (distance > MOUSE_SLOP) begin()
        return
      }
      follow()
      updateTarget()
    }

    // 拿起來之後擋掉瀏覽器的捲動，不然手指一動就被當成捲頁面
    function onTouchMove(e: TouchEvent) {
      if (started && e.cancelable) e.preventDefault()
    }
    function onContextMenu(e: Event) {
      if (touch) e.preventDefault()
    }
    const onUp = (e: PointerEvent) => e.pointerId === pointerId && end(true)
    const onCancel = (e: PointerEvent) => e.pointerId === pointerId && end(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && end(false)

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
    window.addEventListener('keydown', onKey)
    window.addEventListener('contextmenu', onContextMenu)
    document.addEventListener('touchmove', onTouchMove, { passive: false })

    function end(commit: boolean) {
      window.clearTimeout(timer)
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('contextmenu', onContextMenu)
      document.removeEventListener('touchmove', onTouchMove)
      if (!started || !ghost) return

      const target = commit ? state.overSeriesId : null
      state.payload = null
      state.overSeriesId = null
      document.documentElement.classList.remove('shelf-dragging')
      // 放開後瀏覽器還會補一個 click，別讓它把書抽出來或打開
      const swallow = (e: Event) => {
        e.stopPropagation()
        e.preventDefault()
      }
      window.addEventListener('click', swallow, { capture: true, once: true })
      window.setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 400)

      const element = ghost
      const settle = () => {
        element.remove()
        if (state.lifted && toRaw(state.lifted) === payload) state.lifted = null
      }
      if (target) {
        dropHandler?.(payload, target)
        if (reduced) settle()
        else gsap.to(element, { scale: 0.85, opacity: 0, duration: 0.2, ease: 'power2.in', onComplete: settle })
        return
      }
      // 沒放在別排：飛回原位（頁面捲過的話，原位也跟著移了）
      if (reduced || !from.clone || !ghostRect) {
        if (reduced) settle()
        else gsap.to(element, { opacity: 0, duration: 0.15, onComplete: settle })
        return
      }
      const now = from.clone.getBoundingClientRect()
      gsap.to(element, {
        x: now.left - ghostRect.left,
        y: now.top - ghostRect.top,
        rotate: 0,
        scale: 1,
        duration: 0.32,
        ease: 'power3.out',
        onComplete: settle,
      })
    }
  }

  return { drag: readonly(state), press }
}
