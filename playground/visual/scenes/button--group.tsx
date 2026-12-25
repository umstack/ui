import { Button, ButtonGroup } from '@umstack/react'
import { each, row, Row, type Scene } from '../scene'

const variants = ['solid', 'bordered'] as const

export default {
  own: ['angular'],
  react: () => (
    <Row>
      {variants.map(variant => (
        <ButtonGroup key={variant} variant={variant} color="primary"><Button>One</Button><Button>Two</Button><Button>Three</Button></ButtonGroup>
      ))}
    </Row>
  ),
  web: row(each(variants, variant => `
    <um-button-group variant="${variant}" color="primary"><um-button>One</um-button><um-button>Two</um-button><um-button>Three</um-button></um-button-group>`)),
  angular: async () => {
    const { UmButton, UmButtonGroup } = await import('@umstack/angular')
    return {
      imports: [UmButton, UmButtonGroup],
      template: row(each(variants, variant => `
        <um-btn-group variant="${variant}" color="primary"><um-btn>One</um-btn><um-btn>Two</um-btn><um-btn>Three</um-btn></um-btn-group>`)),
    }
  },
} satisfies Scene
