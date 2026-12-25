import { focusAfterUpdate, formatDate, nextLevel, type ScreenProps } from '../screen'
import { button, heading, mountScreenFrame, node, onDetail, setAttributes, setFieldValue } from '../web-screen'
import { changeInvitation, changeRole, loadMembers, membersCount, membersTexts, removeFromMembers, sendInvitation, startMembers, undoRemoval, type Member, type MembersData, type MembersState } from './members'

/** Draws the screen into `host`. Returns a function that removes it. */
export function mountMembersScreen(host: HTMLElement, { locale = 'en', headingLevel = 1, load = loadMembers }: ScreenProps<MembersData> = {}): () => void {
  const texts = membersTexts[locale]
  const level = nextLevel(headingLevel)
  const roles = JSON.stringify(texts.roles)
  const frame = mountScreenFrame(host, {
    ...texts,
    locale,
    headingLevel,
    load,
    content: data => {
      let state = startMembers(data)
      const undoRow = node('div', { class: 'screen-row', 'data-undo': true })
      const email = node('um-input', { label: texts.email, name: 'email', type: 'email', autocomplete: 'off', clearable: 'false' })
      const role = node('um-select', { label: texts.role, options: roles, value: state.role })
      const count = node('p', { class: 'screen-text' })
      const members = node('ul', { class: 'screen-list' })
      const noInvitations = node('p', { class: 'screen-text' }, texts.noInvitations)
      const invitations = node('ul', { class: 'screen-list' })

      const showForm = () => {
        setAttributes(email, { 'error-message': state.error })
        setFieldValue(email, state.email)
        setAttributes(role, { value: state.role })
      }
      const memberRow = (member: Member) => {
        const select = node('um-select', { 'aria-label': texts.roleOf(member.name), options: roles, value: member.role })
        onDetail<{ value: string }>(select, 'um-selection-change', ({ value }) => {
          state = changeRole(state, member.id, value, locale)
          frame.setMessage(state.message)
          count.textContent = membersCount(state, locale)
          // A refused choice goes back to the role that was kept.
          setAttributes(select, { value: state.members.find(({ id }) => id === member.id)?.role })
        })
        return node('li', {},
          node('um-user', { name: member.name, description: member.email }),
          node('div', { class: 'screen-row' }, select,
            button(texts.remove, { size: 'sm', variant: 'light', color: 'danger', 'aria-label': texts.removeOf(member.name) }, () => remove(member.id))))
      }
      const show = (next: MembersState, focus?: string) => {
        state = next
        frame.setMessage(state.message)
        undoRow.replaceChildren(...(state.undo
          ? [button(texts.undo, { size: 'sm' }, () => show(undoRemoval(state, locale), '[data-focus]'))]
          : []))
        undoRow.hidden = !state.undo
        count.textContent = membersCount(state, locale)
        members.replaceChildren(...state.members.map(memberRow))
        noInvitations.hidden = state.invitations.length > 0
        invitations.replaceChildren(...state.invitations.map(invitation => node('li', {},
          node('div', {},
            node('p', {}, invitation.email),
            node('p', { class: 'screen-text' }, `${texts.roles.find(({ value }) => value === invitation.role)?.label}. ${texts.invited(formatDate(locale, invitation.date))}`)),
          button(texts.revoke, { size: 'sm', variant: 'light', 'aria-label': texts.revokeOf(invitation.email) }, () => remove(invitation.id)))))
        showForm()
        if (focus) focusAfterUpdate(() => root, focus)
      }
      // The row is gone, so the button that brings it back gets the focus.
      const remove = (id: string) => show(removeFromMembers(state, id, locale), '[data-undo] button')

      const form = node('form', { class: 'screen-row screen-row-end', novalidate: true },
        node('div', { class: 'screen-grow' }, email), role, button(texts.send, { type: 'submit', color: 'primary' }))
      form.addEventListener('submit', event => {
        event.preventDefault()
        show(sendInvitation(state, locale), 'input')
      })
      const change = (part: Parameters<typeof changeInvitation>[1]) => {
        state = changeInvitation(state, part)
        showForm()
      }
      onDetail<{ value: string }>(email, 'um-value-change', ({ value }) => change({ email: value }))
      onDetail<{ value: string }>(role, 'um-selection-change', ({ value }) => change({ role: value }))

      const root = node('div', { class: 'screen-stack' },
        undoRow,
        heading(level, texts.invite), form,
        heading(level, texts.members, { class: 'screen-heading', tabindex: '-1', 'data-focus': true }), count, members,
        heading(level, texts.invitations), noInvitations, invitations)
      show(state)
      return [root]
    },
  })
  return frame.remove
}
