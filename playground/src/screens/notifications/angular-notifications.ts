import { Component, computed, ElementRef, inject, input, signal } from '@angular/core'
import { UmButton } from '@umstack/angular/button'
import { UmChip } from '@umstack/angular/chip'
import { UmInput } from '@umstack/angular/input'
import { UmSelect } from '@umstack/angular/select'
import { UmSwitch } from '@umstack/angular/switch'
import { UmTable, UmTableBody, UmTableCell, UmTableColumn, UmTableHeader, UmTableRow } from '@umstack/angular/table'
import { ScreenFrame } from '../angular-screen'
import { focusAfterUpdate, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import { changeNotifications, changeTopic, channels, hasUnsavedNotifications, isTopicLocked, loadNotifications, notificationsTexts, restoreNotifications, saveNotifications, startNotifications, topics, type Channel, type NotificationValues, type Topic } from './notifications'

@Component({
  selector: 'notifications-screen',
  standalone: true,
  imports: [ScreenFrame, UmButton, UmChip, UmInput, UmSelect, UmSwitch, UmTable, UmTableBody, UmTableCell, UmTableColumn, UmTableHeader, UmTableRow],
  host: { style: 'display: contents' },
  template: `
    <screen-frame
      [heading]="texts().title" [subtitle]="texts().subtitle" [emptyTitle]="texts().emptyTitle" [emptyText]="texts().emptyText"
      [message]="state().message" [locale]="locale()" [headingLevel]="headingLevel()" [load]="load()" (data)="open($event)"
    >
      <ng-template>
        <form class="screen-stack" novalidate (submit)="save($event)">
          <um-switch [checked]="values().paused" (checkedChange)="change({ paused: $event })">{{ texts().pause }}</um-switch>
          <p class="screen-text">{{ texts().pauseHint }}</p>
          <um-table [aria-label]="texts().table">
            <um-table-header>
              <um-table-row>
                <um-table-column>{{ texts().topic }}</um-table-column>
                @for (channel of channels; track channel) { <um-table-column>{{ texts().channels[channel] }}</um-table-column> }
              </um-table-row>
            </um-table-header>
            <um-table-body>
              @for (topic of topics; track topic) {
                <um-table-row>
                  <um-table-cell>{{ texts().topics[topic] }}</um-table-cell>
                  @for (channel of channels; track channel) {
                    <um-table-cell>
                      <um-switch
                        [ariaLabel]="texts().cell(texts().topics[topic], texts().channels[channel])"
                        [checked]="values().topics[topic][channel]" [disabled]="isLocked(values(), topic, channel)"
                        (checkedChange)="setTopic(topic, channel, $event)"
                      />
                    </um-table-cell>
                  }
                </um-table-row>
              }
            </um-table-body>
          </um-table>
          <div class="screen-row">
            <um-select [label]="texts().digest" [options]="texts().digestOptions" [value]="values().digest" (selectionChange)="setDigest($event.value)" />
          </div>
          <um-switch [checked]="values().quiet" (checkedChange)="change({ quiet: $event })">{{ texts().quiet }}</um-switch>
          @if (values().quiet) {
            <div class="screen-grid">
              <um-inp [label]="texts().quietFrom" type="time" [noClear]="true" [value]="values().quietFrom" [errorMessage]="state().error" (valueChange)="change({ quietFrom: $event })" />
              <um-inp [label]="texts().quietTo" type="time" [noClear]="true" [value]="values().quietTo" (valueChange)="change({ quietTo: $event })" />
            </div>
          }
          <div class="screen-row">
            <um-btn type="submit" color="primary">{{ texts().save }}</um-btn>
            <um-btn variant="light" (click)="restore()">{{ texts().defaults }}</um-btn>
            <um-chip size="sm" variant="flat" [color]="unsaved() ? 'warning' : 'default'">{{ unsaved() ? texts().dirty : texts().clean }}</um-chip>
          </div>
        </form>
      </ng-template>
    </screen-frame>
  `,
})
export class NotificationsScreen {
  readonly locale = input<ScreenLocale>('en')
  readonly headingLevel = input<HeadingLevel>(1)
  readonly load = input<LoadScreen<NotificationValues>>(loadNotifications)

  readonly topics = topics
  readonly channels = channels
  readonly isLocked = isTopicLocked
  readonly state = signal(startNotifications())
  readonly values = computed(() => this.state().values)
  readonly unsaved = computed(() => hasUnsavedNotifications(this.state()))
  readonly texts = computed(() => notificationsTexts[this.locale()])
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)

  open(values: NotificationValues) {
    this.state.set(startNotifications(values))
  }

  change(part: Partial<NotificationValues>) {
    this.state.update(state => changeNotifications(state, part))
  }

  setTopic(topic: Topic, channel: Channel, on: boolean) {
    this.state.update(state => changeTopic(state, topic, channel, on))
  }

  setDigest(digest: string) {
    this.change({ digest: digest as NotificationValues['digest'] })
  }

  save(event: Event) {
    event.preventDefault()
    this.state.update(state => saveNotifications(state, this.locale()))
    focusAfterUpdate(() => this.host.nativeElement, 'input[aria-invalid="true"]')
  }

  restore() {
    this.state.update(state => restoreNotifications(state, this.locale()))
  }
}
