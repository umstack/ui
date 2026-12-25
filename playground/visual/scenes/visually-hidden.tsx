import { VisuallyHidden } from '@umstack/react/visually-hidden'
import { col, Col, type Scene } from '../scene'

export default {
  react: () => (
    <Col>
      <VisuallyHidden focusable><a href="#main">Skip to main content</a></VisuallyHidden>
      <button type="button"><span aria-hidden="true">&#9733;</span><VisuallyHidden>Bookmark</VisuallyHidden></button>
    </Col>
  ),
  web: col(
    '<um-visually-hidden focusable><a href="#main">Skip to main content</a></um-visually-hidden>',
    '<button type="button"><span aria-hidden="true">&#9733;</span><um-visually-hidden>Bookmark</um-visually-hidden></button>',
  ),
  angular: async () => {
    const { UmVisuallyHidden } = await import('@umstack/angular/visually-hidden')
    return {
      imports: [UmVisuallyHidden],
      template: col(
        '<um-visually-hidden [focusable]="true"><a href="#main">Skip to main content</a></um-visually-hidden>',
        '<button type="button"><span aria-hidden="true">&#9733;</span><um-visually-hidden>Bookmark</um-visually-hidden></button>',
      ),
    }
  },
} satisfies Scene
