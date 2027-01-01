import '@umstack/core/css/mega-menu'
import { createSignal, createUniqueId, For, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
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

export interface MegaMenuProps extends MegaMenuOptions, Omit<JSX.HTMLAttributes<HTMLElement>, 'children' | 'class'> {
  class?: string
}

export function MegaMenu(props: MegaMenuProps) {
  const i18n = useI18n()
  const rest = omit(props, 'items', 'label', 'openValue', 'defaultOpenValue', 'onOpenValueChange', 'onNavigate', 'class', 'aria-label')
  const baseId = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-mega-menu`
  const [internalOpen, setInternalOpen] = createSignal<string | null>(untrack(() => props.defaultOpenValue ?? null))
  const resolvedOpen = () => (props.openValue !== undefined ? props.openValue : internalOpen())
  let navEl: HTMLElement | undefined

  const setOpen = (next: string | null) => {
    if (untrack(resolvedOpen) === next) return
    if (untrack(() => props.openValue) === undefined) setInternalOpen(next)
    untrack(() => props.onOpenValueChange)?.(next)
  }

  onSettled(() => {
    if (!navEl) return
    const controller = new MegaMenuController({
      root: navEl,
      getOpenValue: () => untrack(resolvedOpen),
      setOpenValue: setOpen,
    })
    controller.connect()
    return () => controller.disconnect()
  })

  const onLinkClick = (href: string | undefined, disabled: boolean | undefined, event: MouseEvent) => {
    if (!acceptsSelection(event, disabled)) return
    setOpen(null)
    if (href) untrack(() => props.onNavigate)?.(href, event)
  }

  return (
    <nav {...rest} ref={el => { navEl = el }} class={cls('mega-menu', props.class)} aria-label={props['aria-label'] ?? props.label ?? i18n().t('navigation.main', 'Main navigation')}>
      <ul class="mega-menu-bar">
        <For each={props.items}>{item => {
          const isOpen = () => resolvedOpen() === item.value
          const disabled = () => Boolean(item.disabled)
          return (
            <li class="mega-menu-item">
              <Show
                when={megaMenuHasPanel(item)}
                fallback={
                  <a
                    class="mega-menu-top-link"
                    href={resolveMegaMenuHref(item.href, disabled())}
                    data-value={item.value}
                    data-active={item.active ? 'true' : undefined}
                    data-disabled={disabled() ? 'true' : undefined}
                    aria-current={item.active ? 'page' : undefined}
                    aria-disabled={disabled() ? 'true' : undefined}
                    tabindex={disabled() ? -1 : undefined}
                    onClick={e => onLinkClick(resolveMegaMenuHref(item.href, disabled()), disabled(), e)}
                  >{item.label}</a>
                }
              >
                <button
                  type="button"
                  class="mega-menu-trigger"
                  data-value={item.value}
                  data-active={item.active ? 'true' : undefined}
                  data-disabled={disabled() ? 'true' : undefined}
                  aria-expanded={isOpen() ? 'true' : 'false'}
                  aria-controls={`${baseId}-${item.value}`}
                  disabled={disabled()}
                  onClick={() => { if (!disabled()) setOpen(isOpen() ? null : item.value) }}
                >
                  {item.label}
                  <svg class="mega-menu-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </button>
                <div id={`${baseId}-${item.value}`} class="mega-menu-panel" data-value={item.value} hidden={!isOpen()}>
                  <div class="mega-menu-grid">
                    <For each={item.columns ?? []}>{col => (
                      <section class="mega-menu-column">
                        <Show when={col.heading}>
                          <p class="mega-menu-column-heading">{col.heading}</p>
                        </Show>
                        <ul class="mega-menu-links">
                          <For each={col.links}>{link => (
                            <li>
                              <a
                                class="mega-menu-link"
                                href={resolveMegaMenuHref(link.href, link.disabled)}
                                data-disabled={link.disabled ? 'true' : undefined}
                                aria-disabled={link.disabled ? 'true' : undefined}
                                tabindex={link.disabled ? -1 : undefined}
                                onClick={e => onLinkClick(resolveMegaMenuHref(link.href, link.disabled), link.disabled, e)}
                              >
                                <span class="mega-menu-link-title">
                                  {link.label}
                                  <Show when={link.badge}><span class="mega-menu-link-badge">{link.badge}</span></Show>
                                </span>
                                <Show when={link.description}><span class="mega-menu-link-desc">{link.description}</span></Show>
                              </a>
                            </li>
                          )}</For>
                        </ul>
                      </section>
                    )}</For>
                    <Show when={item.featured}>
                      <a
                        class="mega-menu-featured"
                        href={resolveMegaMenuHref(item.featured!.href)}
                        onClick={e => onLinkClick(resolveMegaMenuHref(item.featured!.href), false, e)}
                      >
                        <span class="mega-menu-featured-title">{item.featured!.title}</span>
                        <Show when={item.featured!.description}><span class="mega-menu-featured-desc">{item.featured!.description}</span></Show>
                        <Show when={item.featured!.cta}><span class="mega-menu-featured-cta">{item.featured!.cta}</span></Show>
                      </a>
                    </Show>
                  </div>
                  <Show when={(item.footerLinks?.length ?? 0) > 0}>
                    <div class="mega-menu-footer">
                      <For each={item.footerLinks ?? []}>{fl => (
                        <a
                          class="mega-menu-footer-link"
                          href={resolveMegaMenuHref(fl.href, fl.disabled)}
                          data-disabled={fl.disabled ? 'true' : undefined}
                          aria-disabled={fl.disabled ? 'true' : undefined}
                          onClick={e => onLinkClick(resolveMegaMenuHref(fl.href, fl.disabled), fl.disabled, e)}
                        >
                          {fl.label}
                        </a>
                      )}</For>
                    </div>
                  </Show>
                </div>
              </Show>
            </li>
          )
        }}</For>
      </ul>
    </nav>
  )
}
