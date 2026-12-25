import { useRef } from 'react'
import { useRowSelection, useRovingFocus } from '@umstack/react/hooks'
import { pair, Pair, type Scene } from '../scene'

function InteractionHooksScene() {
  const toolbarRef = useRef<HTMLDivElement>(null)
  useRovingFocus(toolbarRef)
  const selection = useRowSelection({
    keys: ['Syllabus', 'Lab 1', 'Midterm', 'Final'],
    disabledKeys: ['Midterm'],
    defaultSelectedKeys: ['Syllabus', 'Lab 1'],
  })

  return (
    <Pair>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', minInlineSize: '18rem' }}>
        <div ref={toolbarRef} role="toolbar" aria-label="Formatting" style={{ display: 'flex', gap: '0.375rem' }}>
          <button type="button" className="btn" data-variant="solid" data-color="primary" data-size="sm">Bold</button>
          <button type="button" className="btn" data-variant="flat" data-size="sm" disabled>Italic</button>
          <button type="button" className="btn" data-variant="flat" data-size="sm">Code</button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          {(['Syllabus', 'Lab 1', 'Midterm', 'Final'] as const).map(key => (
            <button
              key={key}
              type="button"
              disabled={selection.isDisabled(key)}
              aria-pressed={selection.isSelected(key)}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '0.375rem 0.625rem',
                borderRadius: '8px',
                border: `1px solid ${selection.isSelected(key) ? 'var(--um-primary, #006fee)' : 'var(--um-default-300, #d4d4d8)'}`,
                background: selection.isSelected(key)
                  ? 'color-mix(in srgb, var(--um-primary, #006fee) 12%, transparent)'
                  : 'var(--um-content1, #ffffff)',
                color: 'inherit',
                textAlign: 'start',
              }}
            >
              <span>{selection.isSelected(key) ? `✓ ${key}` : key}</span>
            </button>
          ))}
        </div>
      </div>
      <div
        style={{
          padding: '0.875rem',
          borderRadius: '10px',
          border: '1px dashed var(--um-primary, #006fee)',
          background: 'var(--um-content1, #ffffff)',
          minInlineSize: '16rem',
        }}
      >
        <strong>Focus trap &amp; presence</strong>
        <p style={{ margin: '0.25rem 0 0', fontSize: '0.875rem' }}>
          Selected ({selection.selectAllState}): {selection.selectedKeys.join(', ')}
        </p>
      </div>
    </Pair>
  )
}

export default {
  react: () => <InteractionHooksScene />,
  web: pair(
    `<div style="display:flex;flex-direction:column;gap:0.5rem;min-inline-size:18rem">
      <div role="toolbar" aria-label="Formatting" style="display:flex;gap:0.375rem">
        <button type="button" class="btn" data-variant="solid" data-color="primary" data-size="sm">Bold</button>
        <button type="button" class="btn" data-variant="flat" data-size="sm" disabled>Italic</button>
        <button type="button" class="btn" data-variant="flat" data-size="sm">Code</button>
      </div>
      <div style="padding:0.5rem 0.625rem;border-radius:8px;border:1px solid var(--um-primary,#006fee);background:color-mix(in srgb,var(--um-primary,#006fee) 12%,transparent)">✓ Syllabus</div>
      <div style="padding:0.5rem 0.625rem;border-radius:8px;border:1px solid var(--um-primary,#006fee);background:color-mix(in srgb,var(--um-primary,#006fee) 12%,transparent)">✓ Lab 1</div>
    </div>`,
    `<div style="padding:0.875rem;border-radius:10px;border:1px dashed var(--um-primary,#006fee);background:var(--um-content1,#ffffff);min-inline-size:16rem">
      <strong>Focus trap &amp; presence</strong>
      <p style="margin:0.25rem 0 0;font-size:0.875rem">Selected (some): Syllabus, Lab 1</p>
    </div>`,
  ),
} satisfies Scene
