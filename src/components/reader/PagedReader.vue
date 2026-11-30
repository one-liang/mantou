<script setup lang="ts">
// 一頁一頁翻：GSAP 3D 翻書（手指拖著翻）、點兩側翻頁、雙擊/捏合/滾輪放大
import { useElementSize, useEventListener } from '@vueuse/core'
import gsap from 'gsap'
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue'
import type { PageSize } from '@/composables/usePageUrls'
import type { ReadingDirection } from '@/storage/library'

const props = defineProps<{
  pageCount: number
  direction: ReadingDirection
  animate: boolean
  urls: Map<number, string>
  sizes: Map<number, PageSize>
}>()
const page = defineModel<number>('page', { required: true })
const emit = defineEmits<{ toggleToolbar: []; loaded: [index: number, img: HTMLImageElement]; edge: [where: 'start' | 'end'] }>()

type Dir = 'next' | 'prev'
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

const stage = ref<HTMLElement>()
const { width: stageW, height: stageH } = useElementSize(stage)
const rtl = computed(() => props.direction === 'rtl')

/** 依圖片比例算出在畫面中的實際大小（contain） */
function box(index: number) {
  const size = props.sizes.get(index)
  const ratio = size ? size.width / size.height : 2 / 3
  let width = stageW.value
  let height = width / ratio
  if (height > stageH.value) {
    height = stageH.value
    width = height * ratio
  }
  return { width, height }
}
const boxStyle = (index: number) => {
  const b = box(index)
  return { width: `${b.width}px`, height: `${b.height}px` }
}

// ───────── 翻頁 ─────────
// next：上層是目前頁，從 0 度翻到 180 度離開；下層是下一頁
// prev：上層是上一頁，從 180 度翻回 0 度蓋上；下層是目前頁
const flip = ref<{ dir: Dir; leaf: number; base: number } | null>(null)
const displayIndex = computed(() => flip.value?.base ?? page.value)
const leafIndex = computed(() => flip.value?.leaf ?? page.value)
const leafEl = ref<HTMLElement>()
const leafShade = ref<HTMLElement>()
const baseShade = ref<HTMLElement>()
const turn = { progress: 0 }
let tween: gsap.core.Tween | null = null

function canGo(dir: Dir) {
  return dir === 'next' ? page.value < props.pageCount - 1 : page.value > 0
}

function render() {
  const f = flip.value
  if (!f || !leafEl.value) return
  const p = turn.progress
  const sign = rtl.value ? 1 : -1 // 日漫書背在右邊，往右翻過去
  const angle = (f.dir === 'next' ? p : 1 - p) * 180 * sign
  gsap.set(leafEl.value, { rotationY: angle, transformOrigin: rtl.value ? 'right center' : 'left center' })
  gsap.set(leafShade.value!, { opacity: (Math.abs(angle) / 90) * 0.32 })
  const covered = f.dir === 'next' ? 1 - p : p
  gsap.set(baseShade.value!, { opacity: 0.5 * covered })
}

function beginFlip(dir: Dir) {
  if (!canGo(dir)) return false
  tween?.kill()
  flip.value = dir === 'next' ? { dir, leaf: page.value, base: page.value + 1 } : { dir, leaf: page.value - 1, base: page.value }
  turn.progress = 0
  render()
  return true
}

function settle(complete: boolean, speed = 0) {
  const f = flip.value
  if (!f) return
  const target = complete ? 1 : 0
  const remaining = Math.abs(target - turn.progress)
  const duration = clamp((remaining * 0.6) / (1 + speed * 1.6), 0.12, 0.6)
  tween = gsap.to(turn, {
    progress: target,
    duration,
    ease: complete ? 'power2.out' : 'power3.out',
    onUpdate: render,
    onComplete: async () => {
      tween = null
      if (complete) page.value = f.dir === 'next' ? page.value + 1 : page.value - 1
      // 等新頁畫上去再拿掉上層，避免閃一下
      await nextTick()
      requestAnimationFrame(() => (flip.value = null))
    },
  })
}

function go(dir: Dir) {
  if (zoom.scale > 1.01) resetZoom()
  if (!canGo(dir)) {
    emit('edge', dir === 'next' ? 'end' : 'start')
    return
  }
  if (flip.value) {
    // 上一次還沒翻完就直接跳到結果
    tween?.progress(1)
  }
  if (!props.animate) {
    page.value += dir === 'next' ? 1 : -1
    return
  }
  if (beginFlip(dir)) settle(true)
}

defineExpose({ next: () => go('next'), prev: () => go('prev') })

// ───────── 放大 ─────────
const zoom = reactive({ scale: 1, x: 0, y: 0 })
const zoomStyle = computed(() => ({ transform: `translate3d(${zoom.x}px, ${zoom.y}px, 0) scale(${zoom.scale})` }))

function clampPan() {
  const b = box(page.value)
  const maxX = Math.max(0, (b.width * zoom.scale - stageW.value) / 2)
  const maxY = Math.max(0, (b.height * zoom.scale - stageH.value) / 2)
  zoom.x = clamp(zoom.x, -maxX, maxX)
  zoom.y = clamp(zoom.y, -maxY, maxY)
}

