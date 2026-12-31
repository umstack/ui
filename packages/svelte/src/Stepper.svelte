<script lang="ts">
  import { onMount } from 'svelte'
  import type { Snippet } from 'svelte'
  import { cls, bindStepper } from '@umstack/core'
  import type { StepperOptions } from '@umstack/core'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/stepper'
  type Props = StepperOptions & { children?: Snippet; class?: string }
  let p: Props = $props()
  let root: HTMLElement
  let binding: ReturnType<typeof bindStepper> | undefined
  const contextI18n = useI18n(() => root)
  const resolvedI18n = $derived(p.i18n ?? contextI18n.current)
  onMount(() => {
    binding = bindStepper(root, () => ({ ...p, i18n: resolvedI18n }))
    return () => binding?.dispose()
  })
  $effect(() => {
    p.activeStep
    p.disabled
    p.error
    p.orientation
    resolvedI18n
    binding?.sync()
  })
</script>

<nav
  bind:this={root}
  class={cls('stepper', p.class)}
  aria-label={p.label ?? resolvedI18n.t('stepper.label', 'Progress')}
  data-orientation={p.orientation}
  data-disabled={p.disabled || undefined}
  data-disable-animation={p.disableAnimation ? '' : undefined}
>
  <ol class="stepper-list">{@render p.children?.()}</ol>
</nav>
