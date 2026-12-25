import { describe, expect, it } from 'vitest'
import { Button } from '../button.js'
import { Select } from '../select.js'
import { Pagination } from '../pagination.js'
import { Tabs, TabList, Tab, TabPanel } from '../tabs.js'
import { Calendar } from '../calendar.js'
import { Input } from '../input.js'
import { Modal } from '../modal.js'
import { Checkbox } from '../checkbox.js'

export function verifyRemixPropTypes() {
  const valid = (
    <div>
      <Button setup={{ variant: 'solid', color: 'primary', size: 'md', radius: 'md' }} disabled={false}>Save</Button>
      <Select label="City" options={[{ value: 'kyiv', label: 'Kyiv' }]} onSelectionChange={(_v, _l) => {}} />
      <Pagination total={10} defaultPage={1} showControls />
      <Tabs defaultSelectedKey="a"><TabList><Tab id="a">A</Tab></TabList><TabPanel id="a">Body</TabPanel></Tabs>
      <Calendar label="Date" min="2026-01-01" max="2026-12-31" />
      <Input setup={{ variant: 'bordered' }} label="Name" onValueChange={_v => {}} />
      <Modal size="md" placement="center" backdrop="opaque" />
      <Checkbox onValueChange={_c => {}}>Agree</Checkbox>
    </div>
  )

  const invalid = [
    // @ts-expect-error invalid Button setup variant
    <Button setup={{ variant: 'neon' }}>Bad</Button>,
    // @ts-expect-error invalid Button setup color
    <Button setup={{ color: 'purple' }}>Bad</Button>,
    // @ts-expect-error invalid Button setup size
    <Button setup={{ size: 'xxl' }}>Bad</Button>,
    // @ts-expect-error invalid Modal backdrop
    <Modal backdrop="glass" />,
    // @ts-expect-error disabled must be boolean
    <Button disabled="yes">Bad</Button>,
    // @ts-expect-error total must be number
    <Pagination total="10" />,
    // @ts-expect-error options must be SelectOption[]
    <Select options="kyiv" />,
    // @ts-expect-error onValueChange must be a callback
    <Input onValueChange={42} />,
    // @ts-expect-error Pagination requires total
    <Pagination />,
    // @ts-expect-error Tab requires id
    <Tab>Missing id</Tab>,
    // @ts-expect-error misspelled setup color prop
    <Button setup={{ colr: 'primary' }}>Bad</Button>,
  ]

  return { valid, invalid }
}

describe('remix prop type checks', () => {
  it('compiles valid props and rejects invalid props under tsc', () => {
    expect(typeof verifyRemixPropTypes).toBe('function')
  })
})
