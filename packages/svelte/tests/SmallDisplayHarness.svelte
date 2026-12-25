<script lang="ts">
  import { RelativeTime } from '../src/relative-time.js'
  import { Countdown } from '../src/countdown.js'
  import { CountUp } from '../src/count-up.js'
  import { Meter } from '../src/meter.js'
  import { StatusDot } from '../src/status-dot.js'
  import { ReactionBar } from '../src/reaction-bar.js'
  import { ResultPage, ErrorPage } from '../src/result-page.js'
  import { SettingsList } from '../src/settings-list.js'
  import { Watermark } from '../src/watermark.js'

  let { kind, props: initial }: { kind: string; props: Record<string, any> } = $props()
  let current = $state<Record<string, any>>({})

  $effect.pre(() => {
    current = { ...initial }
  })

  export function update(next: Record<string, any>) {
    current = { ...current, ...next }
  }
</script>

{#if kind === 'relativeTime'}
  <RelativeTime {...current as any} />
{:else if kind === 'countdown'}
  <Countdown {...current as any} />
{:else if kind === 'countUp'}
  <CountUp {...current as any} />
{:else if kind === 'meter'}
  <Meter {...current as any} />
{:else if kind === 'statusDot'}
  <StatusDot {...current as any} />
{:else if kind === 'reactionBar'}
  <ReactionBar {...current as any} />
{:else if kind === 'resultPage'}
  <ResultPage {...current as any}>
    {#if current.actionText}<button type="button">{current.actionText}</button>{/if}
  </ResultPage>
{:else if kind === 'errorPage'}
  <ErrorPage {...current as any}>
    {#if current.actionText}<button type="button">{current.actionText}</button>{/if}
  </ErrorPage>
{:else if kind === 'settingsList'}
  {#if current.wrapInForm}
    <form><SettingsList {...current as any} /></form>
  {:else}
    <SettingsList {...current as any} />
  {/if}
{:else if kind === 'watermark'}
  <Watermark {...current as any}>
    {#if current.contentText}<p>{current.contentText}</p>{/if}
  </Watermark>
{/if}
