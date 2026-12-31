import type { ComponentProps } from 'svelte'
import { describe, expect, it } from 'vitest'
import Button from '../src/Button.svelte'
import Select from '../src/Select.svelte'
import Pagination from '../src/Pagination.svelte'
import Tab from '../src/Tab.svelte'
import Calendar from '../src/Calendar.svelte'
import Input from '../src/Input.svelte'
import Modal from '../src/Modal.svelte'
import Checkbox from '../src/Checkbox.svelte'

function checkProps<C extends typeof Button | typeof Select | typeof Pagination | typeof Tab | typeof Calendar | typeof Input | typeof Modal | typeof Checkbox>(
  _comp: C,
  props: ComponentProps<C>,
) {
  return props
}

export function verifySveltePropTypes() {
  const valid = [
    checkProps(Button, { variant: 'solid', color: 'primary', size: 'md', radius: 'md', disabled: false }),
    checkProps(Select, { label: 'City', options: [{ value: 'kyiv', label: 'Kyiv' }] }),
    checkProps(Pagination, { total: 10, defaultPage: 1, showControls: true }),
    checkProps(Tab, { tabId: 'a', selected: true }),
    checkProps(Calendar, { label: 'Date', min: '2026-01-01', max: '2026-12-31' }),
    checkProps(Input, { label: 'Name', variant: 'bordered' }),
    checkProps(Modal, { size: 'md', placement: 'center', backdrop: 'opaque' }),
    checkProps(Checkbox, { onValueChange: _checked => {} }),
  ]

  const invalid = [
    // @ts-expect-error invalid Button variant
    checkProps(Button, { variant: 'neon' }),
    // @ts-expect-error invalid Button color
    checkProps(Button, { color: 'purple' }),
    // @ts-expect-error invalid Button size
    checkProps(Button, { size: 'xxl' }),
    // @ts-expect-error invalid Modal backdrop
    checkProps(Modal, { backdrop: 'glass' }),
    // @ts-expect-error disabled must be boolean
    checkProps(Button, { disabled: 'yes' }),
    // @ts-expect-error total must be number
    checkProps(Pagination, { total: '10' }),
    // @ts-expect-error options must be SelectOption[]
    checkProps(Select, { options: 'kyiv' }),
    // @ts-expect-error Pagination requires total
    checkProps(Pagination, {}),
    // @ts-expect-error Tab requires tabId
    checkProps(Tab, {}),
    // @ts-expect-error misspelled color prop
    checkProps(Button, { colr: 'primary' }),
  ]

  return { valid, invalid }
}

describe('svelte prop type checks', () => {
  it('compiles valid props and rejects invalid props under svelte-check', () => {
    expect(typeof verifySveltePropTypes).toBe('function')
  })
})
