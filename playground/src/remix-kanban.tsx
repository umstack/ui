import type { Handle } from '@remix-run/component'
import { Kanban, moveKanbanCard } from '@umstack/remix/kanban'
import { saveTaskMove, taskColumns, taskLabels, taskTexts } from './kanban-example-data'
import { mountRemixWithI18n } from './remix-i18n'

function KanbanExample(handle: Handle) {
  const texts = taskTexts()
  const labels = taskLabels()
  let columns = taskColumns()
  let status = texts.hint
  return () => (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <Kanban
        label={`Remix: ${texts.name}`}
        columns={columns}
        labels={labels}
        onMove={async move => {
          status = texts.saving
          void handle.update()
          const accepted = await saveTaskMove(move)
          if (handle.signal.aborted) return
          if (accepted) columns = moveKanbanCard(columns, move)
          status = accepted ? texts.saved : texts.refused
          void handle.update()
        }}
      />
      <output>{status}</output>
    </div>
  )
}

export function mountRemixKanban(container: HTMLElement) {
  return mountRemixWithI18n(container, () => <KanbanExample />)
}
