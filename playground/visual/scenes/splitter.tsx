import { Splitter } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

const start = <p>Algorithms, Databases, Geometry</p>
const end = <p>Lectures on Monday at 9:00.</p>
const panels = '<p>Algorithms, Databases, Geometry</p><p slot="end">Lectures on Monday at 9:00.</p>'

export default {
  react: () => (
    <Pair>
      <Splitter label="Columns" defaultSize={35} start={start} end={end} />
      <Splitter label="Closed" defaultSize={0} collapsible start={start} end={end} />
      <Splitter label="Disabled" disabled start={start} end={end} />
      <Splitter label="Rows" orientation="vertical" start={start} end={end} />
    </Pair>
  ),
  web: pair(
    `<um-splitter label="Columns" default-size="35">${panels}</um-splitter>`,
    `<um-splitter label="Closed" default-size="0" collapsible>${panels}</um-splitter>`,
    `<um-splitter label="Disabled" disabled>${panels}</um-splitter>`,
    `<um-splitter label="Rows" orientation="vertical">${panels}</um-splitter>`,
  ),
} satisfies Scene
