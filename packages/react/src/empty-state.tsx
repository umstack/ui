import { createElement, useId } from 'react'
import type { ReactNode } from 'react'
import { cls } from './cls.js'
import { getEmptyStateIllustration, type EmptyStateOptions } from '@umstack/core'
import '@umstack/core/css/empty-state'
export interface EmptyStateProps extends EmptyStateOptions {
  title: ReactNode
  description?: string
  icon?: ReactNode
  action?: ReactNode
  children?: ReactNode
  className?: string
}

function toReactSvgProps(attrs: Readonly<Record<string, string>>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(attrs)) {
    const reactKey = key.startsWith('data-')
      ? key
      : key.replace(/-([a-z])/g, (_, char: string) => char.toUpperCase())
    out[reactKey] = value
  }
  return out
}

export function EmptyState(p: EmptyStateProps) {
  const id = useId()
  const Heading = `h${p.headingLevel ?? 3}` as 'h1'
  const illustration = p.icon == null ? getEmptyStateIllustration(p.illustration) : undefined
  return (
    <section
      className={cls('empty-state', p.className)}
      data-size={p.size ?? 'default'}
      data-variant={p.variant ?? 'framed'}
      data-shadow={p.shadow}
      data-disable-animation={p.disableAnimation ? '' : undefined}
      aria-labelledby={`${id}-title`}
      aria-describedby={p.description ? `${id}-description` : undefined}
    >
      {p.icon != null && (
        <div className="empty-state-icon" aria-hidden="true">
          {p.icon}
        </div>
      )}
      {illustration && (
        <div className="empty-state-illustration" data-illustration={illustration.name} aria-hidden="true">
          <svg viewBox={illustration.viewBox} fill="none" aria-hidden="true" focusable="false">
            {illustration.shapes.map((shape, index) => createElement(shape.tag, { key: index, ...toReactSvgProps(shape.attrs) }))}
          </svg>
        </div>
      )}
      <div className="empty-state-body">
        <Heading className="empty-state-title" id={`${id}-title`}>
          {p.title}
        </Heading>
        {p.description && (
          <p className="empty-state-description" id={`${id}-description`}>
            {p.description}
          </p>
        )}
      </div>
      {(p.action != null || p.children != null) && (
        <div className="empty-state-actions">
          {p.action}
          {p.children}
        </div>
      )}
    </section>
  )
}
