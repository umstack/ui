<script lang="ts">
  import '@umstack/core/css/mega-menu'
  import { untrack } from 'svelte'
  import { acceptsSelection, cls, MegaMenuController, megaMenuHasPanel, resolveMegaMenuHref } from '@umstack/core'
  import type { MegaMenuProps } from './mega-menu.js'
  import { useI18n } from './i18n.svelte.js'

  let {
    items,
    label: propsLabel,
    openValue,
    defaultOpenValue = null,
    onOpenValueChange,
    onNavigate,
    class: className,
    ...rest
  }: MegaMenuProps = $props()

  const i18n = useI18n()
  const label = $derived(propsLabel ?? i18n.t('navigation.main', 'Main navigation'))
  const baseId = $props.id()
  let internalOpen = $state<string | null>(untrack(() => defaultOpenValue ?? null))
  const resolvedOpen = $derived(openValue !== undefined ? openValue : internalOpen)
  let navEl: HTMLElement | undefined = $state()

  function setOpen(next: string | null) {
    if (resolvedOpen === next) return
    if (openValue === undefined) internalOpen = next
    onOpenValueChange?.(next)
  }

  $effect(() => {
    const nav = navEl
    if (!nav) return
    const controller = new MegaMenuController({
      root: nav,
      getOpenValue: () => untrack(() => resolvedOpen),
      setOpenValue: setOpen,
    })
    untrack(() => controller.connect())
    return () => controller.disconnect()
  })

  function onLinkClick(href: string | undefined, disabled: boolean | undefined, event: MouseEvent) {
    if (!acceptsSelection(event, disabled)) return
    setOpen(null)
    if (href) onNavigate?.(href, event)
  }
</script>

<nav {...rest} bind:this={navEl} class={cls('mega-menu', className as string | undefined)} aria-label={rest['aria-label'] ?? label}>
  <ul class="mega-menu-bar">
    {#each items as item (item.value)}
      <li class="mega-menu-item">
        {#if !megaMenuHasPanel(item)}
          <a
            class="mega-menu-top-link"
            href={resolveMegaMenuHref(item.href, item.disabled)}
            data-value={item.value}
            data-active={item.active ? 'true' : undefined}
            data-disabled={item.disabled ? 'true' : undefined}
            aria-current={item.active ? 'page' : undefined}
            aria-disabled={item.disabled ? 'true' : undefined}
            tabindex={item.disabled ? -1 : undefined}
            onclick={e => onLinkClick(resolveMegaMenuHref(item.href, item.disabled), item.disabled, e)}
          >{item.label}</a>
        {:else}
          <button
            type="button"
            class="mega-menu-trigger"
            data-value={item.value}
            data-active={item.active ? 'true' : undefined}
            data-disabled={item.disabled ? 'true' : undefined}
            aria-expanded={resolvedOpen === item.value}
            aria-controls={`${baseId}-${item.value}`}
            disabled={Boolean(item.disabled)}
            onclick={() => { if (!item.disabled) setOpen(resolvedOpen === item.value ? null : item.value) }}
          >
            {item.label}
            <svg class="mega-menu-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
          <div id={`${baseId}-${item.value}`} class="mega-menu-panel" data-value={item.value} hidden={resolvedOpen !== item.value}>
            <div class="mega-menu-grid">
              {#each item.columns ?? [] as col, ci (col.heading ?? ci)}
                <section class="mega-menu-column">
                  {#if col.heading}<p class="mega-menu-column-heading">{col.heading}</p>{/if}
                  <ul class="mega-menu-links">
                    {#each col.links as link, li (`${link.label}-${li}`)}
                      <li>
                        <a
                          class="mega-menu-link"
                          href={resolveMegaMenuHref(link.href, link.disabled)}
                          data-disabled={link.disabled ? 'true' : undefined}
                          aria-disabled={link.disabled ? 'true' : undefined}
                          tabindex={link.disabled ? -1 : undefined}
                          onclick={e => onLinkClick(resolveMegaMenuHref(link.href, link.disabled), link.disabled, e)}
                        >
                          <span class="mega-menu-link-title">
                            {link.label}{#if link.badge}<span class="mega-menu-link-badge">{link.badge}</span>{/if}
                          </span>
                          {#if link.description}<span class="mega-menu-link-desc">{link.description}</span>{/if}
                        </a>
                      </li>
                    {/each}
                  </ul>
                </section>
              {/each}
              {#if item.featured}
                <a
                  class="mega-menu-featured"
                  href={resolveMegaMenuHref(item.featured.href)}
                  onclick={e => onLinkClick(resolveMegaMenuHref(item.featured?.href), false, e)}
                >
                  <span class="mega-menu-featured-title">{item.featured.title}</span>
                  {#if item.featured.description}<span class="mega-menu-featured-desc">{item.featured.description}</span>{/if}
                  {#if item.featured.cta}<span class="mega-menu-featured-cta">{item.featured.cta}</span>{/if}
                </a>
              {/if}
            </div>
            {#if item.footerLinks && item.footerLinks.length > 0}
              <div class="mega-menu-footer">
                {#each item.footerLinks as fl, i (`${fl.label}-${i}`)}
                  <a
                    class="mega-menu-footer-link"
                    href={resolveMegaMenuHref(fl.href, fl.disabled)}
                    data-disabled={fl.disabled ? 'true' : undefined}
                    aria-disabled={fl.disabled ? 'true' : undefined}
                    onclick={e => onLinkClick(resolveMegaMenuHref(fl.href, fl.disabled), fl.disabled, e)}
                  >{fl.label}</a>
                {/each}
              </div>
            {/if}
          </div>
        {/if}
      </li>
    {/each}
  </ul>
</nav>
