// 仿 Google Play 圖書「3D 翻頁效果」的捲頁：把整頁當成一張紙，沿著一根（可以斜放的）圓柱捲起來。
//
// 座標一律用「頁面空間」：書背在 x = 0、可以翻的那一邊在 x = W，y 往下。
// 日漫書背在右邊，畫到畫面上時再左右鏡像，所以幾何只要算一種方向。
//
// 捲頁的原理（跟 Play 圖書一樣是 3D 網格變形）：
// 手指把可翻邊上的一點 E 拉到 F，捲軸就是 E、F 之間的一條線；
// 捲軸「書背那一側」的紙平放不動，另一側先繞著半徑 r 的圓柱捲上來半圈，再平平地蓋回來（看到紙背）。

export interface CurlLayout {
  /** 整個閱讀區的大小（css px） */
  stageWidth: number
  stageHeight: number
  /** 這一頁在畫面上的大小，置中擺放（css px） */
  pageWidth: number
  pageHeight: number
  /** 日漫：書背在右邊 */
  rtl: boolean
}

export interface CurlPose {
  /** 0 = 平放蓋住，1 = 完全翻走、離開畫面 */
  curl: number
  /** 捲軸傾斜（tan）；正值 = 下面那個角先捲起來 */
  tilt: number
  /** 手指抓在可翻邊的哪個高度，0 = 頂、1 = 底 */
  anchor: number
}

export interface CurlGeometry {
  /** 捲軸上的一點（頁面空間） */
  ax: number
  ay: number
  /** 垂直捲軸、指向可翻邊的單位向量 */
  nx: number
  ny: number
  /** 圓柱半徑 */
  radius: number
  /** false = 還平放著，整頁照原樣畫 */
  active: boolean
}

const MAX_TILT = 0.5
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

/** 捲起來的圓柱半徑：頁寬的一成，太小的頁面也至少 16px */
export function curlRadius(pageWidth: number) {
  return clamp(pageWidth * 0.1, 16, 72)
}

export function curlGeometry(layout: CurlLayout, pose: CurlPose): CurlGeometry {
  const W = layout.pageWidth
  const H = layout.pageHeight
  const curl = clamp(pose.curl, 0, 1)
  const r0 = curlRadius(W)
  // 書背那一側到畫面邊緣還有多少空白（桌機寬螢幕會有）
  const off = Math.max(0, (layout.stageWidth - W) / 2)
  // 完全翻走時可翻邊落在這裡：整頁連同書背那一邊都翻出畫面外
  const endX = -(W + off + Math.PI * r0 + 2)
  const ex = W
  const ey = clamp(pose.anchor, 0, 1) * H
  const fx = W + (endX - W) * curl
  // 剛開始和快翻完時把傾斜收掉：一碰不會突然翻起一個角，翻走時也乾淨地離開
  const tilt = clamp(pose.tilt, -MAX_TILT, MAX_TILT) * (1 - curl) * Math.min(1, curl * 6)
  const len = Math.hypot(1, tilt)
  const nx = 1 / len
  const ny = tilt / len
  const dist = (ex - fx) * len
  // 剛拉起來時圓柱跟著變小，E 才會剛好落在手指的位置
  const radius = Math.min(r0, dist / Math.PI)
  const along = (dist + Math.PI * radius) / 2
  return { ax: ex - nx * along, ay: ey - ny * along, nx, ny, radius, active: dist > 0.5 }
}

/** 頁面上一點捲起來之後的位置 [x, y, z]，z 是離開桌面的高度。跟 vertex shader 的算法一模一樣。 */
export function curlPoint(g: CurlGeometry, x: number, y: number): [number, number, number] {
  if (!g.active) return [x, y, 0]
  const d = (x - g.ax) * g.nx + (y - g.ay) * g.ny
  if (d <= 0) return [x, y, 0]
  const bx = x - g.nx * d
  const by = y - g.ny * d
  const halfTurn = Math.PI * g.radius
  if (d < halfTurn) {
    const th = d / g.radius
    const s = g.radius * Math.sin(th)
    return [bx + g.nx * s, by + g.ny * s, g.radius * (1 - Math.cos(th))]
  }
  const back = d - halfTurn
  return [bx - g.nx * back, by - g.ny * back, 2 * g.radius]
}

// ───────── WebGL ─────────

