import { onScopeDispose, ref, watch, type Ref, type WatchSource } from 'vue'

/** Blob → 可給 <img> 用的網址，Blob 換掉或元件卸載時自動釋放 */
export function useObjectUrl(source: WatchSource<Blob | null | undefined>): Ref<string | undefined> {
  const url = ref<string>()
  const release = () => {
    if (url.value) URL.revokeObjectURL(url.value)
    url.value = undefined
  }
  watch(
    source,
    (blob) => {
      release()
      if (blob) url.value = URL.createObjectURL(blob)
    },
    { immediate: true },
  )
  onScopeDispose(release)
  return url
}
