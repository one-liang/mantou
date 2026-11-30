import type { Observable } from 'dexie'
import { onScopeDispose, shallowRef, type ShallowRef } from 'vue'

/** 把 Dexie 的 liveQuery 接到 Vue：資料庫一變，ref 就更新 */
export function useObservable<T>(observable: Observable<T>, initial?: T): ShallowRef<T | undefined> {
  const value = shallowRef<T | undefined>(initial)
  const subscription = observable.subscribe({
    next: (next) => (value.value = next),
    error: (error) => console.error(error),
  })
  onScopeDispose(() => subscription.unsubscribe())
  return value
}
