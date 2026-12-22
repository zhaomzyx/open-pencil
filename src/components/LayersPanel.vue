<script setup lang="ts">
import { computed } from 'vue'

import { resolveEditorProfile } from '@open-pencil/core'
import { vTestId } from '@open-pencil/vue/testing'

import { useEditorStore } from '@/app/editor/active-store'
import type { LayersPanelView } from '@/app/shell/layout-storage'

import AssetsPanel from './assets-panel/AssetsPanel.vue'
import LayerTree from './LayerTree/LayerTree.vue'
import PagesPanel from './PagesPanel.vue'
import SlidesPanel from './slides/SlidesPanel.vue'

const store = useEditorStore()
const filmstrip = computed(() => resolveEditorProfile(store.state).filmstrip)
const { view, active } = defineProps<{ view: LayersPanelView; active: boolean }>()
</script>

<template>
  <aside
    v-test-id="active ? 'layers-panel' : undefined"
    class="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-panel"
    style="contain: paint layout style"
  >
    <SlidesPanel v-if="view === 'pages' && filmstrip" />
    <PagesPanel v-else-if="view === 'pages'" embedded />
    <LayerTree v-else-if="view === 'layers'" data-test-id="layers-tree" />
    <AssetsPanel v-else />
  </aside>
</template>