const LEAF_VERT = `
attribute vec2 aPos;
uniform vec2 uPage;
uniform vec2 uAxis;
uniform vec2 uNormal;
uniform float uRadius;
uniform float uActive;
uniform vec2 uOrigin;
uniform float uMirror;
uniform vec2 uCanvas;
varying vec2 vUV;
varying vec3 vNormal;
varying vec2 vP;
const float PI = 3.14159265;
void main() {
  vec2 p = aPos * uPage;
  vP = p;
  vec3 pos = vec3(p, 0.0);
  vec3 n = vec3(0.0, 0.0, 1.0);
  float d = dot(p - uAxis, uNormal);
  if (uActive > 0.5 && d > 0.0) {
    vec2 base = p - uNormal * d;
    float halfTurn = PI * uRadius;
    if (d < halfTurn) {
      float th = d / uRadius;
      pos = vec3(base + uNormal * (uRadius * sin(th)), uRadius * (1.0 - cos(th)));
      n = vec3(-uNormal * sin(th), cos(th));
    } else {
      pos = vec3(base - uNormal * (d - halfTurn), 2.0 * uRadius);
      n = vec3(0.0, 0.0, -1.0);
    }
  }
  vec2 screen = vec2(uOrigin.x + uMirror * pos.x, uOrigin.y + pos.y);
  vec2 clip = screen / uCanvas * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, -pos.z / 4000.0, 1.0);
  vUV = vec2(uMirror > 0.0 ? aPos.x : 1.0 - aPos.x, aPos.y);
  vNormal = n;
}`

