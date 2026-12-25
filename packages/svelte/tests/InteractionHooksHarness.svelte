<script lang="ts">
  import { useDrag, useFocusTrap, usePresence, useRovingFocus } from '../src/hooks.js'

  let trapActive = $state(false)
  let open = $state(false)

  const roving = useRovingFocus()
  const trap = useFocusTrap(undefined, () => ({
    active: trapActive,
    onEscape: () => { trapActive = false },
  }))
  const drag = useDrag(undefined, { keyboardStep: 10, label: 'Task card' })
  const presence = usePresence(() => open)
  const isPresent = presence.present
  const presenceState = presence.state
</script>

<div>
  <div data-ihook="roving" {@attach roving.attach}>
    <button type="button" data-ihook="roving-item">One</button>
    <button type="button" data-ihook="roving-item" disabled>Two</button>
    <button type="button" data-ihook="roving-item">Three</button>
  </div>
  <button type="button" data-ihook="trap-toggle" onclick={() => { trapActive = !trapActive }}>Trap</button>
  <div data-ihook="trap-box" {@attach trap.attach}>
    <button type="button" data-ihook="trap-first">First</button>
    <button type="button" data-ihook="trap-last">Last</button>
  </div>
  <button type="button" data-ihook="drag-item" {@attach drag.attach}>Task card</button>
  <output data-ihook="drag-status">{`${$drag.dragging}:${$drag.mode ?? 'none'}:${$drag.delta.x},${$drag.delta.y}`}</output>
  <button type="button" data-ihook="presence-toggle" onclick={() => { open = !open }}>Toggle panel</button>
  <output data-ihook="presence-state">{`${$isPresent}:${$presenceState}`}</output>
  {#if $isPresent}
    <div
      data-ihook="presence-box"
      data-state={$presenceState}
      style="animation-name: um-appearance-out; animation-duration: 150ms"
      {@attach presence.attach}
    >
      Panel
    </div>
  {/if}
</div>
