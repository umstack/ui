import { computed, createApp, h, ref } from 'vue'
import type { SelectOption } from '@umstack/core/types'
import { Alert } from '@umstack/vue/alert'
import { Button } from '@umstack/vue/button'
import { Card, CardBody, CardFooter, CardHeader } from '@umstack/vue/card'
import { Checkbox } from '@umstack/vue/checkbox'
import { Input } from '@umstack/vue/input'
import { Select } from '@umstack/vue/select'
import { umstackNuxtComponents, umstackNuxtComposables } from '@umstack/vue/nuxt'
import { getContentLocale } from './i18n'

export function mountVueNuxtDemo(container: HTMLElement): () => void {
  const uk = getContentLocale() === 'uk'
  const prefix = ref<'Um' | ''>('Um')
  const includeCss = ref(true)
  const includeComposables = ref(true)
  const studentName = ref('')
  const department = ref('cs')
  const errorMessage = ref('')
  const savedMessage = ref('')

  const departments: SelectOption[] = uk
    ? [
        { value: 'cs', label: 'Компʼютерні науки' },
        { value: 'math', label: 'Прикладна математика' },
        { value: 'design', label: 'Дизайн взаємодії' },
      ]
    : [
        { value: 'cs', label: 'Computer Science' },
        { value: 'math', label: 'Applied Mathematics' },
        { value: 'design', label: 'Interaction Design' },
      ]

  const sampleRegistrations = computed(() =>
    umstackNuxtComponents.slice(0, 6).map((entry) => `<${prefix.value}${entry.name}> -> @umstack/vue/${entry.subpath}`),
  )

  const configSnippet = computed(() =>
    [
      'export default defineNuxtConfig({',
      "  compatibilityDate: '2026-12-01',",
      "  modules: ['@umstack/vue/nuxt'],",
      '  umstack: {',
      `    prefix: '${prefix.value}',`,
      `    css: ${includeCss.value},`,
      `    composables: ${includeComposables.value},`,
      '  },',
      '})',
    ].join('\n'),
  )

  function onSubmit(event: Event) {
    event.preventDefault()
    if (!studentName.value.trim()) {
      errorMessage.value = uk ? 'Введіть імʼя студента.' : 'Enter a student name.'
      savedMessage.value = ''
      return
    }
    errorMessage.value = ''
    savedMessage.value = uk
      ? `Збережено: ${studentName.value.trim()} (${department.value}).`
      : `Saved ${studentName.value.trim()} (${department.value}).`
  }

  const app = createApp({
    render() {
      return h('div', { style: 'display: grid; gap: 1rem;' }, [
        h('div', { style: 'display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center;' }, [
          h(Button, {
            size: 'sm',
            variant: prefix.value === 'Um' ? 'solid' : 'bordered',
            color: prefix.value === 'Um' ? 'primary' : 'default',
            onClick: () => { prefix.value = 'Um' },
          }, () => 'prefix: "Um"'),
          h(Button, {
            size: 'sm',
            variant: prefix.value === '' ? 'solid' : 'bordered',
            color: prefix.value === '' ? 'primary' : 'default',
            onClick: () => { prefix.value = '' },
          }, () => 'prefix: ""'),
          h(Checkbox, {
            modelValue: includeCss.value,
            'onUpdate:modelValue': (v: boolean) => { includeCss.value = v },
          }, () => 'css: true'),
          h(Checkbox, {
            modelValue: includeComposables.value,
            'onUpdate:modelValue': (v: boolean) => { includeComposables.value = v },
          }, () => 'composables: true'),
        ]),
        h('p', { style: 'margin: 0; font-size: 0.875rem; opacity: 0.85;' },
          uk
            ? `Модуль автоматично реєструє ${umstackNuxtComponents.length} компонентів та ${umstackNuxtComposables.length} composable-функцій.`
            : `Auto-registers ${umstackNuxtComponents.length} Vue components and ${umstackNuxtComposables.length} composables.`,
        ),
        h('pre', { tabindex: '0', style: 'margin: 0; overflow: auto;' }, h('code', configSnippet.value)),
        h('pre', { tabindex: '0', style: 'margin: 0; overflow: auto;' }, h('code', sampleRegistrations.value.join('\n'))),
        h('form', { novalidate: true, onSubmit }, [
          h(Card, null, {
            default: () => [
              h(CardHeader, null, () => h('strong', uk ? 'Живий приклад @umstack/vue' : 'Live @umstack/vue Demo')),
              h(CardBody, null, () => h('div', { style: 'display: grid; gap: 0.875rem;' }, [
                h(Input, {
                  modelValue: studentName.value,
                  'onUpdate:modelValue': (v: string | undefined) => { studentName.value = v ?? '' },
                  name: 'nuxtStudent',
                  label: uk ? 'Імʼя студента' : 'Student name',
                  placeholder: uk ? 'Оксана Мельник' : 'Oksana Melnyk',
                  errorMessage: errorMessage.value || undefined,
                  required: true,
                }),
                h(Select, {
                  value: department.value,
                  'onUpdate:value': (v: string | undefined) => { department.value = v ?? '' },
                  name: 'nuxtDepartment',
                  label: uk ? 'Кафедра' : 'Department',
                  options: departments,
                }),
                savedMessage.value ? h(Alert, { color: 'success', title: savedMessage.value }) : null,
              ])),
              h(CardFooter, null, () => h(Button, { type: 'submit', color: 'primary' }, () => uk ? 'Зберегти профіль' : 'Save profile')),
            ],
          }),
        ]),
      ])
    },
  })

  app.mount(container)
  return () => app.unmount()
}
