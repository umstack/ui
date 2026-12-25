import { createSSRApp, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Select from '../src/Select.vue'

const options = [
  { value: 'cs', label: 'Computer Science' },
  { value: 'math', label: 'Mathematics' },
]

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

const createApp = (props: Record<string, unknown>) => createSSRApp({ render: () => h(Select, { name: 'faculty', options, ...props }) })

describe('Select server rendering', () => {
  it.each([
    ['a bound value', { value: 'math' }, 'math'],
    ['a default value', { defaultValue: 'math' }, 'math'],
    ['a value outside the options', { value: 'law' }, 'law'],
    ['no value', {}, ''],
  ])('selects the right option before JavaScript runs with %s', async (_name, props, expected) => {
    const form = document.createElement('form')
    form.innerHTML = await renderToString(createApp(props))
    expect(form.querySelector('select')!.value).toBe(expected)
    expect(new FormData(form).get('faculty')).toBe(expected)
  })

  it('hydrates without a mismatch and keeps the selection', async () => {
    const warnings = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    const host = document.createElement('div')
    document.body.append(host)
    host.innerHTML = await renderToString(createApp({ value: 'math' }))

    const app = createApp({ value: 'math' })
    app.mount(host)
    await nextTick()

    expect(host.querySelector('select')!.value).toBe('math')
    expect(warnings).not.toHaveBeenCalled()
    expect(errors).not.toHaveBeenCalled()
    app.unmount()
  })
})
