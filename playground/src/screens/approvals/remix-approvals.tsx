/** @jsxImportSource @remix-run/component */
import { on, ref, type Handle } from '@remix-run/component'
import { Button } from '@umstack/remix/button'
import { Card, CardBody } from '@umstack/remix/card'
import { Chip } from '@umstack/remix/chip'
import { EmptyState } from '@umstack/remix/empty-state'
import { Select } from '@umstack/remix/select'
import { Textarea } from '@umstack/remix/textarea'
import { ScreenFrame, ScreenHeading } from '../remix-screen'
import { focusAfterUpdate, formatDate, nextLevel, type ScreenProps } from '../screen'
import { approvalColors, approvalsCount, approvalsTexts, decideApproval, filterApprovals, loadApprovals, selectApproval, selectedApproval, startApprovals, visibleApprovals, writeApprovalNote, type ApprovalRequest, type ApprovalsState, type Decision } from './approvals'

export function ApprovalsScreen(handle: Handle<ScreenProps<ApprovalRequest[]>>) {
  let root: HTMLElement | undefined
  let state = startApprovals()
  const setState = (next: ApprovalsState) => {
    state = next
    void handle.update()
  }
  const show = (next: ApprovalsState) => {
    setState(next)
    focusAfterUpdate(() => root, next.error ? 'textarea' : '[data-focus]')
  }

  return () => {
    const { locale = 'en', headingLevel = 1, load = loadApprovals } = handle.props
    const texts = approvalsTexts[locale]
    const level = nextLevel(headingLevel)
    const requests = visibleApprovals(state)
    const request = selectedApproval(state)
    const decide = (decision: Decision) => on<HTMLElement, 'click'>('click', () => show(decideApproval(state, decision, locale)))
    return (
      <ScreenFrame {...texts} message={state.message} locale={locale} headingLevel={headingLevel} load={load} onData={(data: ApprovalRequest[]) => setState(startApprovals(data))}>
        <div class="screen-stack" mix={ref((node: HTMLElement) => { root = node })}>
          <div class="screen-row screen-row-end">
            <Select setup={{ labelPlacement: 'outside' }} label={texts.filter} options={texts.filters} value={state.filter} onSelectionChange={(filter: string) => setState(filterApprovals(state, filter))} />
            <p class="screen-text">{approvalsCount(state, locale)}</p>
          </div>
          {requests.length === 0 ? (
            <div class="screen-stack">
              <ScreenHeading level={level} focusTarget>{state.filter === 'pending' ? texts.clearTitle : texts.noneTitle}</ScreenHeading>
              <EmptyState
                setup={{ headingLevel: nextLevel(level) }}
                title={state.filter === 'pending' ? texts.clearText : texts.noneText}
                action={<Button mix={on('click', () => show(filterApprovals(state, 'all')))}>{texts.showAll}</Button>}
              />
            </div>
          ) : (
            <div class="screen-split">
              <ul class="screen-list" aria-label={texts.list}>
                {requests.map(item => (
                  <li key={item.id}>
                    <button type="button" class="screen-choice" aria-current={item.id === request?.id ? 'true' : 'false'} mix={on('click', () => show(selectApproval(state, item.id)))}>
                      <span>{item.title}</span>
                      <span class="screen-text">{item.author}</span>
                      {/* Colours are read once, so a new state needs a new chip. */}
                      <Chip key={item.status} setup={{ size: 'sm', variant: 'flat', color: approvalColors[item.status] }}>{texts.statuses[item.status]}</Chip>
                    </button>
                  </li>
                ))}
              </ul>
              {request ? (
                <Card key={request.id}>
                  <CardBody>
                    <div class="screen-stack">
                      <ScreenHeading level={level} focusTarget>{request.title}</ScreenHeading>
                      <p class="screen-text">{texts.from}: {request.author}. {texts.sent}: {formatDate(locale, request.date, true)}</p>
                      <p>{request.text}</p>
                      {request.status === 'pending' ? (
                        <div class="screen-stack">
                          <Textarea setup={{ labelPlacement: 'outside' }} label={texts.note} description={texts.noteHint} value={state.note} errorMessage={state.error} onValueChange={(note: string) => setState(writeApprovalNote(state, note))} />
                          <div class="screen-row">
                            <Button setup={{ color: 'success' }} mix={decide('approved')}>{texts.approve}</Button>
                            <Button mix={decide('changes')}>{texts.changes}</Button>
                            <Button setup={{ color: 'danger', variant: 'light' }} mix={decide('rejected')}>{texts.reject}</Button>
                          </div>
                        </div>
                      ) : (
                        <p>{texts.statuses[request.status]}{request.note ? `: ${request.note}` : ''}</p>
                      )}
                    </div>
                  </CardBody>
                </Card>
              ) : null}
            </div>
          )}
        </div>
      </ScreenFrame>
    )
  }
}