// 正面：原圖，捲起來的地方越側越暗；背面：紙色透一點點反過來的圖，像 Play 圖書那樣。
// 翻回來那片紙會在正面投一道影子：正面上一點 Q，對應到「蓋在它上面的那片紙」原本的位置 P，
// P 離頁面邊緣越遠（在頁外），Q 就離那片紙的邊越遠、影子越淡。
const LEAF_FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUV;
varying vec3 vNormal;
varying vec2 vP;
uniform sampler2D uTex;
uniform vec3 uPaper;
uniform vec3 uBack;
uniform vec2 uPage;
uniform vec2 uAxis;
uniform vec2 uNormal;
uniform float uRadius;
uniform float uActive;
uniform float uFlapShadow;
const float PI = 3.14159265;
void main() {
  vec4 t = texture2D(uTex, vUV);
  vec3 c = t.rgb + uPaper * (1.0 - t.a);
  vec3 n = normalize(vNormal);
  if (n.z >= 0.0) {
    float shade = mix(0.66, 1.0, n.z);
    float q = dot(vP - uAxis, uNormal);
    if (uActive > 0.5 && q <= 0.0) {
      vec2 p = vP + uNormal * (PI * uRadius - 2.0 * q);
      vec2 outside = max(vec2(0.0), max(-p, p - uPage));
      float s = 1.0 - clamp(length(outside) / (uRadius * 0.9 + 6.0), 0.0, 1.0);
      shade *= 1.0 - uFlapShadow * s * s;
    }
    gl_FragColor = vec4(c * shade, 1.0);
  } else {
    gl_FragColor = vec4(mix(uBack, c, 0.16) * mix(0.7, 1.0, -n.z), 1.0);
  }
}`

// 捲起來的紙在底下那頁投的影子：從圓柱最外緣往外漸淡
const SHADOW_VERT = `
attribute vec2 aPos;
uniform vec2 uPage;
uniform vec2 uOrigin;
uniform float uMirror;
uniform vec2 uCanvas;
varying vec2 vP;
void main() {
  vec2 p = aPos * uPage;
  vP = p;
  vec2 screen = vec2(uOrigin.x + uMirror * p.x, uOrigin.y + p.y);
  vec2 clip = screen / uCanvas * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`

const SHADOW_FRAG = `
precision mediump float;
varying vec2 vP;
uniform vec2 uAxis;
uniform vec2 uNormal;
uniform float uRadius;
uniform float uWidth;
uniform float uStrength;
void main() {
  float d = dot(vP - uAxis, uNormal) - uRadius;
  if (d < 0.0) discard;
  float s = 1.0 - clamp(d / uWidth, 0.0, 1.0);
  gl_FragColor = vec4(0.0, 0.0, 0.0, uStrength * s * s);
}`

const COLS = 56
const ROWS = 84

export type RGB = [number, number, number]

interface Program {
  program: WebGLProgram
  aPos: number
  u: Record<string, WebGLUniformLocation | null>
}

export class PageCurlRenderer {
  private gl!: WebGLRenderingContext
  private leaf!: Program
  private shadow!: Program
  private gridBuffer!: WebGLBuffer
  private gridIndex!: WebGLBuffer
  private gridCount = 0
  private quadBuffer!: WebGLBuffer
  private textures = new Map<number, WebGLTexture>()
  private width = 0
  private height = 0
  private paper: RGB = [1, 1, 1]
  private back: RGB = [0.97, 0.96, 0.93]
  private lost = false

  /** 不支援 WebGL 時回傳 null，呼叫的人改成直接換頁 */
  static create(canvas: HTMLCanvasElement): PageCurlRenderer | null {
    try {
      const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, depth: true })
      return gl ? new PageCurlRenderer(canvas, gl) : null
    } catch {
      return null
    }
  }

  private canvas: HTMLCanvasElement

  private constructor(canvas: HTMLCanvasElement, gl: WebGLRenderingContext) {
    this.canvas = canvas
    this.gl = gl
    this.init()
    canvas.addEventListener('webglcontextlost', this.onLost)
    canvas.addEventListener('webglcontextrestored', this.onRestored)
  }

  private onLost = (e: Event) => {
    e.preventDefault()
    this.lost = true
    this.textures.clear()
  }

  private onRestored = () => {
    this.init()
    this.lost = false
  }

  private init() {
    const gl = this.gl
    this.leaf = this.program(LEAF_VERT, LEAF_FRAG, ['uPage', 'uAxis', 'uNormal', 'uRadius', 'uActive', 'uOrigin', 'uMirror', 'uCanvas', 'uTex', 'uPaper', 'uBack', 'uFlapShadow'])
    this.shadow = this.program(SHADOW_VERT, SHADOW_FRAG, ['uPage', 'uOrigin', 'uMirror', 'uCanvas', 'uAxis', 'uNormal', 'uRadius', 'uWidth', 'uStrength'])

    // 一張 COLS × ROWS 的網格，座標 0~1，捲曲在 vertex shader 裡算
    const verts = new Float32Array((COLS + 1) * (ROWS + 1) * 2)
    let k = 0
    for (let r = 0; r <= ROWS; r++) {
      for (let c = 0; c <= COLS; c++) {
        verts[k++] = c / COLS
        verts[k++] = r / ROWS
      }
    }
    const indices = new Uint16Array(COLS * ROWS * 6)
    k = 0
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const i = r * (COLS + 1) + c
        indices.set([i, i + 1, i + COLS + 1, i + 1, i + COLS + 2, i + COLS + 1], k)
        k += 6
      }
    }
    this.gridCount = indices.length
    this.gridBuffer = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, this.gridBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW)
    this.gridIndex = gl.createBuffer()!
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.gridIndex)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW)
    this.quadBuffer = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW)

    gl.clearColor(0, 0, 0, 0)
    gl.depthFunc(gl.LEQUAL)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  }

  private program(vert: string, frag: string, uniforms: string[]): Program {
    const gl = this.gl
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(shader) ?? 'shader')
      return shader
    }
    const program = gl.createProgram()!
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vert))
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, frag))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(program) ?? 'program')
    const u: Program['u'] = {}
    for (const name of uniforms) u[name] = gl.getUniformLocation(program, name)
    return { program, aPos: gl.getAttribLocation(program, 'aPos'), u }
  }

  /** 畫布跟著閱讀區大小走；dpr 是裝置像素比 */
  resize(width: number, height: number, dpr: number) {
    this.width = width
    this.height = height
    const w = Math.max(1, Math.round(width * dpr))
    const h = Math.max(1, Math.round(height * dpr))
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w
      this.canvas.height = h
    }
  }

  /** paper：透明圖片底下的紙色；back：紙背的顏色。都是 0~1 */
  setColors(paper: RGB, back: RGB) {
    this.paper = paper
    this.back = back
  }

  has(key: number) {
    return this.textures.has(key)
  }

  /** 把一頁的圖放進顯示卡，之後翻這頁就不用再處理 */
  upload(key: number, source: TexImageSource) {
    if (this.lost) return
    const gl = this.gl
    const tex = this.textures.get(key) ?? gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    this.textures.set(key, tex)
  }

  /** 只留下這幾頁的圖，其他的從顯示卡釋放 */
  retain(keys: Iterable<number>) {
    const keep = new Set(keys)
    for (const [key, tex] of this.textures) {
      if (keep.has(key)) continue
      this.gl.deleteTexture(tex)
      this.textures.delete(key)
    }
  }

  /** 畫出 key 那一頁捲到 pose 的樣子；那頁的圖還沒準備好就回傳 false（畫面清空） */
  draw(layout: CurlLayout, pose: CurlPose, key: number) {
    const gl = this.gl
    if (this.lost) return false
    gl.viewport(0, 0, this.canvas.width, this.canvas.height)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    const tex = this.textures.get(key)
    if (!tex) return false

    const g = curlGeometry(layout, pose)
    const W = layout.pageWidth
    const H = layout.pageHeight
    const left = (layout.stageWidth - W) / 2
    const top = (layout.stageHeight - H) / 2
    const mirror = layout.rtl ? -1 : 1
    const originX = layout.rtl ? left + W : left
    const common = (p: Program) => {
      gl.useProgram(p.program)
      gl.uniform2f(p.u.uPage!, W, H)
      gl.uniform2f(p.u.uOrigin!, originX, top)
      gl.uniform1f(p.u.uMirror!, mirror)
      gl.uniform2f(p.u.uCanvas!, this.width, this.height)
      gl.uniform2f(p.u.uAxis!, g.ax, g.ay)
      gl.uniform2f(p.u.uNormal!, g.nx, g.ny)
      gl.uniform1f(p.u.uRadius!, g.radius)
    }

    const lift = Math.min(1, g.radius / curlRadius(W))
    gl.enable(gl.BLEND)
    if (g.active) {
      // 1. 影子：鋪在整頁範圍，只畫在圓柱外側
      common(this.shadow)
      gl.uniform1f(this.shadow.u.uWidth!, g.radius * 2 + 8)
      gl.uniform1f(this.shadow.u.uStrength!, 0.45 * lift)
      gl.disable(gl.DEPTH_TEST)
      gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer)
      gl.enableVertexAttribArray(this.shadow.aPos)
      gl.vertexAttribPointer(this.shadow.aPos, 2, gl.FLOAT, false, 0, 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }

    // 2. 紙本身：翻回來蓋住的部分要擋住底下，所以開深度測試
    common(this.leaf)
    gl.uniform1f(this.leaf.u.uActive!, g.active ? 1 : 0)
    gl.uniform1f(this.leaf.u.uFlapShadow!, 0.38 * lift)
    gl.uniform3f(this.leaf.u.uPaper!, ...this.paper)
    gl.uniform3f(this.leaf.u.uBack!, ...this.back)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.uniform1i(this.leaf.u.uTex!, 0)
    gl.enable(gl.DEPTH_TEST)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.gridBuffer)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.gridIndex)
    gl.enableVertexAttribArray(this.leaf.aPos)
    gl.vertexAttribPointer(this.leaf.aPos, 2, gl.FLOAT, false, 0, 0)
    gl.drawElements(gl.TRIANGLES, this.gridCount, gl.UNSIGNED_SHORT, 0)
    return true
  }

  clear() {
    if (this.lost) return
    this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT)
  }

  /** 離開閱讀器時釋放顯示卡記憶體 */
  dispose() {
    this.retain([])
    this.canvas.removeEventListener('webglcontextlost', this.onLost)
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored)
    this.gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}

// ───────── 圖片準備 ─────────

/** 把一頁圖解碼、縮到畫面大小（瀏覽器在背景做），放進顯示卡比較快、也省記憶體 */
export async function loadPageBitmap(url: string, maxWidth: number, maxHeight: number): Promise<ImageBitmap> {
  const img = new Image()
  img.src = url
  await img.decode()
  const scale = Math.min(1, maxWidth / img.naturalWidth, maxHeight / img.naturalHeight)
  if (scale > 0.97) return createImageBitmap(img)
  const resizeWidth = Math.max(1, Math.round(img.naturalWidth * scale))
  const resizeHeight = Math.max(1, Math.round(img.naturalHeight * scale))
  try {
    return await createImageBitmap(img, { resizeWidth, resizeHeight, resizeQuality: 'high' })
  } catch {
    return createImageBitmap(img)
  }
}

/** 已經顯示在畫面上的圖片，同步縮到畫面大小（來不及在背景準備時用） */
export function resizeImage(img: HTMLImageElement, maxWidth: number, maxHeight: number): TexImageSource {
  const scale = Math.min(1, maxWidth / img.naturalWidth, maxHeight / img.naturalHeight)
  if (scale > 0.97) return img
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  return canvas
}

let colorCtx: CanvasRenderingContext2D | null = null
/** 任何 CSS 顏色（包含 oklch）轉成 0~1 的 RGB */
export function readCssColor(color: string, fallback: RGB = [1, 1, 1]): RGB {
  colorCtx ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })
  if (!colorCtx || !color.trim()) return fallback
  colorCtx.clearRect(0, 0, 1, 1)
  colorCtx.fillStyle = '#000'
  colorCtx.fillStyle = color.trim()
  colorCtx.fillRect(0, 0, 1, 1)
  const [r, g, b] = colorCtx.getImageData(0, 0, 1, 1).data
  return [r! / 255, g! / 255, b! / 255]
}
