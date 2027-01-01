import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { expect, it, vi } from 'vitest'
import { Select } from '../src/select.js'
import { Progress } from '../src/progress.js'
import { ProgressCircle } from '../src/progress-circle.js'
import { resetForm } from '../../core/test-support/reset-form.js'

it('uses native controls and synchronizes selection before callbacks and on reset', async () => {
  const container = document.createElement('div'); document.body.append(container)
  const change = vi.fn(() => new FormData(container.querySelector('form')!).get('choice'))
  const dispose = render(() => <form><Select name="choice" label="Choice" defaultValue="a" options={[
    { value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' },
  ]} onSelectionChange={change} /><Progress value={50} /><ProgressCircle value={75} /></form>, container)
  try {
    const select = container.querySelector('select')!, form = container.querySelector('form')!
    expect(container.querySelector('label')!.htmlFor).toBe(select.id)
    expect(select.value).toBe('a'); expect(container.querySelectorAll('progress')).toHaveLength(2)
    select.value = 'b'; select.dispatchEvent(new Event('change', { bubbles: true }))
    expect(change).toHaveBeenCalledExactlyOnceWith('b', 'Beta')
    expect(change.mock.results[0]?.value).toBe('b')
    await resetForm(form); expect(select.value).toBe('a')
  } finally { dispose(); container.remove() }
})

it('marks the styled list of options only on request', () => {
  const container = document.createElement('div'); document.body.append(container)
  const [styled, setStyled] = createSignal(false)
  const dispose = render(() => <Select label="Choice" styledPicker={styled()} />, container)
  try {
    const wrapper = container.querySelector<HTMLElement>('.select-wrapper')!
    expect(wrapper.dataset.styledPicker).toBeUndefined()
    setStyled(true); flush()
    expect(wrapper.dataset.styledPicker).toBe('true')
  } finally { dispose(); container.remove() }
})
