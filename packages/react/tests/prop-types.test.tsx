import { describe, expect, it } from 'vitest'
import { Button } from '../src/button.js'
import { Select } from '../src/select.js'
import { Pagination } from '../src/pagination.js'
import { Tabs, TabList, Tab, TabPanel } from '../src/tabs.js'
import { Calendar } from '../src/calendar.js'
import { Input } from '../src/input.js'
import { Modal } from '../src/modal.js'
import { Checkbox } from '../src/checkbox.js'

// Compile-time checks: TypeScript fails if any @ts-expect-error stops erroring
// or if any valid usage fails to typecheck.
export function verifyReactPropTypes() {
  const valid = (
    <>
      <Button variant="solid" color="primary" size="md" radius="md" disabled={false}>Save</Button>
      <Select label="City" options={[{ value: 'kyiv', label: 'Kyiv' }]} onSelectionChange={(_v, _l) => {}} />
      <Pagination total={10} defaultPage={1} showControls />
      <Tabs defaultSelectedKey="a"><TabList><Tab id="a">A</Tab></TabList><TabPanel id="a">Body</TabPanel></Tabs>
      <Calendar label="Date" min="2026-01-01" max="2026-12-31" />
      <Input label="Name" variant="bordered" onValueChange={_v => {}} />
      <Modal size="md" placement="center" backdrop="opaque" />
      <Checkbox onValueChange={_c => {}}>Agree</Checkbox>
    </>
  )

  const invalid = [
    // Invalid union values
    // @ts-expect-error invalid Button variant
    <Button variant="neon">Bad</Button>,
    // @ts-expect-error invalid Button color
    <Button color="purple">Bad</Button>,
    // @ts-expect-error invalid Button size
    <Button size="xxl">Bad</Button>,
    // @ts-expect-error invalid Modal backdrop
    <Modal backdrop="glass" />,

    // Wrong primitive types
    // @ts-expect-error disabled must be boolean
    <Button disabled="yes">Bad</Button>,
    // @ts-expect-error total must be number
    <Pagination total="10" />,
    // @ts-expect-error options must be SelectOption[]
    <Select options="kyiv" />,
    // @ts-expect-error onValueChange must be a callback
    <Input onValueChange={42} />,
    // @ts-expect-error onValueChange must receive boolean
    <Checkbox onValueChange={(n: number) => n} />,

    // Missing required props
    // @ts-expect-error Pagination requires total
    <Pagination />,
    // @ts-expect-error Tab requires id
    <Tab>Missing id</Tab>,

    // Misspelled / unknown props
    // @ts-expect-error misspelled color prop
    <Button colr="primary">Bad</Button>,
    // @ts-expect-error unknown prop on Calendar
    <Calendar invalidProp={true} />,
  ]

  return { valid, invalid }
}

describe('react prop type checks', () => {
  it('compiles valid props and rejects invalid props under tsc', () => {
    expect(typeof verifyReactPropTypes).toBe('function')
  })
})
