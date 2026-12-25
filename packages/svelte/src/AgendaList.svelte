<script lang="ts">
  import '@umstack/core/css/agenda-list'
  import { onMount, untrack } from 'svelte'
  import { AgendaListController } from '@umstack/core'
  import type { AgendaListOptions } from '@umstack/core'
  import type { AgendaListProps } from './agenda-list.js'
  import { useI18n } from './i18n.svelte.js'

  let {
    events, startDate, endDate, showEmptyDays, today, locale, timeZone,
    headingLevel, label, readOnly, onSelectEvent, onEventMove, labels, i18n,
    class: className, 'aria-label': ariaLabel, ...rest
  }: AgendaListProps = $props()

  let root: HTMLElement | undefined = $state()
  const contextI18n = useI18n(() => root)
  let controller: AgendaListController | undefined
  const options: AgendaListOptions = $derived({
    events, startDate, endDate, showEmptyDays, today, locale, timeZone,
    headingLevel, label, readOnly, onSelectEvent, onEventMove, labels, i18n: i18n ?? contextI18n.current,
  })

  // The controller fills the element and takes over what the server sent, so it is written only once.
  const html = untrack(() => AgendaListController.html(options))

  onMount(() => {
    controller = new AgendaListController(root!, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<!-- The reader can be in another time zone than the server. -->
<!-- svelte-ignore hydration_html_changed -->
<section aria-label={ariaLabel ?? label} {...rest} bind:this={root} class={['agenda-list', className]}>{@html html}</section>
