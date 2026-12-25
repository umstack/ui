import { FlowDiagram } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

const nodes = [
  { id: 'request', label: 'Purchase request', kind: 'start' as const, status: 'approved' as const, assignee: 'Olena Kovalenko', timestamp: '09:15' },
  { id: 'legal', label: 'Legal review', kind: 'parallel' as const, status: 'active' as const, assignee: 'Iryna Bondar', description: 'Checking SLA terms.' },
  { id: 'finance', label: 'Budget control', kind: 'parallel' as const, status: 'approved' as const, assignee: 'Maksym Savchenko', timestamp: '11:20' },
  { id: 'cfo', label: 'CFO signature', kind: 'end' as const, status: 'pending' as const, assignee: 'Nataliia Tkachenko' },
]

const edges = [
  { from: 'request', to: 'legal', condition: 'Amount > 50,000' },
  { from: 'request', to: 'finance' },
  { from: 'legal', to: 'cfo', label: 'Contract OK' },
  { from: 'finance', to: 'cfo', label: 'Budget OK' },
]

export default {
  react: () => (
    <Pair>
      <FlowDiagram label="Equipment purchase approval" nodes={nodes} edges={edges} defaultSelectedNodeId="legal" />
      <FlowDiagram label="Equipment purchase approval" nodes={nodes} edges={edges} orientation="vertical" />
    </Pair>
  ),
  web: pair(
    `<um-flow-diagram style="display:block" label="Equipment purchase approval" default-selected-node-id="legal" nodes='${JSON.stringify(nodes)}' edges='${JSON.stringify(edges)}'></um-flow-diagram>`,
    `<um-flow-diagram style="display:block" label="Equipment purchase approval" orientation="vertical" nodes='${JSON.stringify(nodes)}' edges='${JSON.stringify(edges)}'></um-flow-diagram>`,
  ),
} satisfies Scene
