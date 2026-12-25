import { ExpandableText } from '@umstack/react'
import { col, Col, type Scene } from '../scene'

const text = 'The Faculty of Applied Mathematics has published the updated syllabus for the autumn semester. Students can download lecture notes, seminar exercises, and grading rubrics directly from the course portal.'

export default {
  react: () => (
    <Col>
      <ExpandableText label="Syllabus" text={text} maxChars={95} />
      <ExpandableText label="Expanded" text={text} maxChars={95} defaultExpanded />
    </Col>
  ),
  web: col(
    `<um-expandable-text label="Syllabus" max-chars="95" text="${text}"></um-expandable-text>`,
    `<um-expandable-text label="Expanded" max-chars="95" default-expanded text="${text}"></um-expandable-text>`,
  ),
} satisfies Scene
