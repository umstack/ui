import { ToggleButton, ToggleButtonGroup } from '@umstack/react'
import { each, row, Row, type Scene } from '../scene'

const orientations = ['horizontal', 'vertical'] as const

export default {
  own: ['web', 'angular'],
  react: () => (
    <Row>
      {orientations.map(orientation => (
        <ToggleButtonGroup key={orientation} orientation={orientation}>
          <ToggleButton isSelected>One</ToggleButton><ToggleButton>Two</ToggleButton><ToggleButton>Three</ToggleButton>
        </ToggleButtonGroup>
      ))}
    </Row>
  ),
  web: row(each(orientations, orientation => `
    <um-toggle-button-group orientation="${orientation}">
      <um-toggle-button selected>One</um-toggle-button><um-toggle-button>Two</um-toggle-button><um-toggle-button>Three</um-toggle-button>
    </um-toggle-button-group>`)),
  angular: async () => {
    const { UmToggleButton, UmToggleButtonGroup } = await import('@umstack/angular')
    return {
      imports: [UmToggleButton, UmToggleButtonGroup],
      template: row(each(orientations, orientation => `
        <um-toggle-button-group orientation="${orientation}">
          <um-toggle-button [isSelected]="true">One</um-toggle-button><um-toggle-button>Two</um-toggle-button><um-toggle-button>Three</um-toggle-button>
        </um-toggle-button-group>`)),
    }
  },
} satisfies Scene
