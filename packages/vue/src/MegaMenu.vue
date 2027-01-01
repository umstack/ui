<script setup lang="ts">
import '@umstack/core/css/mega-menu'
import { computed, onMounted, onUnmounted, ref, useId } from 'vue'
import {
  acceptsSelection,
  MegaMenuController,
  megaMenuHasPanel,
  resolveMegaMenuHref,
  type MegaMenuItem,
} from '@umstack/core'
import { useI18n } from './i18n.js'

export interface MegaMenuProps {
  items: readonly MegaMenuItem[]
  label?: string
  openValue?: string | null
  defaultOpenValue?: string | null
}

const props = withDefaults(defineProps<MegaMenuProps>(), {
  openValue: undefined,
  defaultOpenValue: null,
})

const emit = defineEmits<{
  'update:openValue': [value: string | null]
  openValueChange: [value: string | null]
  navigate: [href: string, event: Event]
}>()

const baseId = useId()
const i18n = useI18n()
const internalOpen = ref<string | null>(props.defaultOpenValue ?? null)
const resolvedOpen = computed(() => (props.openValue !== undefined ? props.openValue : internalOpen.value))
const navRef = ref<HTMLElement | null>(null)
let controller: MegaMenuController | undefined

function setOpen(next: string | null) {
  if (resolvedOpen.value === next) return
  if (props.openValue === undefined) internalOpen.value = next
  emit('update:openValue', next)
  emit('openValueChange', next)
}

onMounted(() => {
  if (!navRef.value) return
  controller = new MegaMenuController({
    root: navRef.value,
    getOpenValue: () => resolvedOpen.value,
    setOpenValue: setOpen,
  })
  controller.connect()
})
onUnmounted(() => {
  controller?.disconnect()
  controller = undefined
})

function onLinkClick(href: string | undefined, disabled: boolean | undefined, event: MouseEvent) {
  if (!acceptsSelection(event, disabled)) return
  setOpen(null)
  if (href) emit('navigate', href, event)
}
</script>

<template>
  <nav ref="navRef" class="mega-menu" :aria-label="label ?? i18n.t('navigation.main', 'Main navigation')">
    <ul class="mega-menu-bar">
      <li v-for="item in items" :key="item.value" class="mega-menu-item">
        <a
          v-if="!megaMenuHasPanel(item)"
          class="mega-menu-top-link"
          :href="resolveMegaMenuHref(item.href, item.disabled)"
          :data-value="item.value"
          :data-active="item.active ? 'true' : undefined"
          :data-disabled="item.disabled ? 'true' : undefined"
          :aria-current="item.active ? 'page' : undefined"
          :aria-disabled="item.disabled ? 'true' : undefined"
          :tabindex="item.disabled ? -1 : undefined"
          @click="onLinkClick(resolveMegaMenuHref(item.href, item.disabled), item.disabled, $event)"
        >{{ item.label }}</a>
        <template v-else>
          <button
            type="button"
            class="mega-menu-trigger"
            :data-value="item.value"
            :data-active="item.active ? 'true' : undefined"
            :data-disabled="item.disabled ? 'true' : undefined"
            :aria-expanded="resolvedOpen === item.value"
            :aria-controls="`${baseId}-${item.value}`"
            :disabled="Boolean(item.disabled)"
            @click="!item.disabled && setOpen(resolvedOpen === item.value ? null : item.value)"
          >
            {{ item.label }}
            <svg class="mega-menu-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
          <div :id="`${baseId}-${item.value}`" class="mega-menu-panel" :data-value="item.value" :hidden="resolvedOpen !== item.value">
            <div class="mega-menu-grid">
              <section v-for="(col, ci) in item.columns ?? []" :key="col.heading ?? ci" class="mega-menu-column">
                <p v-if="col.heading" class="mega-menu-column-heading">{{ col.heading }}</p>
                <ul class="mega-menu-links">
                  <li v-for="(link, li) in col.links" :key="`${link.label}-${li}`">
                    <a
                      class="mega-menu-link"
                      :href="resolveMegaMenuHref(link.href, link.disabled)"
                      :data-disabled="link.disabled ? 'true' : undefined"
                      :aria-disabled="link.disabled ? 'true' : undefined"
                      :tabindex="link.disabled ? -1 : undefined"
                      @click="onLinkClick(resolveMegaMenuHref(link.href, link.disabled), link.disabled, $event)"
                    >
                      <span class="mega-menu-link-title">
                        {{ link.label }}
                        <span v-if="link.badge" class="mega-menu-link-badge">{{ link.badge }}</span>
                      </span>
                      <span v-if="link.description" class="mega-menu-link-desc">{{ link.description }}</span>
                    </a>
                  </li>
                </ul>
              </section>
              <a
                v-if="item.featured"
                class="mega-menu-featured"
                :href="resolveMegaMenuHref(item.featured.href)"
                @click="onLinkClick(resolveMegaMenuHref(item.featured.href), false, $event)"
              >
                <span class="mega-menu-featured-title">{{ item.featured.title }}</span>
                <span v-if="item.featured.description" class="mega-menu-featured-desc">{{ item.featured.description }}</span>
                <span v-if="item.featured.cta" class="mega-menu-featured-cta">{{ item.featured.cta }}</span>
              </a>
            </div>
            <div v-if="item.footerLinks && item.footerLinks.length > 0" class="mega-menu-footer">
              <a
                v-for="(fl, i) in item.footerLinks"
                :key="`${fl.label}-${i}`"
                class="mega-menu-footer-link"
                :href="resolveMegaMenuHref(fl.href, fl.disabled)"
                :data-disabled="fl.disabled ? 'true' : undefined"
                :aria-disabled="fl.disabled ? 'true' : undefined"
                @click="onLinkClick(resolveMegaMenuHref(fl.href, fl.disabled), fl.disabled, $event)"
              >{{ fl.label }}</a>
            </div>
          </div>
        </template>
      </li>
    </ul>
  </nav>
</template>
