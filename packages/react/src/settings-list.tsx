import '@umstack/core/css/settings-list'
import { useEffect, useId, useLayoutEffect, useReducer, useRef, useState, type HTMLAttributes, type Ref } from 'react'
import { SettingsListController, SettingsListState, cls, type SettingsListOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'

export type { SettingsListItem, SettingsListOptions } from '@umstack/core'

export interface SettingsListProps
  extends SettingsListOptions,
    Omit<HTMLAttributes<HTMLElement>, keyof SettingsListOptions | 'children'> {
  ref?: Ref<HTMLElement>
}

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function SettingsList(props: SettingsListProps) {
  'use no memo'
  const {
    items, values, defaultValues, title, headingLevel, description, ariaLabel, divided, variant, size,
    disabled, readOnly, disableAnimation, onItemChange, onValuesChange, className, ref, ...rest
  } = props
  const id = `um-sl-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const [state] = useState(() => new SettingsListState(id, props))
  const [, rerender] = useReducer((count: number) => count + 1, 0)
  const rootRef = useRef<HTMLElement>(null)
  const controllerRef = useRef<SettingsListController | null>(null)
  const latest = useRef(props)
  const mergedRef = useMergedRef(rootRef, ref)

  state.sync(props)
  const view = state.view
  const Heading = `h${view.headingLevel}` as 'h3'

  useIsomorphicLayoutEffect(() => {
    latest.current = props
    controllerRef.current?.update()
  })
  useIsomorphicLayoutEffect(() => {
    const controller = new SettingsListController(rootRef.current!, state, {
      handlers: () => latest.current,
      render: rerender,
    })
    controllerRef.current = controller
    return () => {
      controller.dispose()
      controllerRef.current = null
    }
  }, [state])

  return (
    <section
      aria-label={view.ariaLabel}
      aria-labelledby={view.labelledBy}
      aria-describedby={view.describedBy}
      {...rest}
      ref={mergedRef}
      className={cls('settings-list', className)}
      data-variant={view.variant}
      data-size={view.size}
      data-divided={view.divided ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      data-disable-animation={disableAnimation ? '' : undefined}
    >
      {(view.title || view.description) && (
        <div className="settings-list-header">
          {view.title && <Heading id={view.titleId} className="settings-list-title">{view.title}</Heading>}
          {view.description && <p id={view.descriptionId} className="settings-list-description">{view.description}</p>}
        </div>
      )}
      <ul className="settings-list-items" role="list">
        {view.rows.map(row => (
          <li
            key={row.id}
            className="settings-list-row"
            data-item-id={row.id}
            data-disabled={row.disabled ? '' : undefined}
            data-readonly={row.readOnly ? '' : undefined}
          >
            <div className="settings-list-info">
              {row.isSwitch
                ? <label htmlFor={row.inputId} className="settings-list-label">{row.label}</label>
                : <span className="settings-list-label">{row.label}</span>}
              {row.description && (
                <span id={row.descriptionId} className="settings-list-item-description">{row.description}</span>
              )}
            </div>
            <div className="settings-list-trailing">
              {row.value && <span id={row.valueId} className="settings-list-value">{row.value}</span>}
              {row.isSwitch && (
                <span className="settings-list-switch">
                  {/* Uncontrolled for React: the controller owns the live value. */}
                  <input
                    id={row.inputId}
                    type="checkbox"
                    role="switch"
                    className="settings-list-switch-input"
                    name={row.name}
                    value={row.formValue}
                    defaultChecked={row.checked}
                    disabled={row.disabled}
                    aria-readonly={row.readOnly || undefined}
                    aria-describedby={row.describedBy}
                  />
                  <span className="settings-list-switch-track" aria-hidden="true">
                    <span className="settings-list-switch-thumb" />
                  </span>
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
