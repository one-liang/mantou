// 輕量 ZIP / CBZ 讀取器
// 只讀檔案尾端的「中央目錄」，再用 Blob.slice 取出每個檔案，
// 不會把整個壓縮檔一次載進記憶體，手機上開上百 MB 的 CBZ 也不吃力。
import { inflate } from 'fflate'

export interface ZipEntry {
  name: string
  /** 0 = 未壓縮（CBZ 常見），8 = Deflate */
  method: number
  compressedSize: number
  size: number
  localHeaderOffset: number
  encrypted: boolean
}

const EOCD_SIGNATURE = 0x06054b50
const ZIP64_LOCATOR_SIGNATURE = 0x07064b50
const CENTRAL_SIGNATURE = 0x02014b50
const LOCAL_SIGNATURE = 0x04034b50

async function readBytes(blob: Blob, start: number, end: number): Promise<DataView> {
  const buffer = await blob.slice(start, end).arrayBuffer()
  return new DataView(buffer)
}

function u64(view: DataView, offset: number): number {
  return Number(view.getBigUint64(offset, true))
}

const utf8Strict = new TextDecoder('utf-8', { fatal: true })

/** 檔名編碼：有 UTF-8 旗標就用 UTF-8；沒有的話依序試 UTF-8、Big5（台灣 Windows 壓的）、GBK */
function decodeName(bytes: Uint8Array, utf8Flag: boolean): string {
  if (utf8Flag) return new TextDecoder('utf-8').decode(bytes)
  try {
    return utf8Strict.decode(bytes)
  } catch {
    for (const label of ['big5', 'gbk']) {
      try {
        return new TextDecoder(label, { fatal: true }).decode(bytes)
      } catch {
        // 換下一種
      }
    }
    return new TextDecoder('utf-8').decode(bytes)
  }
}

export async function listZipEntries(blob: Blob): Promise<ZipEntry[]> {
  const tailSize = Math.min(blob.size, 65557)
  const tailStart = blob.size - tailSize
  const tail = await readBytes(blob, tailStart, blob.size)

  let eocd = -1
  for (let i = tail.byteLength - 22; i >= 0; i--) {
    if (tail.getUint32(i, true) === EOCD_SIGNATURE) {
      eocd = i
      break
    }
  }
  if (eocd < 0) throw new Error('這不是有效的 ZIP / CBZ 檔')

  let entryCount = tail.getUint16(eocd + 10, true)
  let cdSize = tail.getUint32(eocd + 12, true)
  let cdOffset = tail.getUint32(eocd + 16, true)

  // ZIP64：超過 4GB 或超過 65535 個檔案時
  const locator = eocd - 20
  if (locator >= 0 && tail.getUint32(locator, true) === ZIP64_LOCATOR_SIGNATURE) {
    const zip64EocdOffset = u64(tail, locator + 8)
    const zip64 = await readBytes(blob, zip64EocdOffset, zip64EocdOffset + 56)
    entryCount = u64(zip64, 32)
    cdSize = u64(zip64, 40)
    cdOffset = u64(zip64, 48)
  }

  const cd = await readBytes(blob, cdOffset, cdOffset + cdSize)
  const entries: ZipEntry[] = []
  let p = 0
  for (let n = 0; n < entryCount && p + 46 <= cd.byteLength; n++) {
    if (cd.getUint32(p, true) !== CENTRAL_SIGNATURE) break
    const flags = cd.getUint16(p + 8, true)
    const method = cd.getUint16(p + 10, true)
    let compressedSize = cd.getUint32(p + 20, true)
    let size = cd.getUint32(p + 24, true)
    const nameLength = cd.getUint16(p + 28, true)
    const extraLength = cd.getUint16(p + 30, true)
    const commentLength = cd.getUint16(p + 32, true)
    let localHeaderOffset = cd.getUint32(p + 42, true)

    const nameBytes = new Uint8Array(cd.buffer, cd.byteOffset + p + 46, nameLength)
    let name = decodeName(nameBytes, (flags & 0x800) !== 0)

    // 額外欄位：ZIP64 大小、Info-ZIP Unicode 路徑
    let e = p + 46 + nameLength
    const extraEnd = e + extraLength
    while (e + 4 <= extraEnd) {
      const id = cd.getUint16(e, true)
      const len = cd.getUint16(e + 2, true)
      let q = e + 4
      if (id === 0x0001) {
        if (size === 0xffffffff) { size = u64(cd, q); q += 8 }
        if (compressedSize === 0xffffffff) { compressedSize = u64(cd, q); q += 8 }
        if (localHeaderOffset === 0xffffffff) { localHeaderOffset = u64(cd, q) }
      } else if (id === 0x7075 && len > 5) {
        const unicode = new Uint8Array(cd.buffer, cd.byteOffset + e + 9, len - 5)
        name = new TextDecoder('utf-8').decode(unicode)
      }
      e += 4 + len
    }

    if (!name.endsWith('/')) {
      entries.push({ name, method, compressedSize, size, localHeaderOffset, encrypted: (flags & 1) !== 0 })
    }
    p += 46 + nameLength + extraLength + commentLength
  }
  return entries
}

function inflateAsync(data: Uint8Array): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    inflate(data, (error, result) => (error ? reject(error) : resolve(result)))
  })
}

/** 取出單一檔案內容 */
export async function readZipEntry(blob: Blob, entry: ZipEntry, type = 'application/octet-stream'): Promise<Blob> {
  if (entry.encrypted) throw new Error(`「${entry.name}」有密碼保護，無法讀取`)
  const header = await readBytes(blob, entry.localHeaderOffset, entry.localHeaderOffset + 30)
  if (header.getUint32(0, true) !== LOCAL_SIGNATURE) throw new Error(`「${entry.name}」的資料損毀`)
  const dataStart = entry.localHeaderOffset + 30 + header.getUint16(26, true) + header.getUint16(28, true)
  const raw = blob.slice(dataStart, dataStart + entry.compressedSize)

  if (entry.method === 0) return new Blob([raw], { type })
  if (entry.method === 8) {
    const inflated = await inflateAsync(new Uint8Array(await raw.arrayBuffer()))
    return new Blob([inflated as Uint8Array<ArrayBuffer>], { type })
  }
  throw new Error(`「${entry.name}」用了不支援的壓縮方式`)
}
