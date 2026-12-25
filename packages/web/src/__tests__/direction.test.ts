import { directionContract, type DirectionKind } from '../../../core/test-support/direction-contract.js'
import '../register.js'

const markup: Record<DirectionKind, string> = {
  'date-input': '<um-date-input locale="he-IL" value="2026-09-15"></um-date-input>',
  'arabic-date-input': '<um-date-input locale="ar-EG" value="2026-09-15"></um-date-input>',
  'input-otp': '<um-input-otp length="4"></um-input-otp>',
  'scroll-shadow': '<um-scroll-shadow orientation="horizontal"><p>Wide</p></um-scroll-shadow>',
  'signed-text': '<um-badge content="99+"></um-badge><um-stat label="Sales" value="12" trend="+12%"></um-stat>',
  tabs: `<um-tabs default-selected-key="one"><um-tab-list>
    <um-tab tab-id="one">One</um-tab><um-tab tab-id="two">Two</um-tab><um-tab tab-id="three">Three</um-tab>
  </um-tab-list></um-tabs>`,
}

directionContract('Web', (host, kind) => {
  host.innerHTML = markup[kind]
  return {
    flush: async () => { for (let turn = 0; turn < 3; turn++) await Promise.resolve() },
    destroy: () => host.replaceChildren(),
  }
}, { tabsKeyboard: true })
