import type { Handle } from '@remix-run/component'
import { TransferList } from '@umstack/remix/transfer-list'
import { transferListExample } from './transfer-list-example'
import { mountRemixWithI18n } from './remix-i18n'

function TransferListExample(handle: Handle) {
  const { columns, chosenColumns, labels, text } = transferListExample()
  let value = chosenColumns
  return () => (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%' }}>
      <TransferList
        label={`Remix: ${text.columns}`}
        items={columns}
        labels={labels}
        reorderable
        value={value}
        onValueChange={next => { value = next; void handle.update() }}
      />
      <output aria-live="off">{text.order}: {value.join(', ') || text.none}</output>
    </div>
  )
}

export function mountRemixTransferList(container: HTMLElement) {
  return mountRemixWithI18n(container, () => <TransferListExample />)
}
