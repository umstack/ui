import { KeyValue, KeyValueItem } from '@umstack/react'
import { each, pair, Pair, type Scene } from '../scene'

const orientations = ['horizontal', 'vertical'] as const

export default {
  react: () => (
    <Pair>
      {orientations.map(orientation => (
        <KeyValue key={orientation} orientation={orientation} divided>
          <KeyValueItem label="Credits">5 ECTS</KeyValueItem>
          <KeyValueItem label="Format">Hybrid</KeyValueItem>
        </KeyValue>
      ))}
    </Pair>
  ),
  web: pair(each(orientations, orientation => `
    <um-key-value orientation="${orientation}" divided>
      <um-key-value-item label="Credits">5 ECTS</um-key-value-item>
      <um-key-value-item label="Format">Hybrid</um-key-value-item>
    </um-key-value>`)),
} satisfies Scene
