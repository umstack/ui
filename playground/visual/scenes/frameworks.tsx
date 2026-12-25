import { Alert, Button, Card, CardBody, CardFooter, CardHeader, Checkbox, Input, Select } from '@umstack/react'
import { col, Col, type Scene } from '../scene'

const options = [
  { value: 'cs', label: 'Computer Science' },
  { value: 'math', label: 'Mathematics' },
]

export default {
  own: ['web'],
  react: () => (
    <Col>
      <Card>
        <CardHeader>Framework integration form</CardHeader>
        <CardBody>
          <Col>
            <Input name="fullName" label="Full name" defaultValue="Olena Koval" required />
            <Select name="faculty" label="Faculty" defaultValue="cs" options={options} />
            <Checkbox name="agree" defaultChecked>Confirm policy</Checkbox>
            <Alert color="success" title="Ready to submit" />
          </Col>
        </CardBody>
        <CardFooter>
          <Button type="submit" color="primary">Submit</Button>
        </CardFooter>
      </Card>
    </Col>
  ),
  web: col(
    `<um-card>
      <um-card-header>Framework integration form</um-card-header>
      <um-card-body>
        <um-input name="fullName" label="Full name" value="Olena Koval" required></um-input>
        <um-select name="faculty" label="Faculty" value="cs" options='[{"value":"cs","label":"Computer Science"},{"value":"math","label":"Mathematics"}]'></um-select>
        <um-checkbox name="agree" value="yes" checked>Confirm policy</um-checkbox>
        <um-alert color="success" title="Ready to submit"></um-alert>
      </um-card-body>
      <um-card-footer>
        <um-button type="submit" color="primary">Submit</um-button>
      </um-card-footer>
    </um-card>`,
  ),
} satisfies Scene
