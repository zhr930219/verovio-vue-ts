import { VerovioToolkit } from 'verovio/esm'
import createVerovioModule from 'verovio/wasm'
import type { RequestArgs, ResponseArgs } from '@/lib/verovioProtocol'

const VerovioModule = await createVerovioModule()
const verovioToolkit = new VerovioToolkit(VerovioModule)

const handleMessage = async (event: MessageEvent<RequestArgs>) => {
  const { func, data, key } = event.data
  try {
    const method = verovioToolkit[func] as ((...args: unknown[]) => unknown) | undefined
    if (typeof method !== 'function') {
      throw new Error(`Unknown toolkit method: ${String(func)}`)
    }
    // await passes non-promises through: sync and async share one path
    const result = await method.apply(verovioToolkit, data as unknown[])
    const response: ResponseArgs = { func, key, data: result }
    self.postMessage(response)
  } catch (error) {
    const response: ResponseArgs = {
      func,
      key,
      error: error instanceof Error ? error.message : String(error)
    }
    self.postMessage(response)
  }
}

self.addEventListener('message', handleMessage)

self.postMessage({ func: 'ready', data: Object.keys(VerovioToolkit) })
