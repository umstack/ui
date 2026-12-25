import { SplitTabs } from '@umstack/react/split-tabs'
import { col, Col, type Scene } from '../scene'

export default {
  react: () => (
    <Col>
      <div style={{ inlineSize: 360 }}>
        <SplitTabs startLabel="Notes" endLabel="Checklist" breakpoint="md" start={<div>Notes panel</div>} end={<div>Checklist panel</div>} />
      </div>
      <div style={{ inlineSize: 700 }}>
        <SplitTabs startLabel="Notes" endLabel="Checklist" breakpoint="md" start={<div>Notes column</div>} end={<div>Checklist column</div>} />
      </div>
    </Col>
  ),
  web: col(
    '<div style="inline-size:360px"><um-split-tabs start-label="Notes" end-label="Checklist" breakpoint="md"><div>Notes panel</div><div slot="end">Checklist panel</div></um-split-tabs></div>',
    '<div style="inline-size:700px"><um-split-tabs start-label="Notes" end-label="Checklist" breakpoint="md"><div>Notes column</div><div slot="end">Checklist column</div></um-split-tabs></div>',
  ),
  angular: async () => {
    const { UmSplitTabs } = await import('@umstack/angular/split-tabs')
    return {
      imports: [UmSplitTabs],
      template: col(
        '<div style="inline-size:360px"><um-split-tabs startLabel="Notes" endLabel="Checklist" breakpoint="md"><div start>Notes panel</div><div end>Checklist panel</div></um-split-tabs></div>',
        '<div style="inline-size:700px"><um-split-tabs startLabel="Notes" endLabel="Checklist" breakpoint="md"><div start>Notes column</div><div end>Checklist column</div></um-split-tabs></div>',
      ),
    }
  },
} satisfies Scene
