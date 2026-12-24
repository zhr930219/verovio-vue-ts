import type { toolkit } from 'verovio'

export type MessageArgs<T extends keyof toolkit> = {
  func: T
  data: Parameters<toolkit[T]>
}

// every request carries a runtime key; responses are matched on it
export type RequestArgs = {
  [K in keyof toolkit]: MessageArgs<K> & { key: string }
}[keyof toolkit]

export type ResponseArgs = {
  func: string
  key?: string
  data?: unknown
  error?: string
}

export type PostMessage = <K extends keyof toolkit>(
  msg: MessageArgs<K>
) => Promise<Awaited<ReturnType<toolkit[K]>>>
