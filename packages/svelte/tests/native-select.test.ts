import { flushSync, mount, tick, unmount } from 'svelte'
import { expect, it } from 'vitest'
import Harness from './NativeSelectHarness.svelte'
import { resetForm } from '../../core/test-support/reset-form.js'

it('mounts native controls and keeps bind:value synchronized with selection and reset', async () => {
  const container = document.createElement('div'); document.body.append(container)
  const app = mount(Harness, { target: container })
  const flush = async () => { flushSync(); await tick(); flushSync() }
  await flush()
  try {
    const select = container.querySelector('select')!, form = container.querySelector('form')!
    expect(container.querySelector('label')!.htmlFor).toBe(select.id)
    expect(select.value).toBe('a'); expect(container.querySelectorAll('progress')).toHaveLength(2)
    select.value = 'b'; select.dispatchEvent(new Event('change', { bubbles: true })); await flush()
    expect(app.getValue()).toBe('b'); expect(new FormData(form).get('choice')).toBe('b')
    await resetForm(form); await flush(); expect(select.value).toBe('a'); expect(app.getValue()).toBe('a')
    const wrapper = container.querySelector<HTMLElement>('.select-wrapper')!
    expect(wrapper.dataset.styledPicker).toBeUndefined()
    app.stylePicker(); await flush(); expect(wrapper.dataset.styledPicker).toBe('true')
  } finally { await unmount(app); container.remove() }
})
