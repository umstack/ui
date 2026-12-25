import { defineComponent, h, ref, type PropType } from 'vue'
import { AddressField } from '@umstack/vue/address-field'
import { CascadingSelect } from '@umstack/vue/cascading-select'
import { ChoiceCards } from '@umstack/vue/choice-cards'
import { ConsentField } from '@umstack/vue/consent-field'
import { PasswordField } from '@umstack/vue/password-field'
import { Rating } from '@umstack/vue/rating'
import { RepeatableRows } from '@umstack/vue/repeatable-rows'
import { SlugField } from '@umstack/vue/slug-field'
import { SurveyGrid } from '@umstack/vue/survey-grid'
import { TagInput } from '@umstack/vue/tag-input'
import { UkrainianNameField } from '@umstack/vue/ukrainian-name-field'
import { UnitField } from '@umstack/vue/unit-field'
import { createAcademicLevels, formBasicsTexts } from './form-basics-examples'
import type { FormBasicsSlug } from './remix-form-basics'

export const VueFormBasicsDemo = defineComponent({
  name: 'VueFormBasicsDemo',
  props: {
    kind: { type: String as PropType<FormBasicsSlug>, required: true },
  },
  setup(props) {
    const t = formBasicsTexts()
    const levels = createAcademicLevels(t.uk)
    const status = ref(t.notSubmitted)
    const slugTitle = ref(t.slugDefaultTitle)

    return () => {
      const renderField = () => {
        switch (props.kind) {
          case 'tag-input':
            return h(TagInput, { name: 'emails', type: 'email', label: `Vue: ${t.tagLabel}`, description: t.tagDesc, placeholder: t.tagPlaceholder, defaultValue: ['anna@edu.ua'], required: true })
          case 'repeatable-rows':
            return h(RepeatableRows, { name: 'team', label: `Vue: ${t.rowsLabel}`, description: t.rowsDesc, fields: t.rowsFields, minRows: 1, maxRows: 4, defaultValue: [{ name: 'Олена Коваль', role: 'lead' }], required: true })
          case 'cascading-select':
            return h(CascadingSelect, { label: `Vue: ${t.cascadeLabel}`, description: t.cascadeDesc, levels, required: true })
          case 'password-field':
            return h(PasswordField, { name: 'password', label: `Vue: ${t.passwordLabel}`, description: t.passwordDesc, purpose: 'new-password', rules: t.passwordRules, required: true })
          case 'choice-cards':
            return h(ChoiceCards, { name: 'format', label: `Vue: ${t.choiceLabel}`, options: t.choiceOptions, defaultValue: ['online'], required: true })
          case 'survey-grid':
            return h(SurveyGrid, { name: 'survey', label: `Vue: ${t.surveyLabel}`, questions: t.surveyQuestions, scale: t.surveyScale, required: true })
          case 'rating':
            return h(Rating, { name: 'score', label: `Vue: ${t.ratingLabel}`, max: 5, allowClear: true, defaultValue: 4, required: true })
          case 'unit-field':
            return h(UnitField, { name: 'qty', unitName: 'unit', label: `Vue: ${t.unitLabel}`, units: t.units, defaultValue: '12.5', defaultUnit: 'kg', required: true })
          case 'ukrainian-name-field':
            return h(UkrainianNameField, { name: 'student', label: `Vue: ${t.ukNameLabel}`, description: t.ukNameDesc, labels: t.ukNameLabels, required: true })
          case 'address-field':
            return h(AddressField, { name: 'address', label: `Vue: ${t.addressLabel}`, labels: t.addressLabels, required: true })
          case 'consent-field':
            return h(ConsentField, { name: 'consent', text: t.consentText, version: t.consentVersion })
          case 'slug-field':
            return h('div', { style: 'display:grid;gap:0.5rem' }, [
              h('label', { style: 'display:grid;gap:0.25rem;font-size:0.875rem' }, [
                h('span', t.slugTitleLabel),
                h('input', {
                  type: 'text',
                  value: slugTitle.value,
                  onInput: (e: Event) => { slugTitle.value = (e.target as HTMLInputElement).value },
                  style: 'padding:0.5rem;border-radius:0.5rem;border:1px solid var(--um-default-300)',
                }),
              ]),
              h(SlugField, { name: 'slug', label: `Vue: ${t.slugLabel}`, prefix: 'https://courses.edu.ua/', source: slugTitle.value, required: true }),
            ])
        }
      }

      return h('form', {
        style: 'display:grid;gap:0.75rem;inline-size:100%;max-inline-size:34rem',
        onSubmit: (event: SubmitEvent) => {
          event.preventDefault()
          const summary = [...new FormData(event.currentTarget as HTMLFormElement).entries()]
            .map(([k, v]) => `${k}=${String(v)}`)
            .join(', ')
          status.value = `${t.submitted}: ${summary || '—'}`
        },
        onReset: () => {
          slugTitle.value = t.slugDefaultTitle
          status.value = t.notSubmitted
        },
      }, [
        renderField(),
        h('div', { style: 'display:flex;gap:0.5rem' }, [
          h('button', { type: 'submit' }, t.submit),
          h('button', { type: 'reset' }, t.reset),
        ]),
        h('p', { role: 'status', style: 'margin:0' }, status.value),
      ])
    }
  },
})
