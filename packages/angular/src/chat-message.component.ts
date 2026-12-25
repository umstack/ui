import '@umstack/core/css/chat-message'
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  untracked,
  viewChild,
} from '@angular/core'
import { ChatMessageListController, chatLatestIcon, chatMessageListLabels, chatMessageView, cls } from '@umstack/core'
import type {
  ChatMessageLabels,
  ChatMessageListLabels,
  ChatMessageListOptions,
  ChatMessageOptions,
  ChatMessageSource,
  ChatMessageStatus,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { ChatMessageLabels, ChatMessageListLabels, ChatMessageSource, ChatMessageStatus }

/** Project an `avatar` element, an `actions` element, and ready content. The avatar is decorative, because the author is named in text. */
@Component({
  selector: 'um-chat-message',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'chat-message',
    role: 'article',
    '[attr.aria-label]': 'view().name',
    '[attr.data-side]': 'view().side',
    '[attr.data-variant]': 'view().variant',
    '[attr.data-status]': 'status() ?? null',
    '[attr.data-continued]': "continued() ? '' : null",
  },
  template: `
    <div class="chat-message-avatar" aria-hidden="true"><ng-content select="[avatar]" /></div>
    <div class="chat-message-main">
      <div class="chat-message-header">
        <span class="chat-message-author" dir="auto">{{ author() }}</span>
        @if (time()) {
          <time class="chat-message-time" [attr.datetime]="dateTime() ?? null">{{ time() }}</time>
        }
      </div>
      <div class="chat-message-body" dir="auto"><ng-content /></div>
      @if (view().sources.length) {
        <div class="chat-message-sources">
          <span class="chat-message-sources-label" aria-hidden="true">{{ view().labels.sources }}</span>
          <ol role="list" [attr.aria-label]="view().labels.sources">
            @for (source of view().sources; track $index) {
              <li>
                @if (source.href) {
                  <a
                    class="chat-message-source"
                    [href]="source.href"
                    [attr.target]="source.external ? '_blank' : null"
                    [attr.rel]="source.external ? 'noopener noreferrer' : null"
                  ><span class="chat-message-source-number" aria-hidden="true">{{ $index + 1 }}</span>{{ source.title }}@if (source.external) {<span class="chat-message-source-note"> ({{ view().labels.newTab }})</span>}</a>
                } @else {
                  <span class="chat-message-source"><span class="chat-message-source-number" aria-hidden="true">{{ $index + 1 }}</span>{{ source.title }}</span>
                }
              </li>
            }
          </ol>
        </div>
      }
      <div class="chat-message-footer">
        @if (status()) {
          <span class="chat-message-status">
            @if (view().statusIcon) {
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path [attr.d]="view().statusIcon" /></svg>
            } @else {
              <span class="chat-message-dots" aria-hidden="true"><span></span><span></span><span></span></span>
            }
            {{ view().statusText }}
          </span>
        }
        <div class="chat-message-actions" role="group" [attr.aria-label]="view().labels.actions"><ng-content select="[actions]" /></div>
      </div>
    </div>
  `,
})
export class UmChatMessage {
  readonly author = input.required<string>()
  readonly time = input<string | undefined>(undefined)
  readonly dateTime = input<string | undefined>(undefined)
  readonly side = input<ChatMessageOptions['side']>(undefined)
  readonly variant = input<ChatMessageOptions['variant']>(undefined)
  readonly status = input<ChatMessageStatus | undefined>(undefined)
  readonly statusText = input<string | undefined>(undefined)
  readonly continued = input<boolean | undefined>(undefined)
  readonly sources = input<readonly ChatMessageSource[] | undefined>(undefined)
  readonly labels = input<Partial<ChatMessageLabels> | undefined>(undefined)

  private readonly i18n = injectI18n()

  protected readonly view = computed(() => chatMessageView({
    author: this.author(),
    time: this.time(),
    side: this.side(),
    variant: this.variant(),
    status: this.status(),
    statusText: this.statusText(),
    sources: this.sources(),
    labels: this.labels(),
    i18n: this.i18n(),
  }))
}

@Component({
  selector: 'um-chat-message-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <section #rootEl [class]="cls('chat-message-list', class())" [attr.aria-label]="label()">
      <div class="chat-message-list-viewport" role="group" [attr.aria-label]="names().messages" tabindex="0">
        <button type="button" class="chat-message-list-older" [hidden]="!hasOlder()" [attr.aria-disabled]="loadingOlder() ? 'true' : null">
          {{ loadingOlder() ? names().loadingOlder : names().loadOlder }}
        </button>
        <div class="chat-message-list-items"><ng-content /></div>
      </div>
      <button type="button" class="chat-message-list-latest" hidden>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path [attr.d]="latestIcon" /></svg>
        <span></span>
      </button>
      <div class="chat-message-list-status" aria-live="polite"></div>
    </section>
  `,
})
export class UmChatMessageList {
  readonly label = input.required<string>()
  readonly hasOlder = input<boolean | undefined>(undefined)
  readonly loadingOlder = input<boolean | undefined>(undefined)
  readonly followOwn = input<boolean | undefined>(undefined)
  readonly disableAnimation = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<ChatMessageListLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly loadOlder = output<void>()

  protected readonly cls = cls
  protected readonly latestIcon = chatLatestIcon
  private readonly i18n = injectI18n()
  protected readonly names = computed(() => chatMessageListLabels(this.labels(), this.i18n()))
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly options = computed<ChatMessageListOptions>(() => ({
    label: this.label(),
    hasOlder: this.hasOlder(),
    loadingOlder: this.loadingOlder(),
    followOwn: this.followOwn(),
    disableAnimation: this.disableAnimation(),
    labels: this.labels(),
    i18n: this.i18n(),
    onLoadOlder: () => this.loadOlder.emit(),
  }))
  private controller: ChatMessageListController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) {
          this.controller.sync()
          return
        }
        this.controller = new ChatMessageListController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
