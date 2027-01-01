<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { ChoiceCardsState, connectChoiceCards, syncChoiceCards } from '@umstack/core'
import type { ChoiceCardsProps } from './choice-cards-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/choice-cards'

const props = defineProps<ChoiceCardsProps>()
const emit = defineEmits<{
  'update:value': [value: string[]]
  valueChange: [value: string[]]
}>()

const id = `${useId()}-choice-cards`
const rootRef = ref<HTMLFieldSetElement | null>(null)
const version = ref(0)
const i18n = useI18n()
const state = new ChoiceCardsState(id, { ...props, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncChoiceCards(rootRef.value, view.value) }

onMounted(() => {
  applyView()
  disconnect = connectChoiceCards(rootRef.value!, state, {
    onValueChange: value => {
      emit('update:value', value)
      emit('valueChange', value)
    },
    render: () => { version.value++ },
  })
})
onUpdated(applyView)
onUnmounted(() => disconnect())
</script>

<template>
  <fieldset
    ref="rootRef"
    class="choice-cards"
    :aria-label="view.groupLabel"
    :aria-labelledby="view.groupLabelledby"
    :aria-describedby="view.describedBy"
    :data-disabled="disabled ? 'true' : undefined"
    :data-readonly="readOnly ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <legend v-if="label" :id="`${id}-label`" class="choice-cards-label">{{ label }}</legend>
    <p v-if="description" :id="`${id}-description`" class="choice-cards-description">{{ description }}</p>
    <div class="choice-cards-grid">
      <label
        v-for="item in view.items"
        :key="item.value"
        :for="item.id"
        class="choice-card"
        :data-checked="item.checked ? 'true' : undefined"
        :data-disabled="item.disabled ? 'true' : undefined"
      >
        <img v-if="item.imageSrc" class="choice-card-media" :src="item.imageSrc" :alt="item.imageAlt" />
        <div class="choice-card-body">
          <div class="choice-card-top">
            <div class="choice-card-heading">
              <span class="choice-card-title">{{ item.title }}</span>
              <span v-if="item.badge" class="choice-card-badge">{{ item.badge }}</span>
            </div>
            <input
              :id="item.id"
              :type="item.inputType"
              :name="item.inputName"
              :value="item.value"
              class="choice-card-input"
              :checked="item.checked"
              :disabled="item.disabled"
              :required="view.required && !item.disabled"
            />
          </div>
          <span v-if="item.description" class="choice-card-description">{{ item.description }}</span>
        </div>
      </label>
    </div>
    <p :id="`${id}-error`" class="choice-cards-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    <p class="choice-cards-status" role="status">{{ view.status }}</p>
  </fieldset>
</template>
