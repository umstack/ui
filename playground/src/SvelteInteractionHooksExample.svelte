<script lang="ts">
  import {
    useDrag,
    useFocusTrap,
    useLongPress,
    usePageDrop,
    usePasteImage,
    usePresence,
    useRovingFocus,
    useRowSelection,
    useScrollLock,
    useSwipe,
    useVisualViewport,
  } from '@umstack/svelte/hooks'
  import { interactionHooksCopy } from './interaction-hooks-copy'

  const frameStyle = 'border:1px dashed var(--um-default-300,#d4d4d8);border-radius:var(--um-radius-medium,8px);padding:0.75rem'
  const tileStyle = 'padding:0.5rem 0.75rem;border:1px solid var(--um-default-200,#e4e4e7);border-radius:var(--um-radius-medium,8px)'
  const t = interactionHooksCopy()

  let root = $state<HTMLDivElement>()
  let status = $state(t.ready)
  let trapActive = $state(false)
  let scrollLocked = $state(false)
  let noticeOpen = $state(false)
  let place = $state({ x: 0, y: 0 })

  const selection = useRowSelection({ keys: t.subjects, disabledKeys: [t.closedSubject] })
  const roving = useRovingFocus()
  const trap = useFocusTrap(undefined, () => ({ active: trapActive, onEscape: () => { trapActive = false } }))
  useScrollLock(() => scrollLocked)
  const viewport = useVisualViewport()
  const longPress = useLongPress(undefined, { onLongPress: () => { status = t.archived } })
  const swipe = useSwipe(undefined, {
    axis: 'horizontal',
    onSwipe: ({ direction }) => { status = t.swiped(t.directions[direction]) },
  })
  const drag = useDrag(undefined, {
    label: t.dragName,
    labels: t.dragLabels,
    onEnd: ({ delta }) => {
      place = { x: place.x + delta.x, y: place.y + delta.y }
      status = t.dropped(delta)
    },
  })
  const offset = $derived($drag.dragging ? $drag.delta : { x: 0, y: 0 })
  // The page around this demo takes files too, so this one listens on its own element.
  const pageDrop = usePageDrop(() => ({
    target: root,
    disabled: !root,
    accept: 'image/*,.pdf',
    onDrop: (files) => { status = t.filesDropped(files) },
  }))
  usePasteImage(() => ({
    target: root,
    disabled: !root,
    onPaste: (files) => { status = t.filesPasted(files) },
  }))
  const presence = usePresence(() => noticeOpen)
</script>

<div bind:this={root} style="display:grid;gap:0.75rem;max-inline-size:32rem;margin-block-start:1rem;padding-block-start:1rem;border-block-start:1px solid var(--um-default-200,#e4e4e7)">
  <div role="group" aria-label={t.subjectsLabel} style="display:flex;gap:0.375rem;flex-wrap:wrap;align-items:center">
    <button type="button" onclick={() => selection.toggleAll()}>{t.selectAll}</button>
    {#each t.subjects as key (key)}
      <button
        type="button"
        disabled={selection.isDisabled(key)}
        aria-pressed={selection.isSelected(key)}
        onclick={(event) => selection.toggle(key, { shiftKey: event.shiftKey })}
      >{selection.isSelected(key) ? '✓ ' : ''}{key}</button>
    {/each}
    <span>{t.selected($selection.selectedCount)}</span>
  </div>
  <div role="toolbar" aria-label={t.toolbar} style="display:flex;gap:0.375rem" {@attach roving.attach}>
    <button type="button">{t.bold}</button>
    <button type="button" disabled>{t.italic}</button>
    <button type="button">{t.code}</button>
  </div>
  <div style={`${frameStyle};display:flex;gap:0.5rem;flex-wrap:wrap`} {@attach trap.attach}>
    <button type="button" onclick={() => { trapActive = !trapActive }}>{trapActive ? t.trapOff : t.trapOn}</button>
    <button type="button" onclick={() => { scrollLocked = !scrollLocked }}>{scrollLocked ? t.lockOff : t.lockOn}</button>
    <button type="button" {@attach longPress.attach}>{$longPress ? t.holding : t.hold}</button>
    <button type="button" style:translate={`${place.x + offset.x}px ${place.y + offset.y}px`} {@attach drag.attach}>{t.dragCard}</button>
  </div>
  <div style={frameStyle} {@attach swipe.attach}>{t.swipe}</div>
  <div style={frameStyle}>{$pageDrop ? t.filesOver : t.filesHint}</div>
  <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap">
    <button type="button" onclick={() => { noticeOpen = !noticeOpen }}>{noticeOpen ? t.noticeHide : t.noticeShow}</button>
    {#if $presence.present}
      <div
        data-state={$presence.state}
        style={`${tileStyle};animation:var(--um-animation-appearance-${$presence.state === 'closing' ? 'out' : 'in'})`}
        {@attach presence.attach}
      >{t.notice}</div>
    {/if}
  </div>
  <span>{t.viewport($viewport.width, $viewport.height)}</span>
  <output aria-live="polite">{status}</output>
</div>
