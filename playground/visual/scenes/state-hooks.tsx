import { Badge, Banner, Button, Card, CardBody, CardHeader, Chip } from '@umstack/react'
import { col, Col, row, Row, type Scene } from '../scene'

export default {
  react: () => (
    <Col>
      <Banner label="Saved draft" color="primary" actions={<Button size="sm">Restore</Button>}>
        Course draft from 2 minutes ago is ready (password and file inputs excluded).
      </Banner>
      <Card>
        <CardHeader>State &amp; browser hooks overview</CardHeader>
        <CardBody>
          <Row>
            <Chip color="success" variant="flat">Network: good</Chip>
            <Chip color="default" variant="flat">Tab: visible</Chip>
            <Chip color="warning" variant="flat">Dictation: disclosure required</Chip>
            <Badge content="2" color="primary">
              <Button size="sm" variant="bordered">Undo</Button>
            </Badge>
          </Row>
        </CardBody>
      </Card>
    </Col>
  ),
  web: col(
    `<um-banner label="Saved draft" color="primary">
      Course draft from 2 minutes ago is ready (password and file inputs excluded).
      <um-button slot="actions" size="sm">Restore</um-button>
    </um-banner>`,
    `<um-card>
      <um-card-header>State &amp; browser hooks overview</um-card-header>
      <um-card-body>
        ${row(
          '<um-chip color="success" variant="flat">Network: good</um-chip>',
          '<um-chip color="default" variant="flat">Tab: visible</um-chip>',
          '<um-chip color="warning" variant="flat">Dictation: disclosure required</um-chip>',
          '<um-badge content="2" color="primary"><um-button size="sm" variant="bordered">Undo</um-button></um-badge>',
        )}
      </um-card-body>
    </um-card>`,
  ),
} satisfies Scene
