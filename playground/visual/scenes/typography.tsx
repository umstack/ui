import { Heading, Text } from '@umstack/react/typography'
import { col, Col, type Scene } from '../scene'

export default {
  react: () => (
    <Col>
      <Heading level={3} size="3xl">Heading h3 styled 3xl</Heading>
      <Heading level={1} size="lg">Heading h1 styled lg</Heading>
      <Text size="md">Body text on the shared scale</Text>
      <Text size="sm" tone="muted">Muted caption text</Text>
    </Col>
  ),
  web: col(
    '<um-heading level="3" size="3xl">Heading h3 styled 3xl</um-heading>',
    '<um-heading level="1" size="lg">Heading h1 styled lg</um-heading>',
    '<um-text size="md">Body text on the shared scale</um-text>',
    '<um-text size="sm" tone="muted">Muted caption text</um-text>',
  ),
  angular: async () => {
    const { UmHeading, UmText } = await import('@umstack/angular/typography')
    return {
      imports: [UmHeading, UmText],
      template: col(
        '<um-heading [level]="3" size="3xl">Heading h3 styled 3xl</um-heading>',
        '<um-heading [level]="1" size="lg">Heading h1 styled lg</um-heading>',
        '<um-text size="md">Body text on the shared scale</um-text>',
        '<um-text size="sm" tone="muted">Muted caption text</um-text>',
      ),
    }
  },
} satisfies Scene
