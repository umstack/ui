/** @jsxImportSource react */
import { useRef, useState } from 'react'
import { Button } from '@umstack/react/button'
import { Card, CardBody } from '@umstack/react/card'
import { Chip } from '@umstack/react/chip'
import { EmptyState } from '@umstack/react/empty-state'
import { Select } from '@umstack/react/select'
import { Textarea } from '@umstack/react/textarea'
import { ScreenFrame, ScreenHeading } from '../react-screen'
import { focusAfterUpdate, formatDate, nextLevel, type ScreenProps } from '../screen'
import { approvalColors, approvalsCount, approvalsTexts, decideApproval, filterApprovals, loadApprovals, selectApproval, selectedApproval, startApprovals, visibleApprovals, writeApprovalNote, type ApprovalRequest, type ApprovalsState, type Decision } from './approvals'

export function ApprovalsScreen({ locale = 'en', headingLevel = 1, load = loadApprovals }: ScreenProps<ApprovalRequest[]>) {
  const texts = approvalsTexts[locale]
  const root = useRef<HTMLDivElement>(null)
  const [state, setState] = useState(() => startApprovals())
  const level = nextLevel(headingLevel)
  const requests = visibleApprovals(state)
  const request = selectedApproval(state)
  const show = (next: ApprovalsState) => {
    setState(next)
    focusAfterUpdate(() => root.current, next.error ? 'textarea' : '[data-focus]')
  }
  const decide = (decision: Decision) => show(decideApproval(state, decision, locale))

  return (
    <ScreenFrame {...texts} message={state.message} locale={locale} headingLevel={headingLevel} load={load} onData={data => setState(startApprovals(data))}>
      <div ref={root} className="screen-stack">
        <div className="screen-row screen-row-end">
          <Select label={texts.filter} options={texts.filters} value={state.filter} onSelectionChange={filter => setState(filterApprovals(state, filter))} />
          <p className="screen-text">{approvalsCount(state, locale)}</p>
        </div>
        {requests.length === 0 && (
          <div className="screen-stack">
            <ScreenHeading level={level} focusTarget>{state.filter === 'pending' ? texts.clearTitle : texts.noneTitle}</ScreenHeading>
            <EmptyState
              title={state.filter === 'pending' ? texts.clearText : texts.noneText}
              headingLevel={nextLevel(level)}
              action={<Button onClick={() => show(filterApprovals(state, 'all'))}>{texts.showAll}</Button>}
            />
          </div>
        )}
        {requests.length > 0 && (
          <div className="screen-split">
            <ul className="screen-list" aria-label={texts.list}>
              {requests.map(item => (
                <li key={item.id}>
                  <button type="button" className="screen-choice" aria-current={item.id === request?.id} onClick={() => show(selectApproval(state, item.id))}>
                    <span>{item.title}</span>
                    <span className="screen-text">{item.author}</span>
                    <Chip size="sm" variant="flat" color={approvalColors[item.status]}>{texts.statuses[item.status]}</Chip>
                  </button>
                </li>
              ))}
            </ul>
            {request && (
              <Card key={request.id}>
                <CardBody>
                  <div className="screen-stack">
                    <ScreenHeading level={level} focusTarget>{request.title}</ScreenHeading>
                    <p className="screen-text">{texts.from}: {request.author}. {texts.sent}: {formatDate(locale, request.date, true)}</p>
                    <p>{request.text}</p>
                    {request.status === 'pending' ? (
                      <>
                        <Textarea labelPlacement="outside" label={texts.note} description={texts.noteHint} value={state.note} errorMessage={state.error} onValueChange={note => setState(writeApprovalNote(state, note))} />
                        <div className="screen-row">
                          <Button color="success" onClick={() => decide('approved')}>{texts.approve}</Button>
                          <Button onClick={() => decide('changes')}>{texts.changes}</Button>
                          <Button color="danger" variant="light" onClick={() => decide('rejected')}>{texts.reject}</Button>
                        </div>
                      </>
                    ) : (
                      <p>{texts.statuses[request.status]}{request.note && `: ${request.note}`}</p>
                    )}
                  </div>
                </CardBody>
              </Card>
            )}
          </div>
        )}
      </div>
    </ScreenFrame>
  )
}
