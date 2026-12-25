import { StickySection } from '@umstack/react/sticky-section'
import { col, Col, type Scene } from '../scene'

const body = '<p>Week 1: Foundations</p><p>Week 2: Data structures</p><p>Week 3: Algorithms</p><p>Week 4: Testing</p>'

export default {
  react: () => (
    <Col>
      <StickySection label="Syllabus" maxHeight={180} bordered header={<strong>Syllabus</strong>} footer={<span>4 modules</span>}>
        <p>Week 1: Foundations</p>
        <p>Week 2: Data structures</p>
        <p>Week 3: Algorithms</p>
        <p>Week 4: Testing</p>
      </StickySection>
    </Col>
  ),
  web: col(`<um-sticky-section label="Syllabus" max-height="180" bordered><strong slot="header">Syllabus</strong>${body}<span slot="footer">4 modules</span></um-sticky-section>`),
  angular: async () => {
    const { UmStickySection } = await import('@umstack/angular/sticky-section')
    return {
      imports: [UmStickySection],
      template: col(`<um-sticky-section label="Syllabus" [maxHeight]="180" [bordered]="true"><strong header>Syllabus</strong>${body}<span footer>4 modules</span></um-sticky-section>`),
    }
  },
} satisfies Scene
