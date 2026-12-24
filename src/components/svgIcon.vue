<script lang="ts" setup>
import { ref, onMounted, watch } from 'vue'

const props = defineProps({
  name: {
    type: String,
    required: true
  },
  width: {
    type: String,
    default: '30px'
  },
  height: {
    type: String,
    default: '30px'
  },
  alt: {
    type: String,
    default: ''
  }
})

const svgContent = ref('')

const initData = async () => {
  try {
    const svg = await import(`@/assets/svg/${props.name}.svg?raw`)
    const domParser = new DOMParser()
    const serializer = new XMLSerializer()
    // source svg has its own viewBox; render in a div to avoid svg-in-svg
    const svgDom = domParser.parseFromString(svg.default, 'image/svg+xml')
    svgDom.documentElement.setAttribute('width', props.width)
    svgDom.documentElement.setAttribute('height', props.height)
    svgContent.value = serializer.serializeToString(svgDom.documentElement)
  } catch (e) {
    console.warn(`SVG ${props.name} not found`)
  }
}

watch(() => props.name, () => {
  initData()
})

onMounted(() => {
  initData()
})
</script>

<template>
  <div class="icon-container">
    <div
      class="svg-icon"
      v-if="svgContent"
      v-html="svgContent"
      :aria-label="alt"
      role="img"
    ></div>
  </div>
</template>

<style scoped>
.svg-icon {
  display: block;
}
.icon-container {
  display: block;
}
</style>
