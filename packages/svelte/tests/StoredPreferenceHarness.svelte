<script lang="ts">
  import { useStoredPreference } from '../src/hooks.js'

  interface Props {
    mode: 'sync' | 'damaged' | 'stability'
    onSeen?: (value: { columns: number }) => void
  }

  let { mode, onSeen }: Props = $props()

  let tick = $state(0)
  let draft = $state({ columns: 2 })

  const counterOptions = {
    defaultValue: 0,
    parse: (raw: string) => {
      const n = Number(raw)
      if (!Number.isFinite(n)) throw new Error('bad number')
      return n
    },
    serialize: (value: number) => String(value),
  }

  const counterA = useStoredPreference('counter-pref', counterOptions)
  const counterB = useStoredPreference('counter-pref', counterOptions)

  const theme = useStoredPreference<'light' | 'dark'>('theme-pref', {
    defaultValue: 'light',
    parse: (raw: string) => {
      if (raw === 'light' || raw === 'dark') return raw
      throw new Error('invalid theme')
    },
    serialize: (v) => v,
  })

  const layout = useStoredPreference<{ columns: number }>('layout-pref', () => ({
    defaultValue: { columns: 1 },
    // Inline parse on reactive getter must not re-parse unchanged stored text.
    parse: (raw: string) => JSON.parse(raw) as { columns: number },
  }))

  $effect(() => {
    if (mode === 'stability') {
      onSeen?.(layout.value)
    }
  })

  export function bumpTick() {
    tick += 1
  }

  export function getLayoutValue() {
    return layout.value
  }

  export function editDraftAndSave(columns: number) {
    draft.columns = columns
    layout.set(draft)
  }

  export function editStoreInPlace(columns: number) {
    $layout.columns = columns
  }
</script>

{#if mode === 'sync'}
  <div>
    <output data-label="a">{$counterA}</output>
    <button
      type="button"
      data-inc="a"
      onclick={() => {
        counterA.update((prev) => prev + 1)
        counterA.update((prev) => prev + 1)
      }}
    >
      +2
    </button>
    <output data-label="b">{$counterB}</output>
  </div>
{:else if mode === 'damaged'}
  <button
    type="button"
    onclick={() => theme.update((prev) => (prev === 'light' ? 'dark' : 'light'))}
  >
    {$theme}
  </button>
{:else if mode === 'stability'}
  <output>{tick}:{layout.value.columns}</output>
{/if}
