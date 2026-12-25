import { createRoot } from '@remix-run/component'
import type { RemixNode } from '@remix-run/component'
import { directionContract, type DirectionKind } from '../../../core/test-support/direction-contract.js'
import { Badge } from '../badge.js'
import { DateInput } from '../date-input.js'
import { InputOTP } from '../input-otp.js'
import { ScrollShadow } from '../scroll-shadow.js'
import { Stat } from '../stat.js'
import { Tab, TabList, Tabs } from '../tabs.js'

const views: Record<DirectionKind, () => RemixNode> = {
  'date-input': () => <DateInput locale="he-IL" defaultValue="2026-09-15" />,
  'arabic-date-input': () => <DateInput locale="ar-EG" defaultValue="2026-09-15" />,
  'input-otp': () => <InputOTP length={4} />,
  'scroll-shadow': () => <ScrollShadow setup={{ orientation: 'horizontal' }}><p>Wide</p></ScrollShadow>,
  'signed-text': () => <div><Badge content="99+" /><Stat label="Sales" value="12" trend="+12%" /></div>,
  tabs: () => (
    <Tabs defaultSelectedKey="one">
      <TabList><Tab id="one">One</Tab><Tab id="two">Two</Tab><Tab id="three">Three</Tab></TabList>
    </Tabs>
  ),
}

directionContract('Remix', (host, kind) => {
  const root = createRoot(host)
  root.render(views[kind]())
  root.flush()
  return {
    flush: async () => { await Promise.resolve(); root.flush() },
    destroy: () => root.dispose(),
  }
}, { tabsKeyboard: true })
