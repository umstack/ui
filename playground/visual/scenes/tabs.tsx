import { Tab, TabList, TabPanel, Tabs } from '@umstack/react'
import { col, Col, each, sizes, type Scene } from '../scene'

const variants = ['solid', 'bordered', 'light', 'underlined'] as const

export default {
  own: ['web'],
  react: () => (
    <Col>
      {variants.map(variant => (
        <Tabs key={variant} variant={variant} color="primary" defaultSelectedKey="a">
          <TabList ariaLabel={variant}><Tab id="a">Summary</Tab><Tab id="b">Schedule</Tab><Tab id="c" disabled>Closed</Tab></TabList>
          <TabPanel id="a">Panel {variant}</TabPanel>
        </Tabs>
      ))}
      {sizes.map(size => (
        <Tabs key={size} size={size} defaultSelectedKey="a" fullWidth>
          <TabList ariaLabel={size}><Tab id="a">Size {size}</Tab><Tab id="b">Other</Tab></TabList>
        </Tabs>
      ))}
    </Col>
  ),
  web: col(
    each(variants, variant => `
      <um-tabs variant="${variant}" color="primary" default-selected-key="a">
        <um-tab-list aria-label="${variant}"><um-tab tab-id="a">Summary</um-tab><um-tab tab-id="b">Schedule</um-tab><um-tab tab-id="c" disabled>Closed</um-tab></um-tab-list>
        <um-tab-panel tab-id="a">Panel ${variant}</um-tab-panel>
      </um-tabs>`),
    each(sizes, size => `
      <um-tabs size="${size}" default-selected-key="a" full-width>
        <um-tab-list aria-label="${size}"><um-tab tab-id="a">Size ${size}</um-tab><um-tab tab-id="b">Other</um-tab></um-tab-list>
      </um-tabs>`),
  ),
  angular: async () => {
    const { UmTab, UmTabList, UmTabPanel, UmTabs } = await import('@umstack/angular')
    return {
      imports: [UmTabs, UmTabList, UmTab, UmTabPanel],
      template: col(
        each(variants, variant => `
          <um-tabs variant="${variant}" color="primary">
            <um-tab-list ariaLabel="${variant}"><um-tab tabId="a" [selected]="true">Summary</um-tab><um-tab tabId="b">Schedule</um-tab><um-tab tabId="c" [disabled]="true">Closed</um-tab></um-tab-list>
            <um-tab-panel tabId="a">Panel ${variant}</um-tab-panel>
          </um-tabs>`),
        each(sizes, size => `
          <um-tabs size="${size}" [fullWidth]="true">
            <um-tab-list ariaLabel="${size}"><um-tab tabId="a" [selected]="true">Size ${size}</um-tab><um-tab tabId="b">Other</um-tab></um-tab-list>
          </um-tabs>`),
      ),
    }
  },
} satisfies Scene
