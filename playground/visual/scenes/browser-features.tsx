import { Alert, Card, CardBody, CardHeader, Chip, Select } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

const options = [
  { value: 'cs101', label: 'Algorithms' },
  { value: 'ui204', label: 'Design Systems' },
]
const json = JSON.stringify(options)

export default {
  react: () => (
    <Pair>
      <Card radius="none" shadow="sm">
        <CardHeader>Outer card (radius=none)</CardHeader>
        <CardBody>
          <Card radius="lg" shadow="md">
            <CardHeader>Nested card (radius=lg, @scope isolated)</CardHeader>
            <CardBody>
              Search <mark className="um-search-mark">highlight</mark> fallback styling.
            </CardBody>
          </Card>
        </CardBody>
      </Card>
      <div data-um-style-variant="flat" data-um-style-color="primary" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <Chip>Parent-styled Chip</Chip>
        <Alert title="Parent-styled Alert">Driven by container style queries / fallback.</Alert>
      </div>
      <Select label="Native select" options={options} defaultValue="ui204" />
    </Pair>
  ),
  web: pair(
    `<um-card radius="none" shadow="sm"><um-card-header>Outer card (radius=none)</um-card-header><um-card-body><um-card radius="lg" shadow="md"><um-card-header>Nested card (radius=lg, @scope isolated)</um-card-header><um-card-body>Search <mark class="um-search-mark">highlight</mark> fallback styling.</um-card-body></um-card></um-card-body></um-card>`,
    `<div data-um-style-variant="flat" data-um-style-color="primary" style="display:flex;flex-direction:column;gap:0.5rem"><span class="chip"><span class="chip-content">Parent-styled Chip</span></span><div class="alert" role="status"><div class="alert-body"><span class="alert-title">Parent-styled Alert</span><span class="alert-description">Driven by container style queries / fallback.</span></div></div></div>`,
    `<um-select label="Styled picker Select" styled-picker options='${json}' value="ui204"></um-select>`,
  ),
} satisfies Scene
