import { createUseStyles } from 'vue-jss-vite'
import type { ComputedRef } from 'vue'

interface JSSStyleValue {
  [property: string]: string | number | JSSStyleValue
}

export function defineStyles<T extends Record<string, JSSStyleValue>>(styles: T): () => ComputedRef<Record<keyof T, string>> {
  return createUseStyles(styles) as unknown as () => ComputedRef<Record<keyof T, string>>
}