/** 以畫面上某一點為中心縮放；px/py 是相對畫面中心的座標 */
function zoomAt(px: number, py: number, nextScale: number, from = { scale: zoom.scale, x: zoom.x, y: zoom.y }) {
  const s = clamp(nextScale, 1, 5)
  zoom.x = px - (px - from.x) * (s / from.scale)
  zoom.y = py - (py - from.y) * (s / from.scale)
  zoom.scale = s
  if (s <= 1.001) {
    zoom.x = 0
    zoom.y = 0
  }
  clampPan()
}

function animateZoom(target: { scale: number; x: number; y: number }) {
  gsap.to(zoom, { ...target, duration: props.animate ? 0.32 : 0, ease: 'power3.out', onUpdate: clampPan })
}
function resetZoom() {
  animateZoom({ scale: 1, x: 0, y: 0 })
}

watch(page, () => {
  gsap.killTweensOf(zoom)
  Object.assign(zoom, { scale: 1, x: 0, y: 0 })
})

function relative(clientX: number, clientY: number) {
  const rect = stage.value!.getBoundingClientRect()
  return { x: clientX - rect.left - rect.width / 2, y: clientY - rect.top - rect.height / 2, rx: (clientX - rect.left) / rect.width }
}

// ───────── 手勢 ─────────
interface Gesture {
  kind: 'pending' | 'turn' | 'pan' | 'pinch' | 'ignore'
  startX: number
  startY: number
  startTime: number
  lastX: number
  lastT: number
  vx: number
  expected: number
  from: { scale: number; x: number; y: number }
  startDist: number
  startMid: { x: number; y: number }
}
const pointers = new Map<number, { x: number; y: number }>()
let gesture: Gesture | null = null
let tapTimer: ReturnType<typeof setTimeout> | null = null
let lastTap = { time: 0, x: 0, y: 0 }
const TAP_DELAY = 260

function newGesture(x: number, y: number, kind: Gesture['kind'] = 'pending'): Gesture {
  return {
    kind,
    startX: x,
    startY: y,
    startTime: performance.now(),
    lastX: x,
    lastT: performance.now(),
    vx: 0,
    expected: 1,
    from: { scale: zoom.scale, x: zoom.x, y: zoom.y },
    startDist: 0,
    startMid: { x: 0, y: 0 },
  }
}

function pinchInfo() {
  const [a, b] = [...pointers.values()]
  const mid = relative((a!.x + b!.x) / 2, (a!.y + b!.y) / 2)
  return { dist: Math.hypot(a!.x - b!.x, a!.y - b!.y), mid }
}

function onPointerDown(e: PointerEvent) {
  if (e.pointerType === 'mouse' && e.button !== 0) return
  stage.value?.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (pointers.size === 2) {
    if (gesture?.kind === 'turn') settle(false)
    const { dist, mid } = pinchInfo()
    gesture = newGesture(e.clientX, e.clientY, 'pinch')
    gesture.startDist = dist
    gesture.startMid = mid
  } else if (pointers.size === 1) {
    if (tween && flip.value) tween.progress(1)
    gesture = newGesture(e.clientX, e.clientY)
  }
}

function onPointerMove(e: PointerEvent) {
  if (!pointers.has(e.pointerId) || !gesture) return
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  const g = gesture
  const dx = e.clientX - g.startX
  const dy = e.clientY - g.startY

  if (g.kind === 'pinch' && pointers.size >= 2) {
    const { dist, mid } = pinchInfo()
    const s = g.from.scale * (dist / g.startDist)
    // 以起始中點為錨，手指移動時順便平移
    zoomAt(g.startMid.x, g.startMid.y, s, g.from)
    zoom.x += mid.x - g.startMid.x
    zoom.y += mid.y - g.startMid.y
    clampPan()
    return
  }

  if (g.kind === 'pending' && Math.hypot(dx, dy) > 8) {
    if (zoom.scale > 1.01) {
      g.kind = 'pan'
      g.from = { scale: zoom.scale, x: zoom.x, y: zoom.y }
    } else if (Math.abs(dx) > Math.abs(dy) * 1.2) {
      // 日漫：手指往右拖 = 下一頁
      const dir: Dir = (dx > 0) === rtl.value ? 'next' : 'prev'
      if (props.animate && beginFlip(dir)) {
        g.kind = 'turn'
        g.expected = (dir === 'next' ? 1 : -1) * (rtl.value ? 1 : -1)
      } else {
        g.kind = 'ignore'
        if (!props.animate) {
          g.expected = (dir === 'next' ? 1 : -1) * (rtl.value ? 1 : -1)
          g.kind = 'turn'
        }
      }
    } else {
      g.kind = 'ignore'
    }
  }

  if (g.kind === 'turn') {
    const now = performance.now()
    const dt = Math.max(1, now - g.lastT)
    g.vx = g.vx * 0.6 + ((e.clientX - g.lastX) / dt) * 0.4
    g.lastX = e.clientX
    g.lastT = now
    if (flip.value) {
      const width = box(page.value).width || stageW.value
      turn.progress = clamp((dx * g.expected) / (width * 0.85), 0, 1)
      render()
    }
  } else if (g.kind === 'pan') {
    zoom.x = g.from.x + dx
    zoom.y = g.from.y + dy
    clampPan()
  }
}

