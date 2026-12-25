import { ContainerVisibility } from '@umstack/react/container-visibility'
import { col, Col, type Scene } from '../scene'

export default {
  react: () => (
    <Col>
      <div style={{ inlineSize: 520 }}>
        <ContainerVisibility above="sm"><div>Visible above sm (520px)</div></ContainerVisibility>
        <ContainerVisibility below="sm"><div>Hidden above sm</div></ContainerVisibility>
      </div>
      <div style={{ inlineSize: 320 }}>
        <ContainerVisibility below="sm"><div>Visible below sm (320px)</div></ContainerVisibility>
      </div>
    </Col>
  ),
  web: col(
    '<div style="inline-size:520px"><um-container-visibility above="sm"><div>Visible above sm (520px)</div></um-container-visibility></div>',
    '<div style="inline-size:320px"><um-container-visibility below="sm"><div>Visible below sm (320px)</div></um-container-visibility></div>',
  ),
  angular: async () => {
    const { UmContainerVisibility } = await import('@umstack/angular/container-visibility')
    return {
      imports: [UmContainerVisibility],
      template: col(
        '<div style="inline-size:520px"><um-container-visibility above="sm"><div>Visible above sm (520px)</div></um-container-visibility></div>',
        '<div style="inline-size:320px"><um-container-visibility below="sm"><div>Visible below sm (320px)</div></um-container-visibility></div>',
      ),
    }
  },
} satisfies Scene
