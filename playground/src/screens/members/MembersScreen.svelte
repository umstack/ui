<script lang="ts">
  import { Button } from '@umstack/svelte/button'
  import { Input } from '@umstack/svelte/input'
  import { Select } from '@umstack/svelte/select'
  import { User } from '@umstack/svelte/user'
  import ScreenFrame from '../ScreenFrame.svelte'
  import { focusAfterUpdate, formatDate, nextLevel, type ScreenProps } from '../screen'
  import { changeInvitation, changeRole, loadMembers, membersCount, membersTexts, removeFromMembers, sendInvitation, startMembers, undoRemoval, type MembersData } from './members'

  let { locale = 'en', headingLevel = 1, load = loadMembers }: ScreenProps<MembersData> = $props()

  let root = $state<HTMLElement>()
  let members = $state.raw(startMembers())
  const texts = $derived(membersTexts[locale])
  const heading = $derived(`h${nextLevel(headingLevel)}`)

  function remove(id: string) {
    members = removeFromMembers(members, id, locale)
    // The row is gone, so the button that brings it back gets the focus.
    focusAfterUpdate(() => root, '[data-undo] button')
  }
  function undo() {
    members = undoRemoval(members, locale)
    focusAfterUpdate(() => root, '[data-focus]')
  }
</script>

<ScreenFrame {...texts} message={members.message} {locale} {headingLevel} {load} onData={data => { members = startMembers(data) }}>
  <div bind:this={root} class="screen-stack">
    {#if members.undo}
      <div class="screen-row" data-undo><Button size="sm" onclick={undo}>{texts.undo}</Button></div>
    {/if}
    <svelte:element this={heading} class="screen-heading">{texts.invite}</svelte:element>
    <form
      class="screen-row screen-row-end"
      novalidate
      onsubmit={event => {
        event.preventDefault()
        members = sendInvitation(members, locale)
        focusAfterUpdate(() => root, 'input')
      }}
    >
      <div class="screen-grow">
        <Input label={texts.email} name="email" type="email" autoComplete="off" clearable={false} errorMessage={members.error} bind:value={() => members.email, (email = '') => { members = changeInvitation(members, { email }) }} />
      </div>
      <Select label={texts.role} options={texts.roles} value={members.role} onSelectionChange={role => { members = changeInvitation(members, { role }) }} />
      <Button type="submit" color="primary">{texts.send}</Button>
    </form>
    <svelte:element this={heading} class="screen-heading" tabindex="-1" data-focus>{texts.members}</svelte:element>
    <p class="screen-text">{membersCount(members, locale)}</p>
    <ul class="screen-list">
      {#each members.members as member (member.id)}
        <li>
          <User name={member.name} description={member.email} />
          <div class="screen-row">
            <Select aria-label={texts.roleOf(member.name)} options={texts.roles} bind:value={() => member.role, role => { members = changeRole(members, member.id, role, locale) }} />
            <Button size="sm" variant="light" color="danger" aria-label={texts.removeOf(member.name)} onclick={() => remove(member.id)}>{texts.remove}</Button>
          </div>
        </li>
      {/each}
    </ul>
    <svelte:element this={heading} class="screen-heading">{texts.invitations}</svelte:element>
    {#if members.invitations.length === 0}<p class="screen-text">{texts.noInvitations}</p>{/if}
    <ul class="screen-list">
      {#each members.invitations as invitation (invitation.id)}
        <li>
          <div>
            <p>{invitation.email}</p>
            <p class="screen-text">{texts.roles.find(role => role.value === invitation.role)?.label}. {texts.invited(formatDate(locale, invitation.date))}</p>
          </div>
          <Button size="sm" variant="light" aria-label={texts.revokeOf(invitation.email)} onclick={() => remove(invitation.id)}>{texts.revoke}</Button>
        </li>
      {/each}
    </ul>
  </div>
</ScreenFrame>
