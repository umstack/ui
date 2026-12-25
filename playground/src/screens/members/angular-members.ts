import { Component, computed, ElementRef, inject, input, signal } from '@angular/core'
import { UmButton } from '@umstack/angular/button'
import { UmInput } from '@umstack/angular/input'
import { UmSelect } from '@umstack/angular/select'
import { UmUser } from '@umstack/angular/user'
import { ScreenFrame, ScreenHeading } from '../angular-screen'
import { focusAfterUpdate, formatDate, nextLevel, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import { changeInvitation, changeRole, loadMembers, membersCount, membersTexts, removeFromMembers, sendInvitation, startMembers, undoRemoval, type MembersData } from './members'

@Component({
  selector: 'members-screen',
  standalone: true,
  imports: [ScreenFrame, ScreenHeading, UmButton, UmInput, UmSelect, UmUser],
  host: { style: 'display: contents' },
  template: `
    <screen-frame
      [heading]="texts().title" [subtitle]="texts().subtitle" [emptyTitle]="texts().emptyTitle" [emptyText]="texts().emptyText"
      [message]="state().message" [locale]="locale()" [headingLevel]="headingLevel()" [load]="load()" (data)="open($event)"
    >
      <ng-template>
        <div class="screen-stack">
          @if (state().undo) {
            <div class="screen-row" data-undo><um-btn size="sm" (click)="undo()">{{ texts().undo }}</um-btn></div>
          }
          <screen-heading [level]="subLevel()" [text]="texts().invite" />
          <form class="screen-row screen-row-end" novalidate (submit)="invite($event)">
            <div class="screen-grow">
              <um-inp [label]="texts().email" name="email" type="email" autocomplete="off" [noClear]="true" [value]="state().email" [errorMessage]="state().error" (valueChange)="change({ email: $event })" />
            </div>
            <um-select [label]="texts().role" [options]="texts().roles" [value]="state().role" (selectionChange)="change({ role: $event.value })" />
            <um-btn type="submit" color="primary">{{ texts().send }}</um-btn>
          </form>
          <screen-heading [level]="subLevel()" [text]="texts().members" [focusTarget]="true" />
          <p class="screen-text">{{ count() }}</p>
          <ul class="screen-list">
            @for (member of state().members; track member.id) {
              <li>
                <um-user [name]="member.name" [description]="member.email" />
                <div class="screen-row">
                  <um-select #role [aria-label]="texts().roleOf(member.name)" [options]="texts().roles" [value]="member.role" (selectionChange)="role.value.set(setRole(member.id, $event.value))" />
                  <um-btn size="sm" variant="light" color="danger" [aria-label]="texts().removeOf(member.name)" (click)="remove(member.id)">{{ texts().remove }}</um-btn>
                </div>
              </li>
            }
          </ul>
          <screen-heading [level]="subLevel()" [text]="texts().invitations" />
          @if (state().invitations.length === 0) { <p class="screen-text">{{ texts().noInvitations }}</p> }
          <ul class="screen-list">
            @for (invitation of state().invitations; track invitation.id) {
              <li>
                <div>
                  <p>{{ invitation.email }}</p>
                  <p class="screen-text">{{ roleName(invitation.role) }}. {{ texts().invited(formatDate(locale(), invitation.date)) }}</p>
                </div>
                <um-btn size="sm" variant="light" [aria-label]="texts().revokeOf(invitation.email)" (click)="remove(invitation.id)">{{ texts().revoke }}</um-btn>
              </li>
            }
          </ul>
        </div>
      </ng-template>
    </screen-frame>
  `,
})
export class MembersScreen {
  readonly locale = input<ScreenLocale>('en')
  readonly headingLevel = input<HeadingLevel>(1)
  readonly load = input<LoadScreen<MembersData>>(loadMembers)

  readonly formatDate = formatDate
  readonly state = signal(startMembers())
  readonly texts = computed(() => membersTexts[this.locale()])
  readonly subLevel = computed(() => nextLevel(this.headingLevel()))
  readonly count = computed(() => membersCount(this.state(), this.locale()))
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)

  open(data: MembersData) {
    this.state.set(startMembers(data))
  }

  roleName(value: string) {
    return this.texts().roles.find(role => role.value === value)?.label
  }

  change(part: Parameters<typeof changeInvitation>[1]) {
    this.state.update(state => changeInvitation(state, part))
  }

  invite(event: Event) {
    event.preventDefault()
    this.state.update(state => sendInvitation(state, this.locale()))
    this.focus('input')
  }

  /** Returns the role that was kept, so a refused choice does not stay in the list. */
  setRole(id: string, role: string) {
    this.state.update(state => changeRole(state, id, role, this.locale()))
    return this.state().members.find(member => member.id === id)?.role
  }

  remove(id: string) {
    this.state.update(state => removeFromMembers(state, id, this.locale()))
    // The row is gone, so the button that brings it back gets the focus.
    this.focus('[data-undo] button')
  }

  undo() {
    this.state.update(state => undoRemoval(state, this.locale()))
    this.focus('[data-focus]')
  }

  private focus(selector: string) {
    focusAfterUpdate(() => this.host.nativeElement, selector)
  }
}
