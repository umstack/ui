import { Component, computed, DestroyRef, ElementRef, inject, input, signal } from '@angular/core'
import { UmButton } from '@umstack/angular/button'
import { UmChatMessage, UmChatMessageList } from '@umstack/angular/chat-message'
import { UmInput } from '@umstack/angular/input'
import { ScreenFrame, ScreenHeading } from '../angular-screen'
import { focusAfterUpdate, nextLevel, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import { chatLabels, chatTexts, createChat, formatTime, loadChat, startChat, type ChatControls, type ChatData } from './chat'

@Component({
  selector: 'chat-screen',
  standalone: true,
  imports: [ScreenFrame, ScreenHeading, UmButton, UmChatMessage, UmChatMessageList, UmInput],
  host: { style: 'display: contents' },
  template: `
    <screen-frame
      [heading]="texts().title" [subtitle]="texts().subtitle" [emptyTitle]="texts().emptyTitle" [emptyText]="texts().emptyText"
      [locale]="locale()" [headingLevel]="headingLevel()" [load]="load()" (data)="open($event)"
    >
      <ng-template>
        <div class="screen-stack">
          <um-chat-message-list [label]="texts().messages" [labels]="labels().list">
            @for (entry of state().entries; track entry.id) {
              <um-chat-message
                [author]="entry.from === 'user' ? texts().you : texts().assistant" [side]="entry.from === 'user' ? 'end' : 'start'"
                [time]="formatTime(locale(), entry.date)" [dateTime]="entry.date"
                [status]="entry.from === 'user' || entry.status !== 'sent' ? entry.status : undefined"
                [sources]="entry.sources" [labels]="labels().message"
              >
                {{ entry.text }}
                @if (entry.status === 'failed') {
                  <um-btn actions size="sm" variant="light" (click)="retry(entry.id)">{{ texts().retry }}</um-btn>
                }
              </um-chat-message>
            }
          </um-chat-message-list>
          <screen-heading [level]="subLevel()" [text]="texts().prompts" />
          <div class="screen-row">
            @for (prompt of state().prompts; track prompt) {
              <um-btn size="sm" variant="flat" (click)="chat.send(prompt)">{{ prompt }}</um-btn>
            }
          </div>
          <form class="screen-row screen-row-end" novalidate (submit)="send($event)">
            <div class="screen-grow">
              <um-inp [label]="texts().question" autocomplete="off" [noClear]="true" [value]="state().draft" [errorMessage]="state().error" (valueChange)="chat.write($event)" />
            </div>
            <um-btn type="submit" color="primary">{{ texts().send }}</um-btn>
            <um-btn variant="light" (click)="reset()">{{ texts().newChat }}</um-btn>
          </form>
        </div>
      </ng-template>
    </screen-frame>
  `,
})
export class ChatScreen {
  readonly locale = input<ScreenLocale>('en')
  readonly headingLevel = input<HeadingLevel>(1)
  readonly load = input<LoadScreen<ChatData>>(loadChat)

  readonly formatTime = formatTime
  readonly state = signal(startChat())
  readonly texts = computed(() => chatTexts[this.locale()])
  readonly labels = computed(() => chatLabels[this.locale()])
  readonly subLevel = computed(() => nextLevel(this.headingLevel()))
  chat!: ChatControls
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)

  constructor() {
    inject(DestroyRef).onDestroy(() => this.chat?.stop())
  }

  open(data: ChatData) {
    this.chat?.stop()
    this.chat = createChat(this.locale(), state => this.state.set(state))
    this.chat.open(data)
  }

  retry(id: number) {
    this.chat.retry(id)
    this.focusQuestion()
  }

  send(event: Event) {
    event.preventDefault()
    this.chat.send()
    this.focusQuestion()
  }

  reset() {
    this.chat.reset()
    this.focusQuestion()
  }

  private focusQuestion() {
    focusAfterUpdate(() => this.host.nativeElement, 'input')
  }
}
