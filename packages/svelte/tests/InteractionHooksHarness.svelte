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
  } from '../src/hooks.js'

  let rows = $state(['a', 'b', 'c', 'd'])
  let locks = $state(['c'])
  let trapActive = $state(false)
  let trapLoose = $state(false)
  let holdMounted = $state(true)
  let locked = $state(false)
  let longPressCount = $state(0)
  let dropped = $state<string[]>([])
  let pasted = $state<string[]>([])
  let open = $state(false)

  const selection = useRowSelection(() => ({ keys: rows, disabledKeys: locks }))
  const roving = useRovingFocus()
  const trap = useFocusTrap(undefined, () => ({
    active: trapActive,
    allowOutsideFocus: trapLoose,
    onEscape: () => { trapActive = false },
  }))
  useScrollLock(() => locked)
  const viewport = useVisualViewport()
  const longPress = useLongPress(undefined, {
    delay: 300,
    onLongPress: () => { longPressCount += 1 },
  })
  const swipe = useSwipe(undefined, { axis: 'horizontal', threshold: 40 })
  const drag = useDrag(undefined, { keyboardStep: 10, label: 'Task card' })
  const pageDrop = usePageDrop({
    accept: 'image/*',
    onDrop: (files) => { dropped = files.map(f => f.name) },
  })
  usePasteImage({
    onPaste: (files) => { pasted = files.map(f => f.name) },
  })
  const presence = usePresence(() => open)
  const isPresent = presence.present
  const presenceState = presence.state
</script>

<div>
  <button type="button" data-ihook="row-all" onclick={() => selection.toggleAll()}>All</button>
  <button type="button" data-ihook="row-shrink" onclick={() => { rows = ['a', 'd'] }}>Shrink</button>
  <button type="button" data-ihook="row-lock" onclick={() => { locks.push('b') }}>Lock b</button>
  {#each rows as key (key)}
    <button
      type="button"
      data-ihook={`row-${key}`}
      data-flags={`${selection.isSelected(key) ? 'selected' : ''}${selection.isDisabled(key) ? 'disabled' : ''}`}
      onclick={(event) => selection.toggle(key, { shiftKey: event.shiftKey })}
    >
      {key}
    </button>
  {/each}
  <output data-ihook="row-state">{`${$selection.selectAllState}:${$selection.selectedCount}:${$selection.selectedKeys.join(',')}`}</output>

  <div data-ihook="roving" {@attach roving.attach}>
    <button type="button" data-ihook="roving-item">One</button>
    <button type="button" data-ihook="roving-item" disabled>Two</button>
    <button type="button" data-ihook="roving-item">Three</button>
  </div>
  <button type="button" data-ihook="trap-toggle" onclick={() => { trapActive = !trapActive }}>Trap</button>
  <button type="button" data-ihook="trap-option" onclick={() => { trapLoose = !trapLoose }}>Loose</button>
  <div data-ihook="trap-box" {@attach trap.attach}>
    <button type="button" data-ihook="trap-first">First</button>
    <button type="button" data-ihook="trap-last">Last</button>
  </div>

  <button type="button" data-ihook="lock-toggle" onclick={() => { locked = !locked }}>Lock</button>
  <output data-ihook="viewport-state">{`${$viewport.keyboardOpen}:${$viewport.keyboardInset}`}</output>

  <button type="button" data-ihook="longpress-mount" onclick={() => { holdMounted = !holdMounted }}>Mount</button>
  {#if holdMounted}
    <button type="button" data-ihook="longpress-btn" {@attach longPress.attach}>Hold</button>
  {/if}
  <output data-ihook="longpress-count">{String(longPressCount)}</output>

  <div data-ihook="swipe-area" {@attach swipe.attach}>Swipe</div>
  <output data-ihook="swipe-dir">{$swipe.direction ?? 'none'}</output>

  <button type="button" data-ihook="drag-item" {@attach drag.attach}>Task card</button>
  <output data-ihook="drag-status">{`${$drag.dragging}:${$drag.mode ?? 'none'}:${$drag.delta.x},${$drag.delta.y}`}</output>

  <output data-ihook="drop-state">{`${$pageDrop}:${dropped.join(',')}`}</output>
  <output data-ihook="paste-state">{pasted.join(',')}</output>

  <button type="button" data-ihook="presence-toggle" onclick={() => { open = !open }}>Toggle panel</button>
  <output data-ihook="presence-state">{`${$isPresent}:${$presenceState}`}</output>
  {#if $isPresent}
    <div data-ihook="presence-box" data-state={$presenceState} {@attach presence.attach}>Panel</div>
  {/if}
</div>
