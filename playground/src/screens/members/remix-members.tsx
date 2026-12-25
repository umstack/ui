/** @jsxImportSource @remix-run/component */
import { on, ref, type Handle } from '@remix-run/component'
import { Button } from '@umstack/remix/button'
import { Input } from '@umstack/remix/input'
import { Select } from '@umstack/remix/select'
import { User } from '@umstack/remix/user'
import { ScreenFrame, ScreenHeading } from '../remix-screen'
import { focusAfterUpdate, formatDate, nextLevel, type ScreenProps } from '../screen'
import { changeInvitation, changeRole, loadMembers, membersCount, membersTexts, removeFromMembers, sendInvitation, startMembers, undoRemoval, type MembersData, type MembersState } from './members'

export function MembersScreen(handle: Handle<ScreenProps<MembersData>>) {
  let root: HTMLElement | undefined
  let state = startMembers()
  const setState = (next: MembersState) => {
    state = next
    void handle.update()
  }

  return () => {
    const { locale = 'en', headingLevel = 1, load = loadMembers } = handle.props
    const texts = membersTexts[locale]
    const level = nextLevel(headingLevel)
    const remove = (id: string) => {
      setState(removeFromMembers(state, id, locale))
      // The row is gone, so the button that brings it back gets the focus.
      focusAfterUpdate(() => root, '[data-undo] button')
    }
    return (
      <ScreenFrame {...texts} message={state.message} locale={locale} headingLevel={headingLevel} load={load} onData={(data: MembersData) => setState(startMembers(data))}>
        <div class="screen-stack" mix={ref((node: HTMLElement) => { root = node })}>
          {state.undo ? (
            <div class="screen-row" data-undo>
              <Button
                setup={{ size: 'sm' }}
                mix={on('click', () => {
                  setState(undoRemoval(state, locale))
                  focusAfterUpdate(() => root, '[data-focus]')
                })}
              >
                {texts.undo}
              </Button>
            </div>
          ) : null}
          <ScreenHeading level={level}>{texts.invite}</ScreenHeading>
          <form
            class="screen-row screen-row-end"
            noValidate
            mix={on('submit', event => {
              event.preventDefault()
              setState(sendInvitation(state, locale))
              focusAfterUpdate(() => root, 'input')
            })}
          >
            <div class="screen-grow">
              <Input setup={{ type: 'email', autoComplete: 'off', labelPlacement: 'outside', clearable: false }} label={texts.email} name="email" value={state.email} errorMessage={state.error} onValueChange={(email: string) => setState(changeInvitation(state, { email }))} />
            </div>
            <Select setup={{ labelPlacement: 'outside' }} label={texts.role} options={texts.roles} value={state.role} onSelectionChange={(role: string) => setState(changeInvitation(state, { role }))} />
            <Button setup={{ type: 'submit', color: 'primary' }}>{texts.send}</Button>
          </form>
          <ScreenHeading level={level} focusTarget>{texts.members}</ScreenHeading>
          <p class="screen-text">{membersCount(state, locale)}</p>
          <ul class="screen-list">
            {state.members.map(member => (
              <li key={member.id}>
                <User name={member.name} description={member.email} />
                <div class="screen-row">
                  <Select aria-label={texts.roleOf(member.name)} options={texts.roles} value={member.role} onSelectionChange={(role: string) => setState(changeRole(state, member.id, role, locale))} />
                  <Button setup={{ size: 'sm', variant: 'light', color: 'danger' }} aria-label={texts.removeOf(member.name)} mix={on('click', () => remove(member.id))}>{texts.remove}</Button>
                </div>
              </li>
            ))}
          </ul>
          <ScreenHeading level={level}>{texts.invitations}</ScreenHeading>
          {state.invitations.length === 0 ? <p class="screen-text">{texts.noInvitations}</p> : null}
          <ul class="screen-list">
            {state.invitations.map(invitation => (
              <li key={invitation.id}>
                <div>
                  <p>{invitation.email}</p>
                  <p class="screen-text">
                    {texts.roles.find(role => role.value === invitation.role)?.label}. {texts.invited(formatDate(locale, invitation.date))}
                  </p>
                </div>
                <Button setup={{ size: 'sm', variant: 'light' }} aria-label={texts.revokeOf(invitation.email)} mix={on('click', () => remove(invitation.id))}>{texts.revoke}</Button>
              </li>
            ))}
          </ul>
        </div>
      </ScreenFrame>
    )
  }
}
