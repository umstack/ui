import { on } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { TreeSelect } from '@umstack/remix/tree-select'
import { createGroupLoader, defaultAudience, facultyTree } from './catalog-example-data'
import { mountRemixWithI18n } from './remix-i18n'

function TreeSelectExample(handle: Handle) {
  let selected = defaultAudience
  let submitted = 'Not submitted yet'
  const loadChildren = createGroupLoader()
  return () => (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: 'min(100%, 22rem)' }}>
      <form
        style={{ display: 'grid', gap: '0.75rem' }}
        mix={[
          on('submit', event => {
            event.preventDefault()
            submitted = `Submitted: ${new FormData(event.currentTarget).getAll('audience').join(', ')}`
            void handle.update()
          }),
          on('reset', () => {
            selected = defaultAudience
            submitted = 'Reset'
            void handle.update()
          }),
        ]}
      >
        <TreeSelect
          name="audience"
          label="Remix course audience"
          items={facultyTree}
          selectionMode="multiple"
          searchable
          clearable
          required
          selectedKeys={selected}
          loadChildren={loadChildren}
          onSelectionChange={keys => { selected = keys; void handle.update() }}
        />
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="submit">Submit audience</button>
          <button type="reset">Reset audience</button>
        </div>
      </form>
      <output aria-live="polite">Value: {selected.join(', ') || 'empty'}; {submitted}</output>
    </div>
  )
}

export function mountRemixTreeSelect(container: HTMLElement) {
  return mountRemixWithI18n(container, () => <TreeSelectExample />)
}
