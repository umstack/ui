import { VirtualTable } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

const columns = [{ key: 'name', label: 'Student', sortable: true }, { key: 'score', label: 'Score', align: 'end' as const, sortable: true }]
const rows = Array.from({ length: 200 }, (_, index) => ({ id: `s${index}`, name: `Student ${index + 1}`, score: (index * 37) % 100 }))
const data = `columns='${JSON.stringify(columns)}' rows='${JSON.stringify(rows)}'`

export default {
  react: () => (
    <Pair>
      <VirtualTable label="Scores" columns={columns} rows={rows} maxHeight={200} selectionMode="multiple" striped />
      <VirtualTable label="Scores" columns={columns} rows={rows} maxHeight={200} compact rowHeight={28} />
      <VirtualTable label="Scores" columns={columns} rows={[]} />
    </Pair>
  ),
  web: pair(
    `<um-virtual-table label="Scores" ${data} max-height="200" selection-mode="multiple" striped></um-virtual-table>`,
    `<um-virtual-table label="Scores" ${data} max-height="200" compact row-height="28"></um-virtual-table>`,
    `<um-virtual-table label="Scores" columns='${JSON.stringify(columns)}' rows='[]'></um-virtual-table>`,
  ),
} satisfies Scene
