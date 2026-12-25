import { FormulaViewer } from '@umstack/react'
import { col, Col, type Scene } from '../scene'

const formula = 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}'

export default {
  react: () => (
    <Col>
      <FormulaViewer label="Quadratic formula" formula={formula} showCopyButton showSourceToggle />
      <FormulaViewer label="Invalid formula" formula={'\\frac{1}'} />
    </Col>
  ),
  web: col(
    `<um-formula-viewer label="Quadratic formula" formula="${formula}" show-copy-button show-source-toggle></um-formula-viewer>`,
    `<um-formula-viewer label="Invalid formula" formula="\\frac{1}"></um-formula-viewer>`,
  ),
} satisfies Scene
