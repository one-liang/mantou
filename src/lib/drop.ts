// 電腦把檔案或資料夾拖進書庫：瀏覽器只給「資料夾本身」，要自己一層層打開拿到裡面的檔案
import type { PickedFile } from './importer'

function readFile(entry: FileSystemFileEntry): Promise<File> {
  return new Promise((resolve, reject) => entry.file(resolve, reject))
}

function readBatch(reader: FileSystemDirectoryReader): Promise<FileSystemEntry[]> {
  return new Promise((resolve, reject) => reader.readEntries(resolve, reject))
}

async function walk(entry: FileSystemEntry, out: PickedFile[]): Promise<void> {
  if (entry.isFile) {
    out.push({ file: await readFile(entry as FileSystemFileEntry), path: entry.fullPath.replace(/^\/+/, '') })
    return
  }
  if (!entry.isDirectory) return
  const reader = (entry as FileSystemDirectoryEntry).createReader()
  // 一次最多給 100 個，要一直讀到空為止
  for (let batch = await readBatch(reader); batch.length > 0; batch = await readBatch(reader)) {
    for (const child of batch) await walk(child, out)
  }
}

/** 一定要在 drop 事件當下同步呼叫（事件結束後 items 就讀不到了） */
export function filesFromDrop(transfer: DataTransfer | null | undefined): Promise<PickedFile[]> {
  if (!transfer) return Promise.resolve([])
  const entries = [...transfer.items]
    .filter((item) => item.kind === 'file')
    .map((item) => item.webkitGetAsEntry?.())
    .filter((entry): entry is FileSystemEntry => !!entry)
  const fallback = [...transfer.files].map((file) => ({ file, path: file.name }))
  if (entries.length === 0) return Promise.resolve(fallback)
  return (async () => {
    const out: PickedFile[] = []
    for (const entry of entries) await walk(entry, out)
    return out
  })()
}
