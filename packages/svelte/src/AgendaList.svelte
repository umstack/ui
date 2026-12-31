<script lang="ts">
  import '@umstack/core/css/agenda-list'
  import { AgendaListController } from '@umstack/core'
  import type { AgendaListOptions } from '@umstack/core'
  import type { AgendaListProps } from './agenda-list.js'
  import { useView } from './use-view.svelte.js'
  import ViewContent from './ViewContent.svelte'

  let {
    events, startDate, endDate, showEmptyDays, today, locale, timeZone,
    headingLevel, label, readOnly, onSelectEvent, onEventMove, labels, i18n,
    class: className, 'aria-label': ariaLabel, ...rest
  }: AgendaListProps = $props()

  let root: HTMLElement
  const options: AgendaListOptions = $derived({
    events, startDate, endDate, showEmptyDays, today, locale, timeZone,
    headingLevel, label, readOnly, onSelectEvent, onEventMove, labels, i18n,
  })
  const view = useView(() => root, () => options, AgendaListController)
</script>

<section aria-label={ariaLabel ?? label} {...rest} {...view.attributes} bind:this={root} class={['agenda-list', className]}><ViewContent nodes={view.children} /></section>
