import { createApp, createSSRApp, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'
import { defaultWizardSteps, formWizardContract } from '../../core/test-support/form-wizard-contract.js'
import { FormWizard } from '../src/form-wizard.js'

formWizardContract('Vue', (host, initial) => {
  const current = ref({ steps: defaultWizardSteps, ...initial })
  const app = createApp({
    render: () => h(FormWizard, current.value, {
      default: () => [
        h('div', { 'data-wizard-step': 'account' }, [h('label', ['Full name ', h('input', { name: 'fullName', required: true })])]),
        h('div', { 'data-wizard-step': 'details' }, [h('label', ['City ', h('input', { name: 'city', required: true })])]),
      ],
    }),
  })
  app.mount(host)
  return {
    async update(next) {
      current.value = { steps: defaultWizardSteps, ...next }
      await nextTick()
    },
    flush: async () => {
      await nextTick()
      await nextTick()
    },
    destroy: () => app.unmount(),
  }
})

it('renders FormWizard on the server', async () => {
  const html = await renderToString(createSSRApp({
    render: () => h(FormWizard, { steps: defaultWizardSteps, label: 'Signup' }, {
      default: () => [h('div', { 'data-wizard-step': 'account' })],
    }),
  }))
  expect(html).toContain('aria-current="step"')
})
