<script lang="ts">
  import '@umstack/core/css/split-tabs'
  import { untrack } from 'svelte'
  import {
    cls,
    observeSplitTabsMode,
    splitTabsFocusedSide,
    splitTabsNextSide,
    splitTabsPreset,
    splitTabsStyle,
    type SplitSide,
    type SplitTabsMode,
  } from '@umstack/core'
  import { useI18n } from './i18n.svelte.js'
  import type { SplitTabsProps } from './split-tabs.js'

  let {
    startLabel,
    endLabel,
    label,
    breakpoint,
    ratio,
    gap,
    activeSide,
    defaultActiveSide = 'start',
    onActiveSideChange,
    onModeChange,
    start,
    end,
    class: className,
    style,
    ...rest
  }: SplitTabsProps = $props()

  const uid = $props.id()
  let rootEl: HTMLDivElement | undefined = $state()
  const i18n = useI18n(() => rootEl)
  let startTabEl: HTMLButtonElement | undefined = $state()
  let endTabEl: HTMLButtonElement | undefined = $state()

  let uncontrolledSide = $state<SplitSide>(untrack(() => defaultActiveSide))
  let mode = $state<SplitTabsMode | undefined>(undefined)

  const currentSide = $derived(activeSide ?? uncontrolledSide)
  const startSelected = $derived(currentSide === 'start')
  const isTabs = $derived(mode === 'tabs')
  const mergedStyle = $derived.by(() => {
    const vars = splitTabsStyle({ ratio, gap })
    const parts: string[] = []
    for (const [k, v] of Object.entries(vars)) {
      if (v !== undefined) parts.push(`${k}: ${v}`)
    }
    if (style) parts.push(style)
    return parts.length ? parts.join('; ') : undefined
  })

  $effect(() => {
    const el = rootEl
    if (!el) return
    void breakpoint
    return untrack(() => observeSplitTabsMode(
      el,
      () => breakpoint,
      nextMode => {
        const focused = nextMode === 'tabs' ? splitTabsFocusedSide(el) : undefined
        if (focused) selectSide(focused)
        mode = nextMode
        onModeChange?.(nextMode)
      },
    ))
  })

  function selectSide(next: SplitSide, focusTab = false) {
    const prev = currentSide
    if (activeSide === undefined) uncontrolledSide = next
    if (focusTab) (next === 'start' ? startTabEl : endTabEl)?.focus()
    if (next !== prev) onActiveSideChange?.(next)
  }

  function handleKeyDown(event: KeyboardEvent) {
    const next = splitTabsNextSide(currentSide, event, event.currentTarget as Element)
    if (!next) return
    event.preventDefault()
    selectSide(next, true)
  }
</script>

<div
  bind:this={rootEl}
  {...rest}
  class={cls('split-tabs', className as string | undefined)}
  data-breakpoint={splitTabsPreset(breakpoint)}
  data-mode={mode}
  style={mergedStyle}
>
  <div class="split-tabs-tablist" role="tablist" tabindex="-1" aria-label={label ?? i18n.t('splitTabs.label', 'Panels')} onkeydown={handleKeyDown}>
    <button
      bind:this={startTabEl}
      id={`${uid}-tab-start`}
      type="button"
      role="tab"
      class="split-tabs-tab"
      aria-selected={startSelected}
      aria-controls={`${uid}-panel-start`}
      tabindex={startSelected ? 0 : -1}
      onclick={() => selectSide('start')}
    >
      {startLabel}
    </button>
    <button
      bind:this={endTabEl}
      id={`${uid}-tab-end`}
      type="button"
      role="tab"
      class="split-tabs-tab"
      aria-selected={!startSelected}
      aria-controls={`${uid}-panel-end`}
      tabindex={startSelected ? -1 : 0}
      onclick={() => selectSide('end')}
    >
      {endLabel}
    </button>
  </div>
  <div class="split-tabs-panels">
    <section
      id={`${uid}-panel-start`}
      class="split-tabs-panel"
      data-side="start"
      data-inactive={startSelected ? undefined : 'true'}
      role={isTabs ? 'tabpanel' : 'region'}
      aria-labelledby={isTabs ? `${uid}-tab-start` : undefined}
      aria-label={isTabs ? undefined : startLabel}
      hidden={isTabs && !startSelected}
    >
      {@render start?.()}
    </section>
    <section
      id={`${uid}-panel-end`}
      class="split-tabs-panel"
      data-side="end"
      data-inactive={startSelected ? 'true' : undefined}
      role={isTabs ? 'tabpanel' : 'region'}
      aria-labelledby={isTabs ? `${uid}-tab-end` : undefined}
      aria-label={isTabs ? undefined : endLabel}
      hidden={isTabs && startSelected}
    >
      {@render end?.()}
    </section>
  </div>
</div>
