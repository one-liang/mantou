// 檔名排序與書名整理

const collator = new Intl.Collator('zh-Hant', { numeric: true, sensitivity: 'base' })

/** 全形轉半形、去頭尾空白，讓「０１」和「01」視為相同 */
export function normalizeText(text: string): string {
  return text.normalize('NFKC').replace(/\s+/g, ' ').trim()
}

/** 自然排序：page2 排在 page10 前面 */
export function naturalCompare(a: string, b: string): number {
  return collator.compare(normalizeText(a), normalizeText(b))
}

export function naturalSortBy<T>(items: T[], key: (item: T) => string): T[] {
  return [...items].sort((a, b) => naturalCompare(key(a), key(b)))
}

/** 去掉副檔名 */
export function stripExtension(name: string): string {
  return name.replace(/\.[^./\\]+$/, '')
}

/** 取路徑最後一段 */
export function baseName(path: string): string {
  const parts = path.split(/[/\\]/).filter(Boolean)
  return parts[parts.length - 1] ?? path
}

// 卷/話標記：第01卷、第 3 話、Vol.2、v03、#4、Ch.5、Chapter 6、最後的數字
const VOLUME_PATTERNS: RegExp[] = [
  /第\s*[\d一二三四五六七八九十百零〇]+\s*[卷巻話话回集冊册部篇章]/gi,
  /\b(?:vol(?:ume)?|v|ch(?:apter)?|ep(?:isode)?|#)\.?\s*\d+(?:\.\d+)?\b/gi,
  /[卷巻]\s*\d+/g,
]

/** 從「進擊的巨人 第01卷」推出作品名「進擊的巨人」；推不出來就回傳原名 */
export function guessSeriesTitle(bookTitle: string): string {
  return inferSeriesTitle(bookTitle) ?? normalizeText(stripExtension(bookTitle))
}

/** 同上，但書名只有卷號（「第01卷」「v03」「001」）推不出作品名時回傳 null，讓使用者自己選 */
export function inferSeriesTitle(bookTitle: string): string | null {
  let title = normalizeText(stripExtension(bookTitle))
  // 去掉 [漢化組] (2020) 這類標籤
  title = title.replace(/\[[^\]]*\]|【[^】]*】|\([^)]*\)|（[^）]*）/g, ' ')
  for (const pattern of VOLUME_PATTERNS) title = title.replace(pattern, ' ')
  // 結尾單獨的數字，例如「海賊王 105」
  title = title.replace(/[\s_\-–—.]+\d+(?:\.\d+)?$/g, ' ')
  title = title.replace(/[\s_\-–—.:：]+$/g, '').replace(/^[\s_\-–—.:：]+/g, '')
  title = normalizeText(title)
  if (!title || /^\d+(?:\.\d+)?$/.test(title)) return null
  return title
}

/** 作品名比對用的鍵（忽略大小寫、全半形、空白） */
export function seriesKey(title: string): string {
  return normalizeText(title).toLowerCase().replace(/\s+/g, '')
}

/** 從書名抓卷數，書背上的大數字用；抓不到回傳 null */
export function volumeNumber(title: string): string | null {
  const text = normalizeText(title)
  const patterns = [
    /第\s*(\d+(?:\.\d+)?)\s*[卷巻話话回集冊册部篇章]/i,
    /\b(?:vol(?:ume)?|v|ch(?:apter)?|ep|#)\.?\s*(\d+(?:\.\d+)?)\b/i,
    /[卷巻]\s*(\d+)/,
    /(\d+(?:\.\d+)?)\s*$/,
  ]
  for (const pattern of patterns) {
    const match = pattern.exec(text)
    if (match?.[1]) return String(Number(match[1]))
  }
  return null
}

const IMAGE_EXTENSIONS =['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'bmp']
const ARCHIVE_EXTENSIONS = ['zip', 'cbz']

export function extensionOf(name: string): string {
  const match = /\.([^./\\]+)$/.exec(name)
  return match?.[1]?.toLowerCase() ?? ''
}

/** 系統產生的雜檔（macOS 的 __MACOSX、._ 開頭、Thumbs.db 等） */
export function isJunkPath(path: string): boolean {
  return path.split(/[/\\]/).some((part) => part.startsWith('.') || part === '__MACOSX' || part.toLowerCase() === 'thumbs.db')
}

export function isImageName(name: string): boolean {
  return IMAGE_EXTENSIONS.includes(extensionOf(name)) && !isJunkPath(name)
}

export function isArchiveName(name: string): boolean {
  return ARCHIVE_EXTENSIONS.includes(extensionOf(name)) && !isJunkPath(name)
}

export function mimeFromName(name: string): string {
  const ext = extensionOf(name)
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg'
  if (ext === 'png') return 'image/png'
  if (ext === 'webp') return 'image/webp'
  if (ext === 'avif') return 'image/avif'
  if (ext === 'gif') return 'image/gif'
  if (ext === 'bmp') return 'image/bmp'
  return 'application/octet-stream'
}
