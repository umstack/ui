<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useId, watch } from 'vue'
import { InputMaskController, maskedInputView } from '@umstack/core'
import type { InputMaskValue } from '@umstack/core'
import type { MaskedInputProps } from './masked-input-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/input'
import '@umstack/core/css/masked-input'

const props = withDefaults(defineProps<MaskedInputProps>(), { labelPlacement: 'outside' })
const emit = defineEmits<{
  'update:value': [value: string]
  valueChange: [value: string, details: InputMaskValue]
}>()

const id = useId()
const i18n = useI18n()
const inputRef = ref<HTMLInputElement | null>(null)
const hiddenRef = ref<HTMLInputElement | null>(null)
const version = ref(0)
const view = computed(() => maskedInputView(id, props, props.ariaDescribedby))
const initial = view.value
let controller: InputMaskController | undefined

onMounted(() => {
  controller = new InputMaskController(inputRef.value!, { ...props, i18n: props.i18n ?? i18n.value }, {
    hiddenInput: hiddenRef.value,
    onValueChange: details => {
      emit('update:value', details.value)
      emit('valueChange', details.value, details)
    },
    onSettle: () => { version.value++ },
  })
})
watch([() => ({ ...props, i18n: props.i18n ?? i18n.value }), version], ([options]) => controller?.update(options), { flush: 'post' })
onUnmounted(() => controller?.dispose())
</script>

<template>
  <div
    class="input-wrapper masked-input-wrapper"
    :data-variant="variant"
    :data-color="color"
    :data-size="size"
    :data-radius="radius"
    :data-label-placement="labelPlacement"
    :data-disabled="disabled ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="errorMessage ? 'true' : undefined"
  >
    <label v-if="label && labelPlacement !== 'inside'" :for="id" class="input-label">{{ label }}</label>
    <div class="input-field-wrapper">
      <label v-if="label && labelPlacement === 'inside'" :for="id" class="input-label">{{ label }}</label>
      <div class="input-inner-wrapper">
        <!-- `.attr` sets the first value only. As a property, Vue would write it again on every render. -->
        <input
          :id="id"
          ref="inputRef"
          type="text"
          class="input"
          dir="ltr"
          :inputmode="view.inputMode"
          :autocomplete="autoComplete ?? 'off'"
          autocapitalize="none"
          autocorrect="off"
          spellcheck="false"
          :value.attr="initial.masked"
          :placeholder="placeholder"
          :disabled="disabled"
          :readonly="readOnly"
          :required="required"
          :aria-label="ariaLabel"
          :aria-labelledby="ariaLabelledby"
          :aria-describedby="view.describedBy"
          :aria-invalid="errorMessage ? 'true' : undefined"
        />
        <input ref="hiddenRef" type="hidden" :name="name" :value.attr="initial.submitted" :disabled="disabled" />
      </div>
    </div>
    <div v-if="view.helper" :id="`${id}-helper`" class="input-helper">
      <span :class="errorMessage ? 'input-error' : 'input-description'">{{ view.helper }}</span>
    </div>
  </div>
</template>
