<script setup lang="ts">
// 一頁一頁翻：仿 Google Play 圖書的 3D 捲頁（手指拖著翻）、點兩側翻頁、雙擊/捏合/滾輪放大
import { useElementSize, useEventListener } from '@vueuse/core'
import gsap from 'gsap'
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import type { PageSize } from '@/composables/usePageUrls'
import { loadPageBitmap, PageCurlRenderer, readCssColor, resizeImage, type RGB } from '@/lib/pageCurl'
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

/** 捲頁先準備好的圖知道比例，但還沒在畫面上顯示過（例如從中間開始看，往回翻） */
const preparedSizes = new Map<number, PageSize>()

/** 依圖片比例算出在畫面中的實際大小（contain） */
function box(index: number) {
  const size = props.sizes.get(index) ?? preparedSizes.get(index)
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

// ───────── 捲頁（WebGL） ─────────
// 正在翻的那一頁畫在 canvas 上，底下那頁維持一般的 <img>：
// next：canvas 畫目前頁，從平放捲到翻走；底下是下一頁
// prev：canvas 畫上一頁，從翻走的位置捲回來蓋上；底下是目前頁
const canvas = ref<HTMLCanvasElement>()
const baseImg = ref<HTMLImageElement>()
let curl: PageCurlRenderer | null = null
const curlReady = ref(false)
/** 沒有 WebGL 的瀏覽器就直接換頁 */
const canAnimate = computed(() => props.animate && curlReady.value)
const dpr = () => Math.min(window.devicePixelRatio || 1, 3)

const flip = ref<{ dir: Dir; leaf: number; base: number } | null>(null)
const displayIndex = computed(() => flip.value?.base ?? page.value)
/** progress：0 = 還沒翻、1 = 翻完；tilt：捲軸傾斜；anchor：抓在可翻邊的高度（0 頂 1 底） */
const turn = { progress: 0, tilt: 0, anchor: 0.5 }
/** 點擊、鍵盤翻頁時從下面那個角斜斜地捲起來 */
const TAP_TILT = 0.32
let tween: gsap.core.Tween | null = null
let flipId = 0

// page 是父元件用 v-model 綁的：設了新值要等父元件重畫才讀得到。
// 「上一次翻完」和「開始下一次翻頁」可能在同一瞬間（連按方向鍵），所以先把翻到哪頁記在這裡。
let pendingPage: number | null = null
const current = () => pendingPage ?? page.value
function setPage(value: number) {
  pendingPage = value
  page.value = value
}

function canGo(dir: Dir) {
  return dir === 'next' ? current() < props.pageCount - 1 : current() > 0
}

function render() {
  const f = flip.value
  if (!f || !curl) return
  const b = box(f.leaf)
  curl.draw(
    { stageWidth: stageW.value, stageHeight: stageH.value, pageWidth: b.width, pageHeight: b.height, rtl: rtl.value },
    { curl: f.dir === 'next' ? turn.progress : 1 - turn.progress, tilt: turn.tilt, anchor: turn.anchor },
    f.leaf,
  )
}

/** 紙色跟著主題：透明圖片底下用閱讀區的底色，紙背用米白（深色模式暗一點才不刺眼） */
let colorKey = ''
function updateColors() {
  const root = document.documentElement
  const pageColor = getComputedStyle(root).getPropertyValue('--page')
  const dark = root.classList.contains('dark')
  const key = `${pageColor}|${dark}`
  if (!curl || key === colorKey) return
  colorKey = key
  const back: RGB = dark ? [0.8, 0.78, 0.74] : [0.97, 0.96, 0.93]
  curl.setColors(readCssColor(pageColor), back)
}

/** 把一頁圖先縮好放進顯示卡，真的要翻時就不會卡一下 */
const preparing = new Set<number>()
function prepare(index: number) {
  const url = props.urls.get(index)
  if (!curl || !url || curl.has(index) || preparing.has(index)) return
  preparing.add(index)
  loadPageBitmap(url, stageW.value * dpr(), stageH.value * dpr())
    .then((bitmap) => {
      // 等的時候換了書、或已經翻遠了，就不用放了
      const wanted = Math.abs(index - page.value) <= 1 || flip.value?.leaf === index
      if (curl && wanted && props.urls.get(index) === url) {
        preparedSizes.set(index, { width: bitmap.width, height: bitmap.height })
        curl.upload(index, bitmap)
        if (flip.value?.leaf === index) render()
      }
      bitmap.close()
    })
    .catch(() => {})
    .finally(() => preparing.delete(index))
}

let prepareTimer: ReturnType<typeof setTimeout> | null = null
watch([page, () => props.urls.size, curlReady], () => {
  if (!curl) return
  const keep = [page.value - 1, page.value, page.value + 1]
  curl.retain(flip.value ? [...keep, flip.value.leaf] : keep)
  // 拖滑桿時頁碼一直變，停下來再準備
  if (prepareTimer) clearTimeout(prepareTimer)
  prepareTimer = setTimeout(() => keep.forEach(prepare), 120)
})
// 換了一本書（同一個閱讀器接著看下一本）：舊書的圖全部丟掉
watch(
  () => props.urls,
  () => {
    curl?.retain([])
    preparedSizes.clear()
  },
)

watch([stageW, stageH], ([w, h]) => {
  curl?.resize(w, h, dpr())
  render()
})

onMounted(() => {
  if (!canvas.value) return
  curl = PageCurlRenderer.create(canvas.value)
  if (!curl) return
  curl.resize(stageW.value, stageH.value, dpr())
  curlReady.value = true
})

function beginFlip(dir: Dir, anchor = 0.5, tilt = TAP_TILT) {
  if (!canGo(dir) || !curl) return false
  const now = current()
  const leaf = dir === 'next' ? now : now - 1
  if (!curl.has(leaf)) {
    // 往後翻：要捲的就是畫面上這張圖，現場縮一下就好
    const img = baseImg.value
    if (dir === 'next' && img?.complete && img.naturalWidth && Number(img.dataset.index) === leaf) {
      curl.upload(leaf, resizeImage(img, stageW.value * dpr(), stageH.value * dpr()))
    } else if (dir === 'next') {
      return false // 這頁還沒載好，直接換頁比閃一下好
    } else {
      prepare(leaf) // 往前翻：上一頁一到就畫，先開始
    }
  }
  tween?.kill()
  updateColors()
  flipId++
  flip.value = { dir, leaf, base: dir === 'next' ? now + 1 : now }
  Object.assign(turn, { progress: 0, tilt, anchor })
  render()
  return true
}

/** fromRest：點擊翻頁（從靜止開始，前後都放慢）；否則是手放開時接續手指的速度 */
function settle(complete: boolean, speed = 0, fromRest = false) {
  const f = flip.value
  if (!f) return
  const id = flipId
  const target = complete ? 1 : 0
  const remaining = Math.abs(target - turn.progress)
  const duration = clamp((remaining * 0.62) / (1 + speed * 1.6), 0.14, 0.62)
  tween = gsap.to(turn, {
    progress: target,
    duration,
    ease: fromRest ? 'power2.inOut' : complete ? 'power2.out' : 'power3.out',
    onUpdate: render,
    onComplete: async () => {
      tween = null
      if (complete) setPage(f.dir === 'next' ? f.base : f.leaf)
      // 等新頁畫上去再清掉 canvas，避免閃一下；中間又開始下一次翻頁就交給它
      await nextTick()
      requestAnimationFrame(() => {
        if (id !== flipId) return
        flip.value = null
        curl?.clear()
      })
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
  if (canAnimate.value && beginFlip(dir)) settle(true, 0, true)
  else setPage(current() + (dir === 'next' ? 1 : -1))
}

/** 手指按下的高度換成可翻邊上的位置（0 頂 1 底） */
function anchorAt(clientY: number, leaf: number) {
  const rect = stage.value!.getBoundingClientRect()
  const b = box(leaf)
  return clamp((clientY - rect.top - (rect.height - b.height) / 2) / b.height, 0, 1)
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
  pendingPage = null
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
  /** 這次手勢開始的翻頁（flipId），0 = 沒有 */
  flip: number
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
    flip: 0,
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
    if (gesture?.kind === 'turn' && gesture.flip === flipId) settle(false)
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
      // 日漫：手指往右拖 = 下一頁。翻不了（第一頁/最後一頁、沒有動畫）時放開再決定要不要換頁或提示
      const dir: Dir = (dx > 0) === rtl.value ? 'next' : 'prev'
      g.kind = 'turn'
      g.expected = (dir === 'next' ? 1 : -1) * (rtl.value ? 1 : -1)
      if (canAnimate.value && beginFlip(dir, anchorAt(g.startY, dir === 'next' ? current() : current() - 1), 0)) {
        g.flip = flipId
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
    if (flip.value && g.flip === flipId) {
      // 捲軸大約跟著手指走；手指往上斜拉，下面的角就捲得比較多
      const width = box(flip.value.leaf).width || stageW.value
      turn.progress = clamp((dx * g.expected) / (width * 0.9), 0, 1)
      turn.tilt = clamp((-0.6 * dy) / Math.max(Math.abs(dx), 32), -0.45, 0.45)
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
    if (flip.value && g.flip === flipId) {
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
  if (prepareTimer) clearTimeout(prepareTimer)
  curl?.dispose()
  curl = null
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
            ref="baseImg"
            :key="displayIndex"
            :src="urls.get(displayIndex)"
            :alt="`第 ${displayIndex + 1} 頁`"
            :data-index="displayIndex"
            class="size-full object-contain"
            draggable="false"
            decoding="sync"
            @load="emit('loaded', displayIndex, $event.target as HTMLImageElement)"
          />
          <div v-else class="grid size-full place-items-center text-sm text-muted-foreground">載入中…</div>
        </div>
      </div>
    </div>

    <!-- 上層：正在捲的那一頁和它的影子，用 WebGL 畫；沒在翻的時候是透明的 -->
    <canvas ref="canvas" class="pointer-events-none absolute inset-0 size-full" aria-hidden="true" />
  </div>
</template>
