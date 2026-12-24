import { flush } from 'solid-js'
import { render } from '@solidjs/web'
import type { JSX } from '@solidjs/web'
import { directionContract, type DirectionKind } from '../../core/test-support/direction-contract.js'
import { Badge } from '../src/badge.js'
import { DateInput } from '../src/date-input.js'
import { InputOTP } from '../src/input-otp.js'
import { ScrollShadow } from '../src/scroll-shadow.js'
import { Stat } from '../src/stat.js'
import { Tab, TabList, Tabs } from '../src/tabs.js'

const views: Record<DirectionKind, () => JSX.Element> = {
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

directionContract('Solid', (host, kind) => {
  const destroy = render(views[kind], host)
  return {
    flush: async () => { flush(); await Promise.resolve(); flush() },
    destroy,
  }
}, { tabsKeyboard: true })
