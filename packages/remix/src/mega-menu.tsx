import '@umstack/core/css/mega-menu'
import { on, ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import {
  acceptsSelection,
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
import { useI18n } from './i18n.js'

export type { MegaMenuColumn, MegaMenuFeatured, MegaMenuItem, MegaMenuLink, MegaMenuOptions }

export interface MegaMenuProps extends MegaMenuOptions {
  class?: string
  mix?: MixValue<HTMLElement>
}

export function MegaMenu(handle: Handle<MegaMenuProps>) {
  const i18n = useI18n(handle)
  const idPrefix = `${handle.id}-mega-menu`
  let internalOpen: string | null = handle.props.defaultOpenValue ?? null

  const getOpen = () => (handle.props.openValue !== undefined ? handle.props.openValue : internalOpen)

  const setOpen = (next: string | null) => {
    if (getOpen() === next) return
    if (handle.props.openValue === undefined) {
      internalOpen = next
      if (!handle.signal.aborted) void handle.update()
    }
    handle.props.onOpenValueChange?.(next)
  }

  const bindNav = ref((node: HTMLElement, signal) => {
    const controller = new MegaMenuController({ root: node, getOpenValue: getOpen, setOpenValue: setOpen })
    controller.connect()
    signal.addEventListener('abort', () => controller.disconnect(), { once: true })
  })

  const onNavClick = on<HTMLElement, 'click'>('click', event => {
    const target = event.target as Element | null
    if (!target) return
    const trigger = target.closest<HTMLButtonElement>('.mega-menu-trigger')
    if (trigger && !trigger.disabled) {
      const val = trigger.dataset.value ?? null
      setOpen(getOpen() === val ? null : val)
      return
    }
    const link = target.closest<HTMLAnchorElement>('.mega-menu-top-link, .mega-menu-link, .mega-menu-featured, .mega-menu-footer-link')
    if (link) {
      if (!acceptsSelection(event, link.dataset.disabled === 'true')) return
      setOpen(null)
      const href = link.getAttribute('href')
      if (href) handle.props.onNavigate?.(href, event)
    }
  })

  return () => {
    const props = handle.props
    const openVal = getOpen()
    const mix = props.mix
      ? (Array.isArray(props.mix) ? [bindNav, onNavClick, ...props.mix] : [bindNav, onNavClick, props.mix])
      : [bindNav, onNavClick]

    return (
      <nav class={cls('mega-menu', props.class)} aria-label={props.label ?? i18n().t('navigation.main', 'Main navigation')} mix={mix}>
        <ul class="mega-menu-bar">
          {props.items.map(item => {
            const disabled = Boolean(item.disabled)
            if (!megaMenuHasPanel(item)) {
              const href = resolveMegaMenuHref(item.href, disabled)
              return (
                <li key={item.value} class="mega-menu-item">
                  <a
                    class="mega-menu-top-link"
                    href={href}
                    data-value={item.value}
                    data-active={item.active ? 'true' : undefined}
                    data-disabled={disabled ? 'true' : undefined}
                    aria-current={item.active ? 'page' : undefined}
                    aria-disabled={disabled ? 'true' : undefined}
                    tabIndex={disabled ? -1 : undefined}
                  >
                    {item.label}
                  </a>
                </li>
              )
            }

            const isOpen = openVal === item.value
            const panelId = `${idPrefix}-${item.value}`
            return (
              <li key={item.value} class="mega-menu-item">
                <button
                  type="button"
                  class="mega-menu-trigger"
                  data-value={item.value}
                  data-active={item.active ? 'true' : undefined}
                  data-disabled={disabled ? 'true' : undefined}
                  aria-expanded={isOpen ? 'true' : 'false'}
                  aria-controls={panelId}
                  disabled={disabled}
                >
                  {item.label}
                  <svg class="mega-menu-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </button>
                <div id={panelId} class="mega-menu-panel" data-value={item.value} hidden={!isOpen}>
                  <div class="mega-menu-grid">
                    {(item.columns ?? []).map((col, ci) => (
                      <section key={col.heading ?? ci} class="mega-menu-column">
                        {col.heading && <p class="mega-menu-column-heading">{col.heading}</p>}
                        <ul class="mega-menu-links">
                          {col.links.map((link, li) => (
                            <li key={`${link.label}-${li}`}>
                              <a
                                class="mega-menu-link"
                                href={resolveMegaMenuHref(link.href, link.disabled)}
                                data-disabled={link.disabled ? 'true' : undefined}
                                aria-disabled={link.disabled ? 'true' : undefined}
                                tabIndex={link.disabled ? -1 : undefined}
                              >
                                <span class="mega-menu-link-title">
                                  {link.label}
                                  {link.badge && <span class="mega-menu-link-badge">{link.badge}</span>}
                                </span>
                                {link.description && <span class="mega-menu-link-desc">{link.description}</span>}
                              </a>
                            </li>
                          ))}
                        </ul>
                      </section>
                    ))}
                    {item.featured && (
                      <a class="mega-menu-featured" href={resolveMegaMenuHref(item.featured.href)}>
                        <span class="mega-menu-featured-title">{item.featured.title}</span>
                        {item.featured.description && <span class="mega-menu-featured-desc">{item.featured.description}</span>}
                        {item.featured.cta && <span class="mega-menu-featured-cta">{item.featured.cta}</span>}
                      </a>
                    )}
                  </div>
                  {item.footerLinks && item.footerLinks.length > 0 && (
                    <div class="mega-menu-footer">
                      {item.footerLinks.map((fl, i) => (
                        <a
                          key={`${fl.label}-${i}`}
                          class="mega-menu-footer-link"
                          href={resolveMegaMenuHref(fl.href, fl.disabled)}
                          data-disabled={fl.disabled ? 'true' : undefined}
                          aria-disabled={fl.disabled ? 'true' : undefined}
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
}
