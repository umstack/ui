import { focusAfterUpdate, formatDate, nextLevel, type ScreenProps } from '../screen'
import { button, heading, mountScreenFrame, node, onDetail, setAttributes } from '../web-screen'
import { approvalColors, approvalsCount, approvalsTexts, decideApproval, filterApprovals, loadApprovals, selectApproval, selectedApproval, startApprovals, visibleApprovals, writeApprovalNote, type ApprovalRequest, type ApprovalsState, type Decision } from './approvals'

/** Draws the screen into `host`. Returns a function that removes it. */
export function mountApprovalsScreen(host: HTMLElement, { locale = 'en', headingLevel = 1, load = loadApprovals }: ScreenProps<ApprovalRequest[]> = {}): () => void {
  const texts = approvalsTexts[locale]
  const level = nextLevel(headingLevel)
  const focusTarget = { class: 'screen-heading', tabindex: '-1', 'data-focus': true }
  const frame = mountScreenFrame(host, {
    ...texts,
    locale,
    headingLevel,
    load,
    content: data => {
      let state = startApprovals(data)
      const filter = node('um-select', { label: texts.filter, options: JSON.stringify(texts.filters), value: state.filter })
      const count = node('p', { class: 'screen-text' })
      const main = node('div')

      const details = (request: ApprovalRequest) => {
        const parts: Node[] = [
          heading(level, request.title, focusTarget),
          node('p', { class: 'screen-text' }, `${texts.from}: ${request.author}. ${texts.sent}: ${formatDate(locale, request.date, true)}`),
          node('p', {}, request.text),
        ]
        if (request.status !== 'pending') {
          parts.push(node('p', {}, texts.statuses[request.status] + (request.note && `: ${request.note}`)))
        } else {
          const note = node('um-textarea', { label: texts.note, 'label-placement': 'outside', description: texts.noteHint, value: state.note })
          onDetail<{ value: string }>(note, 'um-value-change', ({ value }) => {
            state = writeApprovalNote(state, value)
            setAttributes(note, { 'error-message': state.error })
          })
          const decide = (decision: Decision) => () => {
            const next = decideApproval(state, decision, locale)
            if (!next.error) return show(next)
            state = next
            frame.setMessage(state.message)
            setAttributes(note, { 'error-message': state.error })
            focusAfterUpdate(() => note, 'textarea')
          }
          parts.push(note, node('div', { class: 'screen-row' },
            button(texts.approve, { color: 'success' }, decide('approved')),
            button(texts.changes, {}, decide('changes')),
            button(texts.reject, { color: 'danger', variant: 'light' }, decide('rejected'))))
        }
        return node('um-card', {}, node('um-card-body', {}, node('div', { class: 'screen-stack' }, ...parts)))
      }
      const choice = (request: ApprovalRequest, current: boolean) => {
        const element = node('button', { type: 'button', class: 'screen-choice', 'aria-current': String(current) },
          node('span', {}, request.title),
          node('span', { class: 'screen-text' }, request.author),
          node('um-chip', { size: 'sm', variant: 'flat', color: approvalColors[request.status] }, texts.statuses[request.status]))
        element.addEventListener('click', () => show(selectApproval(state, request.id)))
        return node('li', {}, element)
      }
      const draw = () => {
        const requests = visibleApprovals(state)
        const request = selectedApproval(state)
        const isPending = state.filter === 'pending'
        frame.setMessage(state.message)
        count.textContent = approvalsCount(state, locale)
        main.replaceChildren(requests.length === 0
          ? node('div', { class: 'screen-stack' },
              heading(level, isPending ? texts.clearTitle : texts.noneTitle, focusTarget),
              node('um-empty-state', { title: isPending ? texts.clearText : texts.noneText, 'heading-level': String(nextLevel(level)) },
                button(texts.showAll, {}, () => {
                  show(filterApprovals(state, 'all'))
                  setAttributes(filter, { value: state.filter })
                })))
          : node('div', { class: 'screen-split' },
              node('ul', { class: 'screen-list', 'aria-label': texts.list }, ...requests.map(item => choice(item, item.id === request?.id))),
              ...(request ? [details(request)] : [])))
      }
      const show = (next: ApprovalsState) => {
        state = next
        draw()
        focusAfterUpdate(() => main, '[data-focus]')
      }
      onDetail<{ value: string }>(filter, 'um-selection-change', ({ value }) => {
        state = filterApprovals(state, value)
        draw()
      })
      draw()

      return [node('div', { class: 'screen-stack' },
        node('div', { class: 'screen-row screen-row-end' }, filter, count),
        main)]
    },
  })
  return frame.remove
}
