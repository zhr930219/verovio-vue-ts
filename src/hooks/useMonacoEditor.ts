import { shallowRef, type Ref } from 'vue'
import * as monaco from 'monaco-editor'
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'
import JsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker'
import HTMLWorker from 'monaco-editor/esm/vs/language/html/html.worker?worker'
import TSWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker'

// module-level side effects (run once on import)

self.MonacoEnvironment = {
  getWorker(_, label) {
    if (label === 'json') return new JsonWorker()
    if (label === 'html' || label === 'xml') return new HTMLWorker()
    if (label === 'typescript' || label === 'javascript') return new TSWorker()
    return new EditorWorker()
  }
}

monaco.languages.setLanguageConfiguration('html', {
  surroundingPairs: [
    { open: '<', close: '>' },
    { open: '{', close: '}' },
    { open: '[', close: ']' },
    { open: '(', close: ')' }
  ],
  autoClosingPairs: [
    { open: '<', close: '>' },
    { open: '{', close: '}' },
    { open: '[', close: ']' },
    { open: '(', close: ')' },
    { open: '"', close: '"', notIn: ['string', 'comment'] },
    { open: "'", close: "'", notIn: ['string', 'comment'] }
  ]
})

monaco.editor.defineTheme('verovio-theme', {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'delimiter.curly', foreground: '#68217a' },
    { token: 'delimiter.square', foreground: '#008800' },
    { token: 'delimiter.parenthesis', foreground: '#ffa600' },
    { token: 'number', foreground: '#2ecc71', fontStyle: 'italic' },
    { token: 'comment', foreground: '#adadad', fontStyle: 'italic' },
    { token: 'typeKeywords', foreground: '#e67e22' },
    { token: 'keywords', foreground: '#2980b9' },
    { token: 'identifier', foreground: '#8e44ad' },
    { token: 'comment.content', foreground: '#ff0000' }
  ],
  colors: {}
})

monaco.editor.setTheme('verovio-theme')

interface UseMonacoEditorOptions {
  language?: string
  tabSize?: number
  fontSize?: number
  codeLensFontSize?: number
  acceptSuggestionOnEnter?: 'on' | 'off' | 'smart'
  scrollBeyondLastLine?: boolean
  lineNumbers?: 'on' | 'off' | 'relative' | 'interval'
  automaticLayout?: boolean
}

const DEFAULT_EDITOR_OPTIONS: UseMonacoEditorOptions = {
  language: 'html',
  tabSize: 2,
  fontSize: 17,
  codeLensFontSize: 17,
  acceptSuggestionOnEnter: 'on',
  scrollBeyondLastLine: false,
  lineNumbers: 'on',
  automaticLayout: true
}

export function useMonacoEditor(containerRef: Ref<HTMLDivElement | null>) {
  const editorInstance = shallowRef<monaco.editor.IStandaloneCodeEditor | null>(null)

  const createEditor = (overrides?: UseMonacoEditorOptions) => {
    if (!containerRef.value || editorInstance.value) return

    editorInstance.value = monaco.editor.create(containerRef.value, {
      value: '',
      theme: 'verovio-theme',
      ...DEFAULT_EDITOR_OPTIONS,
      ...overrides
    })
  }

  const destroyEditor = () => {
    editorInstance.value?.dispose()
    editorInstance.value = null
  }

  const setValue = (value: string) => {
    editorInstance.value?.setValue(value)
  }

  const getValue = (): string => {
    return editorInstance.value?.getValue() ?? ''
  }

  const formatDocument = () => {
    editorInstance.value?.getAction('editor.action.formatDocument')?.run()
  }

  return {
    editorInstance,
    createEditor,
    destroyEditor,
    setValue,
    getValue,
    formatDocument
  }
}
