<script setup lang="ts">
import { ref, computed, defineAsyncComponent } from 'vue'

const tabs = [
  {
    label: 'VerovioComponent.tsx',
    component: defineAsyncComponent(() => import('./components/VerovioComponent.tsx'))
  },
  {
    label: 'VerovioComponent.vue',
    component: defineAsyncComponent(() => import('./components/VerovioComponent.vue'))
  },
  {
    label: 'VerovioViewer.vue',
    component: defineAsyncComponent(() => import('./components/VerovioViewer.vue'))
  }
]
const activeTab = ref(0)
const currentComponent = computed(() => tabs[activeTab.value].component)
</script>

<template>
  <div class="app-container">
    <div class="tab-bar">
      <button
        v-for="(tab, index) in tabs"
        :key="tab.label"
        class="tab"
        :class="{ active: activeTab === index }"
        @click="activeTab = index"
      >
        {{ tab.label }}
      </button>
    </div>
    <div class="tab-content">
      <component :is="currentComponent" />
    </div>
  </div>
</template>

<style scoped>
.app-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
}
.tab-bar {
  display: flex;
  flex-shrink: 0;
  gap: 6px;
  padding: 6px 10px 0;
}
.tab {
  outline: none;
  border: solid 1px #2c3e50;
  border-radius: 4px;
  padding: 6px 16px;
  background-color: #fff;
  color: #2c3e50;
  cursor: pointer;
}
.tab:hover {
  background-color: #2c3e50;
  color: #fff;
}
.tab.active {
  background-color: #2c3e50;
  color: #fff;
}
.tab-content {
  flex: 1;
  min-height: 0;
  width: 100%;
}
</style>
