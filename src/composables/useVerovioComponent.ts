import { ref, shallowRef, onMounted, onBeforeUnmount, nextTick, computed, type Ref } from 'vue'
import { storeToRefs } from 'pinia'
import IdleTaskQueue from '@/lib/task'
import { generateSegmentedID } from '@/utils/utils'
import { usePerformanceChecker } from '@/hooks/usePerformanceChecker'
import { useVerovioWorker } from '@/hooks/useVerovioWorker'
import { useSegmentedID } from '@/stores/segmentedID'
import { useSvgPanZoom, prepareSvgViewport } from '@/hooks/useSvgPanZoom'
import svgpanzoom from 'svg-pan-zoom'
import customEventsHandler from '@/lib/CustomEventsHandler'
import type { VerovioOptions } from 'verovio'
import type { PostMessage } from '@/lib/verovioProtocol'
import { useMonacoEditor } from '@/hooks/useMonacoEditor'

const CONTAINER_ID_PREFIX = 'verovio-container'

const DEFAULT_OPTIONS: VerovioOptions = {
  footer: 'none',
  scale: 5
}

export function useVerovioComponent(
  options: {
    fileInputRef?: Ref<HTMLInputElement | null>
    canvasRef?: Ref<HTMLCanvasElement | null>
    monacoRef?: Ref<HTMLDivElement | null>
  } = {}
) {
  const random = ref(generateSegmentedID(3, 6))
  const instanceId = computed(() => `${CONTAINER_ID_PREFIX}-${random.value}`)

  const segmentedStore = useSegmentedID()
  const { update } = segmentedStore
  const { id: segmentedId } = storeToRefs(segmentedStore)

  const verovioWorker = shallowRef(useVerovioWorker())

  const fileInputRef = options.fileInputRef ?? ref<HTMLInputElement | null>(null)
  const canvasRef = options.canvasRef ?? ref<HTMLCanvasElement | null>(null)
  const monacoRef = options.monacoRef ?? ref<HTMLDivElement | null>(null)

  const page = ref(1)
  const total = ref(0)
  const loading = ref(false)
  const error = ref('')
  const svgRef = ref('')
  const renderResultList = ref<string[]>([])
  const currentNodeId = ref('')
  const isChooseHover = ref(false)
  const fileList = ref<File[] | null[]>([])

  const idleTaskQueue = new IdleTaskQueue()
  const spz = shallowRef<ReturnType<typeof svgpanzoom> | null>(null)
  const { draw, stop } = usePerformanceChecker({ canvasRef })
  const {
    editorInstance,
    createEditor,
    destroyEditor,
    setValue: setEditorValue,
    getValue: getEditorValue,
    formatDocument
  } = useMonacoEditor(monacoRef)

  // drop stale async work after reload/unmount
  let renderToken = 0
  let disposed = false

  const postMessage: PostMessage = (msg) => verovioWorker.value.postMessage(msg)

  // document-level delegation: survives innerHTML swaps
  let activeNote: SVGGElement | null = null

  const clearNoteSelection = () => {
    if (activeNote) {
      activeNote.removeAttribute('fill')
      activeNote.classList.remove('active')
      activeNote = null
    }
    currentNodeId.value = ''
  }

  const handleNoteClick = (g: SVGGElement) => {
    if (activeNote && activeNote !== g) {
      activeNote.removeAttribute('fill')
      activeNote.classList.remove('active')
    }
    g.setAttribute('fill', '#25d3d1')
    g.classList.add('active')
    activeNote = g
    currentNodeId.value = g.id
  }

  const handleDocumentClick = (e: MouseEvent) => {
    const target = e.target as Element | null
    const note = target?.closest?.('g.note') as SVGGElement | null
    const container = document.getElementById(instanceId.value)
    if (note && container?.contains(note)) {
      handleNoteClick(note)
      return
    }
    if (target?.closest?.('button, a, input, select, textarea, label')) return
    clearNoteSelection()
  }

  let panZoomRafId = 0

  const initPanZoom = (): Promise<void> => {
    destroyPanZoom()
    return new Promise((resolve) => {
      nextTick(() => {
        if (disposed) return resolve()
        // double rAF: init after first paint so size reads don't force a reflow
        panZoomRafId = requestAnimationFrame(() => {
          panZoomRafId = requestAnimationFrame(() => {
            panZoomRafId = 0
            if (disposed) return resolve()
            // skip if the loading branch replaced the DOM
            const container = document.getElementById(instanceId.value)
            if (container?.querySelector('svg')) {
              spz.value = useSvgPanZoom(instanceId.value, {
                zoomEnabled: true,
                fit: true,
                center: true,
                customEventsHandler
              })
            }
            resolve()
          })
        })
      })
    })
  }

  const destroyPanZoom = () => {
    if (panZoomRafId) {
      cancelAnimationFrame(panZoomRafId)
      panZoomRafId = 0
    }
    if (spz.value) {
      spz.value.destroy()
      spz.value = null
    }
  }

  const setDefaultOptions = async () => {
    return postMessage({ func: 'setOptions', data: [DEFAULT_OPTIONS] })
  }

  const loadMusicXML = async (xml: string) => {
    const token = ++renderToken
    loading.value = true
    error.value = ''
    svgRef.value = ''
    clearNoteSelection()
    destroyPanZoom()

    try {
      const loaded = await postMessage({ func: 'loadData', data: [xml] })
      if (token !== renderToken) return
      if (!loaded) throw new Error('loadData failed: invalid MusicXML')

      const pageCount = await postMessage({ func: 'getPageCount', data: [] })
      if (token !== renderToken) return

      total.value = pageCount
      page.value = 1

      await renderAllPages(pageCount, token)
    } catch (e) {
      if (token !== renderToken) return
      error.value = e instanceof Error ? e.message : String(e)
      console.error('[Verovio] loadMusicXML failed:', e)
      loading.value = false
    }
  }

  const renderAllPages = async (pageCount: number, token: number) => {
    // drop stale list and pending idle tasks so they cannot write back
    idleTaskQueue.clearTasks()
    renderResultList.value = []

    const pageSvgs: (string | undefined)[] = new Array(pageCount)
    const promises = Array.from({ length: pageCount }, (_, i) => {
      const pageNum = i + 1
      return postMessage({ func: 'renderToSVG', data: [pageNum, true] }).then((svg) => {
        if (token !== renderToken) return
        pageSvgs[i] = svg
        if (pageNum === 1) svgRef.value = prepareSvgViewport(svg)
      })
    })

    await Promise.all(promises)
    if (token !== renderToken) return

    loading.value = false

    if (svgRef.value) {
      // queue thumbnails only after pan-zoom init: idle writes during init force a reflow
      await initPanZoom()
    }
    if (token !== renderToken) return

    pageSvgs.forEach((svg, i) => {
      if (svg !== undefined) setRenderResult(svg, i, token)
    })
  }

  const setRenderResult = (svg: string, i: number, token: number) => {
    idleTaskQueue.addTask(() => {
      if (token !== renderToken) return
      renderResultList.value[i] = svg
    })
  }

  const handlePageChange = async (targetPage: number) => {
    const token = renderToken
    page.value = targetPage
    loading.value = true

    try {
      const svg = await postMessage({
        func: 'renderToSVG',
        data: [targetPage, true]
      })
      if (token !== renderToken) return

      svgRef.value = prepareSvgViewport(svg)
      loading.value = false

      if (svgRef.value) {
        initPanZoom()
      }
    } catch (e) {
      if (token !== renderToken) return
      error.value = e instanceof Error ? e.message : String(e)
      console.error('[Verovio] renderToSVG failed:', e)
      loading.value = false
    }
  }

  const triggerFileInput = () => {
    fileInputRef.value?.click()
  }

  const handleFileChange = async (e: Event) => {
    const target = e.target as HTMLInputElement
    const files = target.files
    if (!files?.length) {
      fileList.value = []
      return
    }

    fileList.value = [files[0]]

    try {
      const text = await files[0].text()
      await loadMusicXML(text)
    } catch (err) {
      error.value = err instanceof Error ? err.message : String(err)
      console.error('[Verovio] read file failed:', err)
      loading.value = false
    }
  }

  const getOptions = async () => {
    const response = await postMessage({ func: 'getOptions', data: [] })
    console.log('[Verovio] getOptions:', response)
    return response
  }

  const getDefaultOptions = async () => {
    const response = await postMessage({ func: 'getDefaultOptions', data: [] })
    console.log('[Verovio] getDefaultOptions:', response)
    return response
  }

  const getMEI = async () => {
    const response = await postMessage({ func: 'getMEI', data: [] })
    console.log('[Verovio] getMEI:', response)
    return response
  }

  const getElementAttr = async () => {
    if (!currentNodeId.value) return
    const response = await postMessage({
      func: 'getElementAttr',
      data: [currentNodeId.value]
    })
    console.log('[Verovio] getElementAttr:', response)
    return response
  }

  const handleKeyUp = async (e: KeyboardEvent) => {
    const arrowKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
    if (!arrowKeys.includes(e.code) || !currentNodeId.value) return

    try {
      const attr = await postMessage({
        func: 'getElementAttr',
        data: [currentNodeId.value]
      })
      if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
        console.log('[Verovio] arrow nav attr:', attr)
        // TODO: implement pitch navigation
      }
    } catch (err) {
      console.error('[Verovio] getElementAttr failed:', err)
    }
  }

  const handleResize = () => {
    if (spz.value) {
      spz.value.resize()
      spz.value.fit()
      spz.value.center()
    }
  }

  const onReady = async () => {
    await setDefaultOptions()
    console.log('[Verovio] worker ready, options set')
  }

  verovioWorker.value.addListener('ready', onReady)

  onMounted(() => {
    draw()
    document.addEventListener('click', handleDocumentClick)
    window.addEventListener('resize', handleResize)
    window.addEventListener('keyup', handleKeyUp)
    createEditor()
  })

  onBeforeUnmount(() => {
    disposed = true
    renderToken++
    verovioWorker.value.removeListener('ready', onReady)
    document.removeEventListener('click', handleDocumentClick)
    window.removeEventListener('resize', handleResize)
    window.removeEventListener('keyup', handleKeyUp)
    clearNoteSelection()
    destroyPanZoom()
    destroyEditor()
    idleTaskQueue.clearTasks()
    verovioWorker.value.destroy()
    stop()
  })

  return {
    random,
    instanceId,
    segmentedId,

    update,

    page,
    total,
    loading,
    error,
    svgRef,
    renderResultList,
    currentNodeId,
    isChooseHover,
    fileList,

    fileInputRef,
    canvasRef,
    monacoRef,

    loadMusicXML,
    handlePageChange,
    getOptions,
    getDefaultOptions,
    getMEI,
    getElementAttr,

    triggerFileInput,
    handleFileChange,

    editorInstance
  }
}
