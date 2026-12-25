import { TreeSelect } from '@umstack/react'
import { each, pair, Pair, sizes, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded', 'underlined'] as const
const items = [
  { value: 'science', label: 'Science', children: [{ value: 'physics', label: 'Physics' }, { value: 'chemistry', label: 'Chemistry' }] },
  { value: 'arts', label: 'Arts', children: [{ value: 'history', label: 'History' }] },
]
const data = `items='${JSON.stringify(items)}'`

export default {
  react: () => (
    <Pair>
      {variants.map(variant => <TreeSelect key={variant} fullWidth label={variant} variant={variant} items={items} defaultSelectedKeys={['physics']} />)}
      {sizes.map(size => <TreeSelect key={size} fullWidth label={size} size={size} items={items} />)}
      <TreeSelect fullWidth label="Several" description="A faculty includes its departments" selectionMode="multiple" clearable items={items} defaultSelectedKeys={['science', 'history']} />
      <TreeSelect fullWidth label="Invalid" required errorMessage="Choose a department" items={items} />
      <TreeSelect fullWidth label="Disabled" disabled items={items} defaultSelectedKeys={['physics']} />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-tree-select full-width label="${variant}" variant="${variant}" ${data} default-selected-keys='["physics"]'></um-tree-select>`),
    each(sizes, size => `<um-tree-select full-width label="${size}" size="${size}" ${data}></um-tree-select>`),
    `<um-tree-select full-width label="Several" description="A faculty includes its departments" selection-mode="multiple" clearable ${data} default-selected-keys='["science","history"]'></um-tree-select>`,
    `<um-tree-select full-width label="Invalid" required error-message="Choose a department" ${data}></um-tree-select>`,
    `<um-tree-select full-width label="Disabled" disabled ${data} default-selected-keys='["physics"]'></um-tree-select>`,
  ),
} satisfies Scene
