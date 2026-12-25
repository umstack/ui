import { Button, Form, Input } from '@umstack/react'
import { col, Col, type Scene } from '../scene'

export default {
  own: ['web'],
  react: () => (
    <Col>
      <Form aria-label="Stacked"><Input label="Name" /><Button type="submit">Save</Button></Form>
      <Form aria-label="Inline" inline><Input label="Search" /><Button type="submit">Find</Button></Form>
    </Col>
  ),
  web: col(
    '<um-form aria-label="Stacked"><um-input label="Name"></um-input><um-button type="submit">Save</um-button></um-form>',
    '<um-form aria-label="Inline" inline><um-input label="Search"></um-input><um-button type="submit">Find</um-button></um-form>',
  ),
} satisfies Scene
