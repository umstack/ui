import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { act } from 'react'
import { directionContract, type DirectionKind } from '../../core/test-support/direction-contract.js'
import { Badge } from '../src/badge.js'
import { DateInput } from '../src/date-input.js'
import { InputOTP } from '../src/input-otp.js'
import { ScrollShadow } from '../src/scroll-shadow.js'
import { Stat } from '../src/stat.js'
import { Tab, TabList, Tabs } from '../src/tabs.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const views: Record<DirectionKind, () => React.JSX.Element> = {
  'date-input': () => <DateInput locale="he-IL" defaultValue="2026-09-15" />,
  'arabic-date-input': () => <DateInput locale="ar-EG" defaultValue="2026-09-15" />,
  'input-otp': () => <InputOTP length={4} />,
  'scroll-shadow': () => <ScrollShadow orientation="horizontal"><p>Wide</p></ScrollShadow>,
  'signed-text': () => <div><Badge content="99+" /><Stat label="Sales" value="12" trend="+12%" /></div>,
  tabs: () => (
    <Tabs defaultSelectedKey="one">
      <TabList><Tab id="one">One</Tab><Tab id="two">Two</Tab><Tab id="three">Three</Tab></TabList>
    </Tabs>
  ),
}

directionContract('React', (host, kind) => {
  const root = createRoot(host)
  flushSync(() => root.render(views[kind]()))
  return {
    flush: async () => {
      testGlobal.IS_REACT_ACT_ENVIRONMENT = true
      try { await act(async () => {}) } finally { delete testGlobal.IS_REACT_ACT_ENVIRONMENT }
    },
    destroy: () => flushSync(() => root.unmount()),
  }
}, { tabsKeyboard: true })
