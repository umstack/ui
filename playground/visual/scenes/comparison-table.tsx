import { ComparisonTable } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

const columns = [
  { key: 'basic', label: 'Department', price: '$0', actionLabel: 'Start free' },
  { key: 'pro', label: 'Faculty', price: '$49/mo', badge: 'Popular', highlighted: true, actionLabel: 'Choose Faculty' },
]

const rows = [
  { key: 'tls', label: 'TLS encryption', group: 'Security', values: { basic: true, pro: true } },
  { key: 'sso', label: 'SAML SSO', group: 'Security', values: { basic: false, pro: true } },
  { key: 'seats', label: 'Instructors', group: 'Capacity', values: { basic: 'Up to 10', pro: 'Up to 100' } },
]

export default {
  react: () => (
    <Pair>
      <ComparisonTable label="Campus plan comparison" columns={columns} rows={rows} />
      <ComparisonTable label="Campus plan comparison" columns={columns} rows={rows} defaultDifferencesOnly />
    </Pair>
  ),
  web: pair(
    `<um-comparison-table style="display:block" label="Campus plan comparison" columns='${JSON.stringify(columns)}' rows='${JSON.stringify(rows)}'></um-comparison-table>`,
    `<um-comparison-table style="display:block" label="Campus plan comparison" default-differences-only columns='${JSON.stringify(columns)}' rows='${JSON.stringify(rows)}'></um-comparison-table>`,
  ),
} satisfies Scene
