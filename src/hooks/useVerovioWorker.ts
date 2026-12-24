import type { toolkit } from 'verovio'
import type { MessageArgs, ResponseArgs } from '@/lib/verovioProtocol'

type ListenerType = 'ready' | 'destroy'
type WorkerListener = (data: unknown, func: string, key: string) => void

export class Deferred<T = unknown> {
  readonly promise: Promise<T>
  readonly resolve: (value: T | PromiseLike<T>) => void
  readonly reject: (reason?: unknown) => void
  constructor() {
    // executor runs synchronously
    let resolve!: (value: T | PromiseLike<T>) => void
    let reject!: (reason?: unknown) => void
    this.promise = new Promise<T>((res, rej) => {
      resolve = res
      reject = rej
    })
    this.resolve = resolve
    this.reject = reject
  }
}

type PendingMessage = {
  key: string
  deferred: Deferred
}

export class VerovioWorker {
  worker: Worker = new Worker(new URL('@/lib/verovioWorker.ts', import.meta.url), { type: 'module' })
  pending = new Map<string, PendingMessage>()
  listeners = new Map<ListenerType, WorkerListener[]>()
  abortController: AbortController
  destroyed = false
  private keySeq = 0

  constructor() {
    this.abortController = new AbortController()
    this.init()
  }

  init() {
    const signal = this.abortController.signal
    this.worker.addEventListener('message', this.handleMessage, { signal })
    this.worker.addEventListener('error', this.handleError, { signal })
  }

  handleMessage = (e: MessageEvent<ResponseArgs>) => {
    const { data, func, key, error } = e.data
    const callbacks = this.listeners.get(func as ListenerType)
    if (callbacks) {
      callbacks.forEach((callback) => {
        callback(data, func, key ?? '')
      })
    }
    if (key === undefined) return
    const item = this.pending.get(key)
    if (!item) return
    this.pending.delete(key)
    if (error) {
      item.deferred.reject(new Error(error))
    } else {
      item.deferred.resolve(data)
    }
  }

  handleError = (error: ErrorEvent) => {
    console.error(error)
    this.rejectPending(new Error(error.message || 'verovio worker error'))
  }

  rejectPending(reason: Error) {
    this.pending.forEach((item) => item.deferred.reject(reason))
    this.pending.clear()
  }

  addListener(func: ListenerType, callback: WorkerListener) {
    this.listeners.has(func) || this.listeners.set(func, [])
    this.listeners.get(func)!.push(callback)
  }

  removeListener(func: ListenerType, callback: WorkerListener) {
    const callbacks = this.listeners.get(func)
    if (!callbacks) return
    const index = callbacks.findIndex((listener) => listener === callback)
    if (index > -1) {
      callbacks.splice(index, 1)
    }
  }

  postMessage<T extends keyof toolkit>(data: MessageArgs<T>): Promise<Awaited<ReturnType<toolkit[T]>>> {
    const deferred = new Deferred()
    if (this.destroyed) {
      deferred.reject(new Error('verovio worker destroyed'))
      return deferred.promise as Promise<Awaited<ReturnType<toolkit[T]>>>
    }
    const key = String(++this.keySeq)
    this.pending.set(key, { key, deferred })
    this.worker.postMessage({ func: data.func, data: data.data, key })
    // the one type boundary: worker data is unknown across the wire
    return deferred.promise as Promise<Awaited<ReturnType<toolkit[T]>>>
  }

  destroy() {
    if (this.destroyed) return
    this.destroyed = true
    // reject pending calls so callers don't hang
    this.rejectPending(new Error('verovio worker destroyed'))
    this.abortController.abort()
    this.worker.terminate()
    this.listeners.clear()
  }
}

export const useVerovioWorker = (): VerovioWorker => {
  const worker = new VerovioWorker()
  return worker
}
