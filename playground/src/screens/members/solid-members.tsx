/** @jsxImportSource @solidjs/web */
import { createSignal, For, Show } from 'solid-js'
import { Button } from '@umstack/solid/button'
import { Input } from '@umstack/solid/input'
import { Select } from '@umstack/solid/select'
import { User } from '@umstack/solid/user'
import { ScreenFrame, ScreenHeading } from '../solid-screen'
import { focusAfterUpdate, formatDate, nextLevel, type ScreenProps } from '../screen'
import { changeInvitation, changeRole, loadMembers, membersCount, membersTexts, removeFromMembers, sendInvitation, startMembers, undoRemoval, type MembersData } from './members'

export function MembersScreen(props: ScreenProps<MembersData>) {
  const locale = () => props.locale ?? 'en'
  const level = () => nextLevel(props.headingLevel ?? 1)
  const texts = () => membersTexts[locale()]
  let root: HTMLDivElement | undefined
  const [state, setState] = createSignal(startMembers())
  const remove = (id: string) => {
    setState(removeFromMembers(state(), id, locale()))
    // The row is gone, so the button that brings it back gets the focus.
    focusAfterUpdate(() => root, '[data-undo] button')
  }

  return (
    <ScreenFrame {...texts()} message={state().message} locale={locale()} headingLevel={props.headingLevel ?? 1} load={props.load ?? loadMembers} onData={data => setState(startMembers(data))}>
      <div ref={root} class="screen-stack">
        <Show when={state().undo}>
          <div class="screen-row" data-undo>
            <Button
              size="sm"
              onClick={() => {
                setState(undoRemoval(state(), locale()))
                focusAfterUpdate(() => root, '[data-focus]')
              }}
            >
              {texts().undo}
            </Button>
          </div>
        </Show>
        <ScreenHeading level={level()}>{texts().invite}</ScreenHeading>
        <form
          class="screen-row screen-row-end"
          novalidate
          onSubmit={event => {
            event.preventDefault()
            setState(sendInvitation(state(), locale()))
            focusAfterUpdate(() => root, 'input')
          }}
        >
          <div class="screen-grow">
            <Input label={texts().email} name="email" type="email" autocomplete="off" clearable={false} value={state().email} errorMessage={state().error} onValueChange={email => setState(changeInvitation(state(), { email }))} />
          </div>
          <Select label={texts().role} options={texts().roles} value={state().role} onSelectionChange={role => setState(changeInvitation(state(), { role }))} />
          <Button type="submit" color="primary">{texts().send}</Button>
        </form>
        <ScreenHeading level={level()} focusTarget>{texts().members}</ScreenHeading>
        <p class="screen-text">{membersCount(state(), locale())}</p>
        <ul class="screen-list">
          <For each={state().members} keyed={member => member.id}>
            {member => (
              <li>
                <User name={member().name} description={member().email} />
                <div class="screen-row">
                  <Select aria-label={texts().roleOf(member().name)} options={texts().roles} value={member().role} onSelectionChange={role => setState(changeRole(state(), member().id, role, locale()))} />
                  <Button size="sm" variant="light" color="danger" aria-label={texts().removeOf(member().name)} onClick={() => remove(member().id)}>{texts().remove}</Button>
                </div>
              </li>
            )}
          </For>
        </ul>
        <ScreenHeading level={level()}>{texts().invitations}</ScreenHeading>
        <Show when={state().invitations.length === 0}><p class="screen-text">{texts().noInvitations}</p></Show>
        <ul class="screen-list">
          <For each={state().invitations}>
            {invitation => (
              <li>
                <div>
                  <p>{invitation.email}</p>
                  <p class="screen-text">
                    {texts().roles.find(role => role.value === invitation.role)?.label}. {texts().invited(formatDate(locale(), invitation.date))}
                  </p>
                </div>
                <Button size="sm" variant="light" aria-label={texts().revokeOf(invitation.email)} onClick={() => remove(invitation.id)}>{texts().revoke}</Button>
              </li>
            )}
          </For>
        </ul>
      </div>
    </ScreenFrame>
  )
}
