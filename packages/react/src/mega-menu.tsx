import '@umstack/core/css/mega-menu'
import {
  cls,
  MegaMenuController,
  megaMenuHasPanel,
  resolveMegaMenuHref,
  type MegaMenuColumn,
  type MegaMenuFeatured,
  type MegaMenuItem,
  type MegaMenuLink,
  type MegaMenuOptions,
} from '@umstack/core'
import { useEffect, useId, useRef, useState, type HTMLAttributes, type Ref } from 'react'
import { useMergedRef } from './merge-refs.js'

export type { MegaMenuColumn, MegaMenuFeatured, MegaMenuItem, MegaMenuLink, MegaMenuOptions }

export interface MegaMenuProps extends MegaMenuOptions, Omit<HTMLAttributes<HTMLElement>, 'children'> {
  ref?: Ref<HTMLElement>
}

export function MegaMenu({
  items,
  label = 'Main navigation',
  openValue,
  defaultOpenValue = null,
  onOpenValueChange,
  onNavigate,
  className,
  ref,
  'aria-label': ariaLabel,
  ...rest
}: MegaMenuProps) {
  const baseId = useId()
  const isControlled = openValue !== undefined
  const [internalOpen, setInternalOpen] = useState<string | null>(defaultOpenValue)
  const resolvedOpen = isControlled ? openValue : internalOpen

  const rootRef = useRef<HTMLElement>(null)
  const mergedRef = useMergedRef(rootRef, ref)
  const stateRef = useRef({ resolvedOpen, isControlled, onOpenValueChange })
  stateRef.current = { resolvedOpen, isControlled, onOpenValueChange }

  const setOpen = (next: string | null) => {
    if (stateRef.current.resolvedOpen === next) return
    if (!stateRef.current.isControlled) setInternalOpen(next)
    stateRef.current.onOpenValueChange?.(next)
  }

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const controller = new MegaMenuController({
      root,
      getOpenValue: () => stateRef.current.resolvedOpen,
      setOpenValue: setOpen,
    })
    controller.connect()
    return () => controller.disconnect()
  }, [])

  return (
    <nav {...rest} ref={mergedRef} className={cls('mega-menu', className)} aria-label={ariaLabel ?? label}>
      <ul className="mega-menu-bar">
        {items.map(item => {
          const disabled = Boolean(item.disabled)
          if (!megaMenuHasPanel(item)) {
            const href = resolveMegaMenuHref(item.href, disabled)
            return (
              <li key={item.value} className="mega-menu-item">
                <a
                  className="mega-menu-top-link"
                  href={href}
                  data-value={item.value}
                  data-active={item.active ? 'true' : undefined}
                  data-disabled={disabled ? 'true' : undefined}
                  aria-current={item.active ? 'page' : undefined}
                  aria-disabled={disabled ? 'true' : undefined}
                  tabIndex={disabled ? -1 : undefined}
                  onClick={e => {
                    if (disabled) e.preventDefault()
                    else if (href) onNavigate?.(href, e.nativeEvent)
                  }}
                >
                  {item.label}
                </a>
              </li>
            )
          }

          const isOpen = resolvedOpen === item.value
          const panelId = `${baseId}-panel-${item.value}`
          return (
            <li key={item.value} className="mega-menu-item">
              <button
                type="button"
                className="mega-menu-trigger"
                data-value={item.value}
                data-active={item.active ? 'true' : undefined}
                data-disabled={disabled ? 'true' : undefined}
                aria-expanded={isOpen}
                aria-controls={panelId}
                disabled={disabled}
                onClick={() => { if (!disabled) setOpen(isOpen ? null : item.value) }}
              >
                {item.label}
                <svg className="mega-menu-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>
              <div id={panelId} className="mega-menu-panel" data-value={item.value} hidden={!isOpen}>
                <div className="mega-menu-grid">
                  {(item.columns ?? []).map((col, colIndex) => (
                    <section key={col.heading ?? colIndex} className="mega-menu-column">
                      {col.heading && <p className="mega-menu-column-heading">{col.heading}</p>}
                      <ul className="mega-menu-links">
                        {col.links.map((link, linkIndex) => {
                          const href = resolveMegaMenuHref(link.href, link.disabled)
                          return (
                            <li key={`${link.label}-${linkIndex}`}>
                              <a
                                className="mega-menu-link"
                                href={href}
                                data-disabled={link.disabled ? 'true' : undefined}
                                aria-disabled={link.disabled ? 'true' : undefined}
                                tabIndex={link.disabled ? -1 : undefined}
                                onClick={e => {
                                  if (link.disabled) {
                                    e.preventDefault()
                                    return
                                  }
                                  setOpen(null)
                                  if (href) onNavigate?.(href, e.nativeEvent)
                                }}
                              >
                                <span className="mega-menu-link-title">
                                  {link.label}
                                  {link.badge && <span className="mega-menu-link-badge">{link.badge}</span>}
                                </span>
                                {link.description && <span className="mega-menu-link-desc">{link.description}</span>}
                              </a>
                            </li>
                          )
                        })}
                      </ul>
                    </section>
                  ))}
                  {item.featured && (
                    <a
                      className="mega-menu-featured"
                      href={resolveMegaMenuHref(item.featured.href)}
                      onClick={e => {
                        setOpen(null)
                        const href = resolveMegaMenuHref(item.featured!.href)
                        if (href) onNavigate?.(href, e.nativeEvent)
                      }}
                    >
                      <span className="mega-menu-featured-title">{item.featured.title}</span>
                      {item.featured.description && <span className="mega-menu-featured-desc">{item.featured.description}</span>}
                      {item.featured.cta && <span className="mega-menu-featured-cta">{item.featured.cta}</span>}
                    </a>
                  )}
                </div>
                {item.footerLinks && item.footerLinks.length > 0 && (
                  <div className="mega-menu-footer">
                    {item.footerLinks.map((fl, i) => (
                      <a
                        key={`${fl.label}-${i}`}
                        className="mega-menu-footer-link"
                        href={resolveMegaMenuHref(fl.href, fl.disabled)}
                        onClick={() => setOpen(null)}
                      >
                        {fl.label}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
