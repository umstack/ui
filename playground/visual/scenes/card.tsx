import { Card, CardBody, CardFooter, CardHeader } from '@umstack/react'
import { each, pair, Pair, type Scene } from '../scene'

const shadows = ['none', 'sm', 'md', 'lg'] as const

export default {
  own: ['web', 'angular'],
  react: () => (
    <Pair>
      {shadows.map(shadow => (
        <Card key={shadow} shadow={shadow}>
          <CardHeader>Shadow {shadow}</CardHeader>
          <CardBody>12 learning modules.</CardBody>
          <CardFooter>Updated today</CardFooter>
        </Card>
      ))}
      <Card radius="none"><CardBody>Square</CardBody></Card>
      <Card disabled><CardBody>Disabled</CardBody></Card>
    </Pair>
  ),
  web: pair(
    each(shadows, shadow => `
      <um-card shadow="${shadow}">
        <um-card-header>Shadow ${shadow}</um-card-header>
        <um-card-body>12 learning modules.</um-card-body>
        <um-card-footer>Updated today</um-card-footer>
      </um-card>`),
    '<um-card radius="none"><um-card-body>Square</um-card-body></um-card>',
    '<um-card disabled><um-card-body>Disabled</um-card-body></um-card>',
  ),
  angular: async () => {
    const { UmCard, UmCardBody, UmCardFooter, UmCardHeader } = await import('@umstack/angular')
    return {
      imports: [UmCard, UmCardHeader, UmCardBody, UmCardFooter],
      template: pair(
        each(shadows, shadow => `
          <um-card shadow="${shadow}">
            <um-card-header>Shadow ${shadow}</um-card-header>
            <um-card-body>12 learning modules.</um-card-body>
            <um-card-footer>Updated today</um-card-footer>
          </um-card>`),
        '<um-card radius="none"><um-card-body>Square</um-card-body></um-card>',
        '<um-card [disabled]="true"><um-card-body>Disabled</um-card-body></um-card>',
      ),
    }
  },
} satisfies Scene
