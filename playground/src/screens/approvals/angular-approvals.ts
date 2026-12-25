import { Component, computed, ElementRef, inject, input, signal } from '@angular/core'
import { UmButton } from '@umstack/angular/button'
import { UmCard, UmCardBody } from '@umstack/angular/card'
import { UmChip } from '@umstack/angular/chip'
import { UmEmptyState } from '@umstack/angular/empty-state'
import { UmSelect } from '@umstack/angular/select'
import { UmTextarea } from '@umstack/angular/textarea'
import { ScreenFrame, ScreenHeading } from '../angular-screen'
import { focusAfterUpdate, formatDate, nextLevel, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import { approvalColors, approvalsCount, approvalsTexts, decideApproval, filterApprovals, loadApprovals, selectApproval, selectedApproval, startApprovals, visibleApprovals, writeApprovalNote, type ApprovalRequest, type ApprovalsState, type Decision } from './approvals'

@Component({
  selector: 'approvals-screen',
  standalone: true,
  imports: [ScreenFrame, ScreenHeading, UmButton, UmCard, UmCardBody, UmChip, UmEmptyState, UmSelect, UmTextarea],
  host: { style: 'display: contents' },
  template: `
    <screen-frame
      [heading]="texts().title" [subtitle]="texts().subtitle" [emptyTitle]="texts().emptyTitle" [emptyText]="texts().emptyText"
      [message]="state().message" [locale]="locale()" [headingLevel]="headingLevel()" [load]="load()" (data)="open($event)"
    >
      <ng-template>
        <div class="screen-stack">
          <div class="screen-row screen-row-end">
            <um-select [label]="texts().filter" [options]="texts().filters" [value]="state().filter" (selectionChange)="filter($event.value)" />
            <p class="screen-text">{{ count() }}</p>
          </div>
          @if (requests().length === 0) {
            <div class="screen-stack">
              <screen-heading [level]="level()" [text]="isPending() ? texts().clearTitle : texts().noneTitle" [focusTarget]="true" />
              <um-empty-state [title]="isPending() ? texts().clearText : texts().noneText" [headingLevel]="itemLevel()">
                <um-btn (click)="showAll()">{{ texts().showAll }}</um-btn>
              </um-empty-state>
            </div>
          } @else {
            <div class="screen-split">
              <ul class="screen-list" [attr.aria-label]="texts().list">
                @for (item of requests(); track item.id) {
                  <li>
                    <button type="button" class="screen-choice" [attr.aria-current]="item.id === request()?.id" (click)="select(item.id)">
                      <span>{{ item.title }}</span>
                      <span class="screen-text">{{ item.author }}</span>
                      <um-chip size="sm" variant="flat" [color]="colors[item.status]">{{ texts().statuses[item.status] }}</um-chip>
                    </button>
                  </li>
                }
              </ul>
              @if (request(); as item) {
                <um-card>
                  <um-card-body>
                    <div class="screen-stack">
                      <screen-heading [level]="level()" [text]="item.title" [focusTarget]="true" />
                      <p class="screen-text">{{ texts().from }}: {{ item.author }}. {{ texts().sent }}: {{ formatDate(locale(), item.date, true) }}</p>
                      <p>{{ item.text }}</p>
                      @if (item.status === 'pending') {
                        <um-textarea [label]="texts().note" labelPlacement="outside" [description]="texts().noteHint" [value]="state().note" [errorMessage]="state().error" (valueChange)="write($event)" />
                        <div class="screen-row">
                          <um-btn color="success" (click)="decide('approved')">{{ texts().approve }}</um-btn>
                          <um-btn (click)="decide('changes')">{{ texts().changes }}</um-btn>
                          <um-btn color="danger" variant="light" (click)="decide('rejected')">{{ texts().reject }}</um-btn>
                        </div>
                      } @else {
                        <p>{{ texts().statuses[item.status] }}{{ item.note && ': ' + item.note }}</p>
                      }
                    </div>
                  </um-card-body>
                </um-card>
              }
            </div>
          }
        </div>
      </ng-template>
    </screen-frame>
  `,
})
export class ApprovalsScreen {
  readonly locale = input<ScreenLocale>('en')
  readonly headingLevel = input<HeadingLevel>(1)
  readonly load = input<LoadScreen<ApprovalRequest[]>>(loadApprovals)

  readonly colors = approvalColors
  readonly formatDate = formatDate
  readonly state = signal(startApprovals())
  readonly texts = computed(() => approvalsTexts[this.locale()])
  readonly level = computed(() => nextLevel(this.headingLevel()))
  readonly itemLevel = computed(() => nextLevel(this.level()))
  readonly requests = computed(() => visibleApprovals(this.state()))
  readonly request = computed(() => selectedApproval(this.state()))
  readonly isPending = computed(() => this.state().filter === 'pending')
  readonly count = computed(() => approvalsCount(this.state(), this.locale()))
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)

  open(requests: ApprovalRequest[]) {
    this.state.set(startApprovals(requests))
  }

  filter(value: string) {
    this.state.update(state => filterApprovals(state, value))
  }

  showAll() {
    this.show(filterApprovals(this.state(), 'all'))
  }

  select(id: string) {
    this.show(selectApproval(this.state(), id))
  }

  write(note: string) {
    this.state.update(state => writeApprovalNote(state, note))
  }

  decide(decision: Decision) {
    this.show(decideApproval(this.state(), decision, this.locale()))
  }

  private show(next: ApprovalsState) {
    this.state.set(next)
    focusAfterUpdate(() => this.host.nativeElement, next.error ? 'textarea' : '[data-focus]')
  }
}
