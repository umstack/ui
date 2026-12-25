/** @jsxImportSource react */
import { useRef, useState } from 'react'
import { Button } from '@umstack/react/button'
import { Input } from '@umstack/react/input'
import { Select } from '@umstack/react/select'
import { User } from '@umstack/react/user'
import { ScreenFrame, ScreenHeading } from '../react-screen'
import { focusAfterUpdate, formatDate, nextLevel, type ScreenProps } from '../screen'
import { changeInvitation, changeRole, loadMembers, membersCount, membersTexts, removeFromMembers, sendInvitation, startMembers, undoRemoval, type MembersData } from './members'

export function MembersScreen({ locale = 'en', headingLevel = 1, load = loadMembers }: ScreenProps<MembersData>) {
  const texts = membersTexts[locale]
  const root = useRef<HTMLDivElement>(null)
  const [state, setState] = useState(() => startMembers())
  const level = nextLevel(headingLevel)
  const remove = (id: string) => {
    setState(removeFromMembers(state, id, locale))
    // The row is gone, so the button that brings it back gets the focus.
    focusAfterUpdate(() => root.current, '[data-undo] button')
  }

  return (
    <ScreenFrame {...texts} message={state.message} locale={locale} headingLevel={headingLevel} load={load} onData={data => setState(startMembers(data))}>
      <div ref={root} className="screen-stack">
        {state.undo && (
          <div className="screen-row" data-undo>
            <Button
              size="sm"
              onClick={() => {
                setState(undoRemoval(state, locale))
                focusAfterUpdate(() => root.current, '[data-focus]')
              }}
            >
              {texts.undo}
            </Button>
          </div>
        )}
        <ScreenHeading level={level}>{texts.invite}</ScreenHeading>
        <form
          className="screen-row screen-row-end"
          noValidate
          onSubmit={event => {
            event.preventDefault()
            setState(sendInvitation(state, locale))
            focusAfterUpdate(() => root.current, 'input')
          }}
        >
          <div className="screen-grow">
            <Input label={texts.email} name="email" type="email" autocomplete="off" noClear value={state.email} errorMessage={state.error} onValueChange={email => setState(changeInvitation(state, { email }))} />
          </div>
          <Select label={texts.role} options={texts.roles} value={state.role} onSelectionChange={role => setState(changeInvitation(state, { role }))} />
          <Button type="submit" color="primary">{texts.send}</Button>
        </form>
        <ScreenHeading level={level} focusTarget>{texts.members}</ScreenHeading>
        <p className="screen-text">{membersCount(state, locale)}</p>
        <ul className="screen-list">
          {state.members.map(member => (
            <li key={member.id}>
              <User name={member.name} description={member.email} />
              <div className="screen-row">
                <Select aria-label={texts.roleOf(member.name)} options={texts.roles} value={member.role} onSelectionChange={role => setState(changeRole(state, member.id, role, locale))} />
                <Button size="sm" variant="light" color="danger" aria-label={texts.removeOf(member.name)} onClick={() => remove(member.id)}>{texts.remove}</Button>
              </div>
            </li>
          ))}
        </ul>
        <ScreenHeading level={level}>{texts.invitations}</ScreenHeading>
        {state.invitations.length === 0 && <p className="screen-text">{texts.noInvitations}</p>}
        <ul className="screen-list">
          {state.invitations.map(invitation => (
            <li key={invitation.id}>
              <div>
                <p>{invitation.email}</p>
                <p className="screen-text">
                  {texts.roles.find(role => role.value === invitation.role)?.label}. {texts.invited(formatDate(locale, invitation.date))}
                </p>
              </div>
              <Button size="sm" variant="light" aria-label={texts.revokeOf(invitation.email)} onClick={() => remove(invitation.id)}>{texts.revoke}</Button>
            </li>
          ))}
        </ul>
      </div>
    </ScreenFrame>
  )
}
