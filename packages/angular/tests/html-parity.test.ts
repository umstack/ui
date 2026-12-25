import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { htmlParityContract } from '../../core/test-support/html-parity.js'
import { UmButton } from '../dist/button.js'
import { UmBadge } from '../dist/badge.js'
import { UmAlert } from '../dist/alert.js'
import { UmDivider } from '../dist/divider.js'
import { UmCode } from '../dist/code.js'
import { UmKbd } from '../dist/kbd.js'
import { UmSpinner } from '../dist/spinner.js'
import { UmProgress } from '../dist/progress.js'
import { UmSkeleton } from '../dist/skeleton.js'
import { UmLink } from '../dist/link.js'
import { UmChip } from '../dist/chip.js'
import { UmCard, UmCardBody } from '../dist/card.js'
import { UmInput } from '../dist/input.js'
import { UmTextarea } from '../dist/textarea.js'
import { UmSelect } from '../dist/select.js'
import { UmCheckbox } from '../dist/checkbox.js'
import { UmSwitch } from '../dist/switch.js'
import { UmTab, UmTabList, UmTabPanel, UmTabs } from '../dist/tabs.js'
import { UmPagination } from '../dist/pagination.js'
import { UmModal } from '../dist/modal.js'
import { UmModalBody } from '../dist/index.js'
import { UmEmptyState } from '../dist/empty-state.js'
import { UmStat } from '../dist/stat.js'
import { UmBanner } from '../dist/banner.js'

class HtmlParityHost {
  readonly slug = signal('')
  readonly cityOptions = [{ value: 'kyiv', label: 'Kyiv' }]
}

Component({
  standalone: true,
  imports: [
    UmButton, UmBadge, UmAlert, UmDivider, UmCode, UmKbd, UmSpinner, UmProgress,
    UmSkeleton, UmLink, UmChip, UmCard, UmCardBody, UmInput, UmTextarea, UmSelect,
    UmCheckbox, UmSwitch, UmTabs, UmTabList, UmTab, UmTabPanel, UmPagination,
    UmModal, UmModalBody, UmEmptyState, UmStat, UmBanner,
  ],
  template: `
    @switch (slug()) {
      @case ('button') { <um-btn variant="solid" color="primary" size="md">Save</um-btn> }
      @case ('badge') { <um-badge content="New"><span>Inbox</span></um-badge> }
      @case ('alert') { <um-alert color="warning" title="Heads up">Check settings</um-alert> }
      @case ('divider') { <um-divider /> }
      @case ('code') { <um-code>pnpm test</um-code> }
      @case ('kbd') { <um-kbd>K</um-kbd> }
      @case ('spinner') { <um-spinner label="Loading" /> }
      @case ('progress') { <um-progress [value]="40" label="Upload" /> }
      @case ('skeleton') { <um-skeleton /> }
      @case ('link') { <um-link href="https://example.com">Docs</um-link> }
      @case ('chip') { <um-chip color="primary">Beta</um-chip> }
      @case ('card') { <um-card><um-card-body>Summary</um-card-body></um-card> }
      @case ('input') { <um-inp label="Email" name="email" /> }
      @case ('textarea') { <um-textarea label="Notes" name="notes" /> }
      @case ('select') { <um-select label="City" [options]="cityOptions" /> }
      @case ('checkbox') { <um-checkbox>Accept</um-checkbox> }
      @case ('switch') { <um-switch>Alerts</um-switch> }
      @case ('tabs') {
        <um-tabs>
          <um-tab-list>
            <um-tab tabId="one" [selected]="true">One</um-tab>
            <um-tab tabId="two" [selected]="false">Two</um-tab>
          </um-tab-list>
          <um-tab-panel tabId="one" [hidden]="false">First</um-tab-panel>
          <um-tab-panel tabId="two" [hidden]="true">Second</um-tab-panel>
        </um-tabs>
      }
      @case ('pagination') { <um-pagination [total]="5" [defaultPage]="1" /> }
      @case ('modal') { <um-mdl><um-mdl-body>Dialog body</um-mdl-body></um-mdl> }
      @case ('empty-state') { <um-empty-state title="No items" /> }
      @case ('stat') { <um-stat label="Active" value="42" /> }
      @case ('banner') { <um-banner>Maintenance tonight</um-banner> }
    }
  `,
})(HtmlParityHost)

htmlParityContract('angular', async slug => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const container = document.createElement('div')
  document.body.append(container)
  const ref = createComponent(HtmlParityHost, {
    environmentInjector: app.injector,
    hostElement: container,
  })
  ref.instance.slug.set(slug)
  app.attachView(ref.hostView)
  app.tick()
  return {
    container,
    destroy: () => { ref.destroy(); app.destroy() },
  }
})
