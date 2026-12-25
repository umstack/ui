import { Banner, Button } from '@umstack/react'
import { col, Col, colors, each, type Scene } from '../scene'

export default {
  own: ['web'],
  react: () => (
    <Col>
      {colors.map(color => (
        <Banner key={color} label={color} color={color} dismissible actions={<Button size="sm">Details</Button>}>
          Maintenance tonight at 23:00.
        </Banner>
      ))}
    </Col>
  ),
  web: col(each(colors, color => `
    <um-banner label="${color}" color="${color}" dismissible>
      Maintenance tonight at 23:00.<um-button slot="actions" size="sm">Details</um-button>
    </um-banner>`)),
} satisfies Scene
