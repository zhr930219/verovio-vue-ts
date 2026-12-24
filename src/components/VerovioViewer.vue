<script setup lang="ts">
import { ref, shallowRef, onMounted, onBeforeUnmount } from 'vue'
import { VerovioToolkit } from 'verovio/esm'
import createVerovioModule from 'verovio/wasm'
import type { VerovioOptions, VerovioModule } from 'verovio'
const angle = ref(0)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const fileInputRef = ref<HTMLInputElement | null>(null)
let rafId = 0
const draw = () => {
  const canvas = canvasRef.value as HTMLCanvasElement
  if (!canvas) return
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D
  if (!ctx) return
  const squareSize = 30
  const x = (canvas.width - squareSize) / 2
  const y = (canvas.height - squareSize) / 2
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.save()
  ctx.translate(x + squareSize / 2, y + squareSize / 2)
  ctx.rotate((angle.value * Math.PI) / 180)
  ctx.fillStyle = '#2c3e50'
  ctx.fillRect(-squareSize / 2, -squareSize / 2, squareSize, squareSize)
  ctx.restore()
  angle.value = (angle.value + 2) % 360
  rafId = requestAnimationFrame(draw)
}
const total = ref(0)
const renderResultList = ref<string[]>([])
const mainSvg = ref('')

const verovioWorkerOptions: VerovioOptions = {
  footer: 'none',
  scale: 5
}
const verovioModule = shallowRef<VerovioModule | null>(null)
const verovioToolkit = shallowRef<VerovioToolkit | null>(null)

const init = async () => {
  verovioModule.value = await createVerovioModule()
  verovioToolkit.value = new VerovioToolkit(verovioModule.value)
  verovioToolkit.value.setOptions(verovioWorkerOptions)
}
const renderMusicXML = (xml: string) => {
  const toolkit = verovioToolkit.value as VerovioToolkit
  toolkit.loadData(xml)
  total.value = toolkit.getPageCount()
  renderResultList.value = []
  Array.from({ length: total.value }, (_, i) => i + 1).forEach((pageNum) => {
    const svg = toolkit.renderToSVG(pageNum)
    renderResultList.value.push(svg)
    if (pageNum === 1) {
      mainSvg.value = svg
    }
  })
}
const handleFileChange = (e: Event) => {
  const target = e.target as HTMLInputElement
  const files = target.files
  if (!files || !files.length) {
    console.warn('No file selected.')
    return
  }
  const file = files[0]
  const reader = new FileReader()
  reader.onload = (ev) => {
    const musicXmlString = ev.target ? ev.target.result : ''
    renderMusicXML(musicXmlString as string)
  }
  reader.onerror = () => {
    console.error('[VerovioViewer] FileReader error:', reader.error)
  }
  reader.readAsText(file)
}
const handlePageChange = (targetPage: number) => {
  const toolkit = verovioToolkit.value as VerovioToolkit
  mainSvg.value = toolkit.renderToSVG(targetPage, true)
}
onMounted(() => {
  draw()
  init()
})
onBeforeUnmount(() => {
  cancelAnimationFrame(rafId)
})
</script>

<template>
  <div class="verovio">
    <input ref="fileInputRef" style="display: none;" @change="handleFileChange" :multiple="false" type="file" id="fileInput" />
    <label for="fileInput">
      <button class="btn" @click="fileInputRef?.click()">choose musicXML</button>
    </label>
    <div class="performance">
      <canvas width="60" height="60" ref="canvasRef" id="canvas"></canvas>
    </div>
    <div id="verovio-container" v-html="mainSvg"></div>
    <div id="verovio-list-container">
      <span
        @click="handlePageChange(index + 1)"
        v-html="item"
        v-for="(item, index) in renderResultList"
        :key="index"
      ></span>
    </div>
  </div>
</template>

<style scoped>

#verovio-container {
  width: 100%;
  height: 100%;
}

#verovio-container :deep(svg) {
  flex-grow: 1;
  max-width: 100vw;
  height: auto;
}

.performance {
  position: absolute;
  right: 0;
  top: 0;
}
.btn {
  outline: none;
  border: solid 1px #2c3e50;
  border-radius: 4px;
  margin: 6px;
  background-color: #fff;
  color: #2c3e50;
}
.btn:hover {
  background-color: #2c3e50;
  color: #fff;
  cursor: pointer;
}
</style>
