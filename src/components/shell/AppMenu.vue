<script setup lang="ts">
import { MenubarContent, MenubarMenu, MenubarPortal, MenubarTrigger } from 'reka-ui'
import { useTemplateRef } from 'vue'

import { useLocale, useMessages } from '@open-pencil/vue/i18n'
import { vTestId } from '@open-pencil/vue/testing'

import { useEditorStore } from '@/app/editor/active-store'
import { openSettingsDialog } from '@/app/settings/dialog'
import { useAppMenu } from '@/app/shell/menu/app-menu'
import { appMenuShortcutLabel } from '@/app/shell/menu/shortcut'
import { animationsEnabled } from '@/app/shell/motion'
import { resolvedAppTheme } from '@/app/shell/theme'
import BrandMark from '@/components/brand/BrandMark.vue'
import { CloudDocumentStatusHost, CloudReportButton } from '@/components/cloud/integration'
import CollabPanel from '@/components/collab-panel/CollabPanel.vue'
import AppMenuItems from '@/components/shell/AppMenuItems.vue'
import { useChosenMenuAction } from '@/components/shell/useChosenMenuAction'
import IconButton from '@/components/ui/button/IconButton.vue'
import { useScrollOverflow } from '@/components/ui/list/useScrollOverflow'
import AppMenubarRoot from '@/components/ui/menu/AppMenubarRoot.vue'
import { useMenuUI } from '@/components/ui/menu/menu'
import MenuScrollArea from '@/components/ui/menu/MenuScrollArea.vue'
import { IS_TAURI } from '@/constants'

const { showEditorControls } = defineProps<{ showEditorControls: boolean }>()
const store = useEditorStore()

const { locale } = useLocale()
const t = useMessages('menu')
const settings = useMessages('settings')

const { topMenus } = useAppMenu()
const mainMenuCls = useMenuUI({ content: 'min-w-52' })

// A narrow window clips the menubar; fade the clipped side and offer a chevron so it reads as scrollable.
const menubar = useTemplateRef<HTMLElement>('menubar')
const { overflowStart, overflowEnd, scrollTowardHidden } = useScrollOverflow(menubar, {
  smooth: animationsEnabled
})

const { choose: chooseMenuAction, run: runChosenAction } = useChosenMenuAction()
</script>

<template>
  <header
    data-test-id="editor-workspace-menubar"
    class="flex min-w-0 shrink-0 items-center gap-2 border-b border-border bg-panel px-2 py-1"
  >
    <div class="flex shrink-0 items-center gap-1.5">
      <BrandMark
        data-test-id="app-logo"
        variant="app-icon"
        :appearance="resolvedAppTheme"
        class="size-6"
      />
      <span class="text-xs font-semibold whitespace-nowrap text-surface">
        {{ locale === 'zh-CN' ? '白盒工作台' : 'OpenPencil' }}
      </span>
    </div>
    <div v-if="showEditorControls && !IS_TAURI" class="flex min-w-0 items-center">
      <div
        ref="menubar"
        class="scrollbar-none min-w-0 flex-1 overflow-x-auto ltr:data-overflow-end:mask-r-from-[calc(100%-2rem)] ltr:data-overflow-start:mask-l-from-[calc(100%-2rem)] rtl:data-overflow-end:mask-l-from-[calc(100%-2rem)] rtl:data-overflow-start:mask-r-from-[calc(100%-2rem)]"
        :data-overflow-start="overflowStart || undefined"
        :data-overflow-end="overflowEnd || undefined"
      >
        <AppMenubarRoot class="flex w-max items-center gap-0.5">
          <MenubarMenu v-for="menu in topMenus" :key="menu.label">
            <MenubarTrigger
              v-test-id="`menubar-${menu.label.toLowerCase()}`"
              class="flex cursor-pointer items-center rounded px-2 py-1 text-2xs text-surface/80 transition-colors select-none hover:bg-hover hover:text-surface data-[state=open]:bg-hover data-[state=open]:text-surface"
            >
              {{ menu.label }}
            </MenubarTrigger>

            <MenubarPortal>
              <MenubarContent
                :side-offset="4"
                align="start"
                :class="mainMenuCls.content"
                @close-auto-focus="runChosenAction"
              >
                <MenuScrollArea>
                  <AppMenuItems :items="menu.items" @choose="chooseMenuAction" />
                </MenuScrollArea>
              </MenubarContent>
            </MenubarPortal>
          </MenubarMenu>
        </AppMenubarRoot>
      </div>
      <!-- Sits beside the hidden menus; it keeps its width when it switches sides, so the bar's overflow never flips back.
           Pointer affordance only: arrow keys already move through the menus and scroll them into view. -->
      <button
        v-if="overflowStart || overflowEnd"
        type="button"
        tabindex="-1"
        aria-hidden="true"
        data-test-id="app-menubar-scroll"
        class="flex h-6 w-5 shrink-0 cursor-pointer items-center justify-center rounded text-muted hover:bg-hover hover:text-surface data-start:order-first"
        :data-start="!overflowEnd || undefined"
        @click="scrollTowardHidden"
      >
        <icon-lucide-chevron-right data-direction="reading" v-if="overflowEnd" class="size-3.5" />
        <icon-lucide-chevron-left data-direction="reading" v-else class="size-3.5" />
      </button>
    </div>
    <div v-if="showEditorControls" class="flex shrink-0 items-center border-s border-border ps-2">
      <slot />
    </div>
    <div class="ms-auto flex shrink-0 items-center gap-0.5">
      <CloudDocumentStatusHost v-if="showEditorControls" />
      <CloudReportButton v-if="showEditorControls" />
      <CollabPanel class="me-1" />
      <IconButton
        :label="settings.title"
        data-test-id="app-settings-trigger"
        @click="openSettingsDialog()"
      >
        <icon-lucide-settings class="size-3.5" />
      </IconButton>
      <IconButton
        v-if="showEditorControls"
        :label="`${t.toggleUI} (${appMenuShortcutLabel('toggle-ui')})`"
        data-test-id="app-toggle-ui"
        @click="store.state.showUI = !store.state.showUI"
      >
        <icon-lucide-sidebar class="size-3.5" />
      </IconButton>
    </div>
  </header>
</template>
