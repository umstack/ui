<script lang="ts">
  import { Button } from '@umstack/svelte/button'
  import { Card, CardBody } from '@umstack/svelte/card'
  import { Chip } from '@umstack/svelte/chip'
  import { EmptyState } from '@umstack/svelte/empty-state'
  import { Select } from '@umstack/svelte/select'
  import { Textarea } from '@umstack/svelte/textarea'
  import ScreenFrame from '../ScreenFrame.svelte'
  import { focusAfterUpdate, formatDate, nextLevel, type ScreenProps } from '../screen'
  import { approvalColors, approvalsCount, approvalsTexts, decideApproval, filterApprovals, loadApprovals, selectApproval, selectedApproval, startApprovals, visibleApprovals, writeApprovalNote, type ApprovalRequest, type ApprovalsState, type Decision } from './approvals'

  let { locale = 'en', headingLevel = 1, load = loadApprovals }: ScreenProps<ApprovalRequest[]> = $props()

  let root = $state<HTMLElement>()
  let approvals = $state.raw(startApprovals())
  const texts = $derived(approvalsTexts[locale])
  const level = $derived(nextLevel(headingLevel))
  const requests = $derived(visibleApprovals(approvals))
  const request = $derived(selectedApproval(approvals))

  function show(next: ApprovalsState) {
    approvals = next
    focusAfterUpdate(() => root, next.error ? 'textarea' : '[data-focus]')
  }
  function decide(decision: Decision) {
    show(decideApproval(approvals, decision, locale))
  }
</script>

<ScreenFrame {...texts} message={approvals.message} {locale} {headingLevel} {load} onData={data => { approvals = startApprovals(data) }}>
  <div bind:this={root} class="screen-stack">
    <div class="screen-row screen-row-end">
      <Select label={texts.filter} options={texts.filters} value={approvals.filter} onSelectionChange={filter => { approvals = filterApprovals(approvals, filter) }} />
      <p class="screen-text">{approvalsCount(approvals, locale)}</p>
    </div>
    {#if requests.length === 0}
      <div class="screen-stack">
        <svelte:element this={`h${level}`} class="screen-heading" tabindex="-1" data-focus>{approvals.filter === 'pending' ? texts.clearTitle : texts.noneTitle}</svelte:element>
        <EmptyState title={approvals.filter === 'pending' ? texts.clearText : texts.noneText} headingLevel={nextLevel(level)}>
          {#snippet action()}<Button onclick={() => show(filterApprovals(approvals, 'all'))}>{texts.showAll}</Button>{/snippet}
        </EmptyState>
      </div>
    {:else}
      <div class="screen-split">
        <ul class="screen-list" aria-label={texts.list}>
          {#each requests as item (item.id)}
            <li>
              <button type="button" class="screen-choice" aria-current={item.id === request?.id} onclick={() => show(selectApproval(approvals, item.id))}>
                <span>{item.title}</span>
                <span class="screen-text">{item.author}</span>
                <Chip size="sm" variant="flat" color={approvalColors[item.status]}>{texts.statuses[item.status]}</Chip>
              </button>
            </li>
          {/each}
        </ul>
        {#if request}
          <Card>
            <CardBody>
              <div class="screen-stack">
                <svelte:element this={`h${level}`} class="screen-heading" tabindex="-1" data-focus>{request.title}</svelte:element>
                <p class="screen-text">{texts.from}: {request.author}. {texts.sent}: {formatDate(locale, request.date, true)}</p>
                <p>{request.text}</p>
                {#if request.status === 'pending'}
                  <Textarea label={texts.note} labelPlacement="outside" description={texts.noteHint} errorMessage={approvals.error} bind:value={() => approvals.note, (note = '') => { approvals = writeApprovalNote(approvals, note) }} />
                  <div class="screen-row">
                    <Button color="success" onclick={() => decide('approved')}>{texts.approve}</Button>
                    <Button onclick={() => decide('changes')}>{texts.changes}</Button>
                    <Button color="danger" variant="light" onclick={() => decide('rejected')}>{texts.reject}</Button>
                  </div>
                {:else}
                  <p>{texts.statuses[request.status]}{request.note && `: ${request.note}`}</p>
                {/if}
              </div>
            </CardBody>
          </Card>
        {/if}
      </div>
    {/if}
  </div>
</ScreenFrame>
