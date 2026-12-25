import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { chatMessageContract } from '../../core/test-support/chat-message-contract.js'
import type { ChatTestProps } from '../../core/test-support/chat-message-contract.js'
import { UmChatMessage, UmChatMessageList } from '../dist/chat-message.js'

class ChatHost {
  readonly props = signal<ChatTestProps>({ label: '', messages: [] })
  onLoadOlder(): void {
    this.props().onLoadOlder?.()
  }
}

Component({
  standalone: true,
  imports: [UmChatMessage, UmChatMessageList],
  template: `
    <um-chat-message-list
      [label]="props().label"
      [hasOlder]="props().hasOlder"
      [loadingOlder]="props().loadingOlder"
      [followOwn]="props().followOwn"
      [disableAnimation]="props().disableAnimation"
      [labels]="props().labels"
      (loadOlder)="onLoadOlder()"
    >
      @for (message of props().messages; track message.id) {
        <um-chat-message
          [author]="message.author"
          [time]="message.time"
          [dateTime]="message.dateTime"
          [side]="message.side"
          [variant]="message.variant"
          [status]="message.status"
          [statusText]="message.statusText"
          [continued]="message.continued"
          [sources]="message.sources"
          [labels]="message.labels"
        >
          @if (message.avatar) {<b avatar>{{ message.avatar }}</b>}
          <p>{{ message.text }}</p>
          @if (message.action) {<button actions type="button">{{ message.action }}</button>}
        </um-chat-message>
      }
    </um-chat-message-list>
  `,
})(ChatHost)

chatMessageContract('Angular', async (initial) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const container = document.createElement('div')
  document.body.append(container)
  const ref = createComponent(ChatHost, { environmentInjector: app.injector, hostElement: container })
  ref.instance.props.set(initial)
  app.attachView(ref.hostView)
  const flush = async () => {
    app.tick()
    await Promise.resolve()
    app.tick()
  }
  await flush()
  return {
    container,
    flush,
    async update(next) {
      ref.instance.props.update((current) => ({ ...current, ...next }))
      await flush()
    },
    destroy() {
      ref.destroy()
      app.destroy()
    },
  }
})
