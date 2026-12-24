<script setup lang="ts">
import { ref } from 'vue'
import { useVerovioComponent } from '@/composables/useVerovioComponent'
import LoadingSpinner from '@/components/LoadingSpinner.vue'

const fileInputRef = ref<HTMLInputElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const monacoRef = ref<HTMLDivElement | null>(null)

const ctx = useVerovioComponent({ fileInputRef, canvasRef, monacoRef })
</script>

<template>
  <div class="verovio">
    <div class="performance">
      <canvas width="60" height="60" ref="canvasRef"></canvas>
    </div>
   

    <span class="text">{{ ctx.segmentedId.value }}</span>
    <span v-if="ctx.error.value" class="error-text">{{ ctx.error.value }}</span>
    <button class="btn" @click="ctx.update()">updateSegmentedID</button>
    <button class="btn" @click="ctx.getOptions()">getOptions</button>
    <button class="btn" @click="ctx.getDefaultOptions()">getDefaultOptions</button>

    <input
      ref="fileInputRef"
      style="display: none"
      type="file"
      :id="`fileInput-${ctx.random.value}`"
      :multiple="false"
      @change="ctx.handleFileChange"
    />
    <label :for="`fileInput-${ctx.random.value}`">
      <button class="btn" @click="ctx.triggerFileInput()">choose musicXML</button>
    </label>

    
    <div class="verovio-container-wrapper">
      <div
        class="verovio-list-container"
        :id="`verovio-list-container-${ctx.random.value}`"
      >
        <div
          v-for="(item, index) in ctx.renderResultList.value"
          :key="index"
          class="verovio-list-item"
          @click="ctx.handlePageChange(index + 1)"
        >
          <div class="svg-container" v-html="item"></div>
          <div class="page-num">{{ index + 1 }}</div>
        </div>
      </div>

      <div v-if="!ctx.loading.value" class="verovio-container">
        <div
          v-html="ctx.svgRef.value"
          class="verovio-container-svg"
          :id="ctx.instanceId.value"
        ></div>
      </div>
      <div v-else class="verovio-container">
        <LoadingSpinner />
      </div>
    </div>
   

  </div>
</template>

<style scoped>
.verovio {
  height: 100%;
  width: 100%;
}
.verovio-container-wrapper {
  display: flex;
  width: 100%;
  height: 100%;
}
.verovio-container {
  width: 100%;
  height: calc(100% - 25px);
}
.verovio-list-container {
  height: calc(100% - 25px);
  overflow-y: auto;
  overflow-x: hidden;
}
.verovio-list-container::-webkit-scrollbar {
  width: 6px;
}
.verovio-list-container:hover::-webkit-scrollbar-thumb,
.verovio-list-container:active::-webkit-scrollbar-thumb {
  background: #2c3e50;
}
.verovio-list-container::-webkit-scrollbar-track {
  background-color: #fff;
}
.verovio-list-container::-webkit-scrollbar-thumb {
  background: #fff;
  border-radius: 20px;
}
.verovio-container-svg {
  width: 100%;
  height: 100%;
}
.verovio-container-svg :deep(svg) {
  width: 100%;
  height: 100%;
  display: block;
}
.error-text {
  color: #c0392b;
  margin: 0 6px;
}
.verovio-list-item {
  padding: 12px;
  /* offscreen thumbnails skip layout/paint */
  content-visibility: auto;
  contain-intrinsic-size: auto 240px;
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
.text {
  color: #2c3e50;
}
.verovio-list-container .svg-container {
  justify-content: center;
  display: flex;
}
:deep(.verovio-list-item .svg-container svg) {
  margin: 12px;
}
.verovio-list-item .page-num {
  display: flex;
  justify-content: center;
  color: #2c3e50;
}
</style>
