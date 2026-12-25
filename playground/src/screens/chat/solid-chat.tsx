/** @jsxImportSource @solidjs/web */
import { createSignal, For, onCleanup, untrack } from 'solid-js'
import { Button } from '@umstack/solid/button'
import { ChatMessage, ChatMessageList } from '@umstack/solid/chat-message'
import { Input } from '@umstack/solid/input'
import { ScreenFrame, ScreenHeading } from '../solid-screen'
import { focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
import { chatLabels, chatTexts, createChat, formatTime, loadChat, startChat, type ChatData } from './chat'

export function ChatScreen(props: ScreenProps<ChatData>) {
  const locale = () => props.locale ?? 'en'
  const texts = () => chatTexts[locale()]
  let root: HTMLDivElement | undefined
  const [state, setState] = createSignal(startChat())
  const chat = createChat(untrack(locale), setState)
  onCleanup(chat.stop)
  const focusQuestion = () => focusAfterUpdate(() => root, 'input')

  return (
    <ScreenFrame {...texts()} locale={locale()} headingLevel={props.headingLevel ?? 1} load={props.load ?? loadChat} onData={chat.open}>
      <div ref={root} class="screen-stack">
        <ChatMessageList label={texts().messages} labels={chatLabels[locale()].list}>
          <For each={state().entries} keyed={entry => entry.id}>
            {entry => (
              <ChatMessage
                author={entry().from === 'user' ? texts().you : texts().assistant}
                side={entry().from === 'user' ? 'end' : 'start'}
                time={formatTime(locale(), entry().date)}
                dateTime={entry().date}
                status={entry().from === 'user' || entry().status !== 'sent' ? entry().status : undefined}
                sources={entry().sources}
                labels={chatLabels[locale()].message}
                actions={entry().status === 'failed' && (
                  <Button
                    size="sm"
                    variant="light"
                    onClick={() => {
                      chat.retry(entry().id)
                      focusQuestion()
                    }}
                  >
                    {texts().retry}
                  </Button>
                )}
              >
                {entry().text}
              </ChatMessage>
            )}
          </For>
        </ChatMessageList>
        <ScreenHeading level={nextLevel(props.headingLevel ?? 1)}>{texts().prompts}</ScreenHeading>
        <div class="screen-row">
          <For each={state().prompts}>{prompt => <Button size="sm" variant="flat" onClick={() => void chat.send(prompt)}>{prompt}</Button>}</For>
        </div>
        <form
          class="screen-row screen-row-end"
          novalidate
          onSubmit={event => {
            event.preventDefault()
            chat.send()
            focusQuestion()
          }}
        >
          <div class="screen-grow">
            <Input label={texts().question} autocomplete="off" clearable={false} value={state().draft} errorMessage={state().error} onValueChange={chat.write} />
          </div>
          <Button type="submit" color="primary">{texts().send}</Button>
          <Button
            variant="light"
            onClick={() => {
              chat.reset()
              focusQuestion()
            }}
          >
            {texts().newChat}
          </Button>
        </form>
      </div>
    </ScreenFrame>
  )
}
