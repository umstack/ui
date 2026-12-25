/** @jsxImportSource @solidjs/web */
import { createSignal, For, Show } from 'solid-js'
import { Button } from '@umstack/solid/button'
import { Card, CardBody } from '@umstack/solid/card'
import { Chip } from '@umstack/solid/chip'
import { EmptyState } from '@umstack/solid/empty-state'
import { Select } from '@umstack/solid/select'
import { Textarea } from '@umstack/solid/textarea'
import { ScreenFrame, ScreenHeading } from '../solid-screen'
import { focusAfterUpdate, formatDate, nextLevel, type ScreenProps } from '../screen'
import { approvalColors, approvalsCount, approvalsTexts, decideApproval, filterApprovals, loadApprovals, selectApproval, selectedApproval, startApprovals, visibleApprovals, writeApprovalNote, type ApprovalRequest, type ApprovalsState, type Decision } from './approvals'

export function ApprovalsScreen(props: ScreenProps<ApprovalRequest[]>) {
  const locale = () => props.locale ?? 'en'
  const level = () => nextLevel(props.headingLevel ?? 1)
  const texts = () => approvalsTexts[locale()]
  let root: HTMLDivElement | undefined
  const [state, setState] = createSignal(startApprovals())
  const requests = () => visibleApprovals(state())
  const request = () => selectedApproval(state())
  const isPending = () => state().filter === 'pending'
  const show = (next: ApprovalsState) => {
    setState(next)
    focusAfterUpdate(() => root, next.error ? 'textarea' : '[data-focus]')
  }
  const decide = (decision: Decision) => show(decideApproval(state(), decision, locale()))

  return (
    <ScreenFrame {...texts()} message={state().message} locale={locale()} headingLevel={props.headingLevel ?? 1} load={props.load ?? loadApprovals} onData={data => setState(startApprovals(data))}>
      <div ref={root} class="screen-stack">
        <div class="screen-row screen-row-end">
          <Select label={texts().filter} options={texts().filters} value={state().filter} onSelectionChange={filter => setState(filterApprovals(state(), filter))} />
          <p class="screen-text">{approvalsCount(state(), locale())}</p>
        </div>
        <Show
          when={requests().length > 0}
          fallback={(
            <div class="screen-stack">
              <ScreenHeading level={level()} focusTarget>{isPending() ? texts().clearTitle : texts().noneTitle}</ScreenHeading>
              <EmptyState
                title={isPending() ? texts().clearText : texts().noneText}
                headingLevel={nextLevel(level())}
                action={<Button onClick={() => show(filterApprovals(state(), 'all'))}>{texts().showAll}</Button>}
              />
            </div>
          )}
        >
          <div class="screen-split">
            <ul class="screen-list" aria-label={texts().list}>
              <For each={requests()} keyed={item => item.id}>
                {item => (
                  <li>
                    <button type="button" class="screen-choice" aria-current={item().id === request()?.id ? 'true' : 'false'} onClick={() => show(selectApproval(state(), item().id))}>
                      <span>{item().title}</span>
                      <span class="screen-text">{item().author}</span>
                      <Chip size="sm" variant="flat" color={approvalColors[item().status]}>{texts().statuses[item().status]}</Chip>
                    </button>
                  </li>
                )}
              </For>
            </ul>
            <Show when={request()}>
              {item => (
                <Card>
                  <CardBody>
                    <div class="screen-stack">
                      <ScreenHeading level={level()} focusTarget>{item().title}</ScreenHeading>
                      <p class="screen-text">{texts().from}: {item().author}. {texts().sent}: {formatDate(locale(), item().date, true)}</p>
                      <p>{item().text}</p>
                      <Show when={item().status === 'pending'} fallback={<p>{texts().statuses[item().status]}{item().note && `: ${item().note}`}</p>}>
                        <Textarea labelPlacement="outside" label={texts().note} description={texts().noteHint} value={state().note} errorMessage={state().error} onValueChange={note => setState(writeApprovalNote(state(), note))} />
                        <div class="screen-row">
                          <Button color="success" onClick={() => decide('approved')}>{texts().approve}</Button>
                          <Button onClick={() => decide('changes')}>{texts().changes}</Button>
                          <Button color="danger" variant="light" onClick={() => decide('rejected')}>{texts().reject}</Button>
                        </div>
                      </Show>
                    </div>
                  </CardBody>
                </Card>
              )}
            </Show>
          </div>
        </Show>
      </div>
    </ScreenFrame>
  )
}
