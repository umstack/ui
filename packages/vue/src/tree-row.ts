import type { TreeRow } from '@umstack/core'

/**
 * Every value that the default markup of a row shows, for `v-memo`.
 * The state makes new row objects for every change, and an item can be edited in place, so only copied values can be compared.
 */
export const rowValues = (row: TreeRow): unknown[] => [
  row.text, row.level, row.tabIndex, row.kind === 'item' && row.item.description,
  ...Object.values(row.attributes), ...Object.values(row.toggleAttributes),
]
