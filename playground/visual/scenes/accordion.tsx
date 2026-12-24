import { Accordion, AccordionItem } from '@umstack/react'
import { col, Col, each, type Scene } from '../scene'

const variants = ['light', 'bordered', 'shadow', 'splitted'] as const

export default {
  own: ['web', 'angular'],
  react: () => (
    <Col>
      {variants.map(variant => (
        <Accordion key={variant} variant={variant} showDivider>
          <AccordionItem title="Course dates" subtitle={variant} defaultOpen>The course starts on 8 September.</AccordionItem>
          <AccordionItem title="Assessment">Submit the final project.</AccordionItem>
          <AccordionItem title="Unavailable" disabled>Hidden.</AccordionItem>
        </Accordion>
      ))}
    </Col>
  ),
  web: col(each(variants, variant => `
    <um-accordion variant="${variant}" show-divider>
      <um-accordion-item title="Course dates" subtitle="${variant}" default-open>The course starts on 8 September.</um-accordion-item>
      <um-accordion-item title="Assessment">Submit the final project.</um-accordion-item>
      <um-accordion-item title="Unavailable" disabled>Hidden.</um-accordion-item>
    </um-accordion>`)),
  angular: async () => {
    const { UmAccordion, UmAccordionItem } = await import('@umstack/angular')
    return {
      imports: [UmAccordion, UmAccordionItem],
      template: col(each(variants, variant => `
        <um-accordion variant="${variant}" [showDivider]="true">
          <um-accordion-item title="Course dates" subtitle="${variant}" [defaultOpen]="true">The course starts on 8 September.</um-accordion-item>
          <um-accordion-item title="Assessment">Submit the final project.</um-accordion-item>
          <um-accordion-item title="Unavailable" [disabled]="true">Hidden.</um-accordion-item>
        </um-accordion>`)),
    }
  },
} satisfies Scene