function onPointerUp(e: PointerEvent) {
  if (!pointers.has(e.pointerId)) return
  pointers.delete(e.pointerId)
  const g = gesture
  if (!g) return

  if (g.kind === 'pinch') {
    if (pointers.size === 0) {
      gesture = null
      if (zoom.scale < 1.08) resetZoom()
    }
    return
  }
  gesture = null

  if (g.kind === 'turn') {
    const dx = e.clientX - g.startX
    const speed = g.vx * g.expected // 往正確方向的速度（px/ms）
    if (flip.value) {
      const complete = speed < -0.3 ? false : turn.progress > 0.38 || speed > 0.45
      settle(complete, Math.max(0, speed))
    } else if (Math.abs(dx) > 50 || speed > 0.45) {
      // 關閉動畫時：滑動直接換頁
      const dir: Dir = (dx > 0) === rtl.value ? 'next' : 'prev'
      go(dir)
    }
    return
  }

  if (g.kind === 'pending' && performance.now() - g.startTime < 400) {
    onTap(e.clientX, e.clientY)
  }
}

function onTap(clientX: number, clientY: number) {
  const { x, y, rx } = relative(clientX, clientY)
  const now = performance.now()
  const isDouble = now - lastTap.time < TAP_DELAY && Math.hypot(clientX - lastTap.x, clientY - lastTap.y) < 40
  lastTap = { time: now, x: clientX, y: clientY }
  const zoomed = zoom.scale > 1.01

  // 沒放大時，點左右兩側立刻翻頁（不等雙擊）
  if (!zoomed && (rx < 0.3 || rx > 0.7)) {
    const leftSide = rx < 0.3
    go(leftSide === rtl.value ? 'next' : 'prev')
    lastTap.time = 0
    return
  }

  if (isDouble) {
    if (tapTimer) clearTimeout(tapTimer)
    tapTimer = null
    lastTap.time = 0
    if (zoomed) {
      resetZoom()
    } else {
      // 雙擊的位置放大 2.5 倍
      const s = 2.5
      animateZoom({ scale: s, x: x - x * s, y: y - y * s })
    }
    return
  }
  if (tapTimer) clearTimeout(tapTimer)
  tapTimer = setTimeout(() => {
    tapTimer = null
    emit('toggleToolbar')
  }, TAP_DELAY)
}

// 電腦：滾輪放大縮小
useEventListener(
  stage,
  'wheel',
  (e: WheelEvent) => {
    e.preventDefault()
    const { x, y } = relative(e.clientX, e.clientY)
    zoomAt(x, y, zoom.scale * Math.exp(-e.deltaY * 0.0022))
  },
  { passive: false },
)

onBeforeUnmount(() => {
  tween?.kill()
  gsap.killTweensOf(zoom)
  if (tapTimer) clearTimeout(tapTimer)
})
</script>

<template>
  <div
    ref="stage"
    class="relative size-full touch-none overflow-hidden select-none"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @contextmenu.prevent
  >
    <!-- 下層：目前顯示的頁（翻頁時是要翻到的那頁） -->
    <div class="absolute inset-0 grid place-items-center">
      <div class="relative" :style="boxStyle(displayIndex)">
        <div class="size-full will-change-transform" :style="displayIndex === page ? zoomStyle : undefined">
          <img
            v-if="urls.get(displayIndex)"
            :key="displayIndex"
            :src="urls.get(displayIndex)"
            :alt="`第 ${displayIndex + 1} 頁`"
            class="size-full object-contain"
            draggable="false"
            decoding="sync"
            @load="emit('loaded', displayIndex, $event.target as HTMLImageElement)"
          />
          <div v-else class="grid size-full place-items-center text-sm text-muted-foreground">載入中…</div>
        </div>
        <div ref="baseShade" v-show="flip" class="pointer-events-none absolute inset-0 bg-black opacity-0" />
      </div>
    </div>

    <!-- 上層：正在翻動的那一頁 -->
    <div v-show="flip" class="pointer-events-none absolute inset-0 grid place-items-center [perspective:2400px]">
      <div
        ref="leafEl"
        class="relative bg-page [backface-visibility:hidden] [transform-style:preserve-3d]"
        :style="boxStyle(leafIndex)"
      >
        <img
          v-if="urls.get(leafIndex)"
          :src="urls.get(leafIndex)"
          alt=""
          class="size-full object-contain"
          draggable="false"
          decoding="sync"
          @load="emit('loaded', leafIndex, $event.target as HTMLImageElement)"
        />
        <div ref="leafShade" class="absolute inset-0 bg-black opacity-0" />
      </div>
    </div>
  </div>
</template>
