import { describe, expect, it } from 'vitest'
import { h, type Component } from 'vue'
import Button from '../src/Button.vue'
import Select from '../src/Select.vue'
import Pagination from '../src/Pagination.vue'
import Tab from '../src/Tab.vue'
import Calendar from '../src/Calendar.vue'
import Input from '../src/Input.vue'
import Modal from '../src/Modal.vue'
import Checkbox from '../src/Checkbox.vue'

type PropsOf<C> = C extends new (...args: never[]) => { $props: infer P } ? P : never
function checkProps<C extends Component>(_comp: C, props: PropsOf<C>) {
  return props
}

export function verifyVuePropTypes() {
  const valid = [
    checkProps(Button, { variant: 'solid', color: 'primary', size: 'md', radius: 'md', disabled: false }),
    checkProps(Select, { label: 'City', options: [{ value: 'kyiv', label: 'Kyiv' }] }),
    checkProps(Pagination, { total: 10, defaultPage: 1, showControls: true }),
    checkProps(Tab, { tabId: 'a', selected: true }),
    checkProps(Calendar, { label: 'Date', min: '2026-01-01', max: '2026-12-31' }),
    checkProps(Input, { label: 'Name', variant: 'bordered' }),
    checkProps(Modal, { size: 'md', placement: 'center', backdrop: 'opaque' }),
    checkProps(Checkbox, { modelValue: false }),
    h(Button, { variant: 'bordered', color: 'success' }),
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

describe('vue prop type checks', () => {
  it('compiles valid props and rejects invalid props under vue-tsc', () => {
    expect(typeof verifyVuePropTypes).toBe('function')
  })
})
