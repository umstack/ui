/** @jsxImportSource @remix-run/component */
import { on, ref, type Handle } from '@remix-run/component'
import { Button } from '@umstack/remix/button'
import { ChatMessage, ChatMessageList } from '@umstack/remix/chat-message'
import { Input } from '@umstack/remix/input'
import { ScreenFrame, ScreenHeading } from '../remix-screen'
import { focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
import { chatLabels, chatTexts, createChat, formatTime, loadChat, startChat, type ChatData } from './chat'

export function ChatScreen(handle: Handle<ScreenProps<ChatData>>) {
  let root: HTMLElement | undefined
  let state = startChat()
  const chat = createChat(handle.props.locale ?? 'en', next => {
    state = next
    void handle.update()
  })
  handle.signal.addEventListener('abort', chat.stop)
  const focusQuestion = () => focusAfterUpdate(() => root, 'input')

  return () => {
    const { locale = 'en', headingLevel = 1, load = loadChat } = handle.props
    const texts = chatTexts[locale]
    const labels = chatLabels[locale]
    return (
      <ScreenFrame {...texts} locale={locale} headingLevel={headingLevel} load={load} onData={chat.open}>
        <div class="screen-stack" mix={ref((node: HTMLElement) => { root = node })}>
          <ChatMessageList label={texts.messages} labels={labels.list}>
            {state.entries.map(entry => (
              <ChatMessage
                key={entry.id}
                author={entry.from === 'user' ? texts.you : texts.assistant}
                side={entry.from === 'user' ? 'end' : 'start'}
                time={formatTime(locale, entry.date)}
                dateTime={entry.date}
                status={entry.from === 'user' || entry.status !== 'sent' ? entry.status : undefined}
                sources={entry.sources}
                labels={labels.message}
                actions={entry.status === 'failed' ? (
                  <Button
                    setup={{ size: 'sm', variant: 'light' }}
                    mix={on('click', () => {
                      chat.retry(entry.id)
                      focusQuestion()
                    })}
                  >
                    {texts.retry}
                  </Button>
                ) : undefined}
              >
                {entry.text}
              </ChatMessage>
            ))}
          </ChatMessageList>
          <ScreenHeading level={nextLevel(headingLevel)}>{texts.prompts}</ScreenHeading>
          <div class="screen-row">
            {state.prompts.map(prompt => <Button key={prompt} setup={{ size: 'sm', variant: 'flat' }} mix={on('click', () => void chat.send(prompt))}>{prompt}</Button>)}
          </div>
          <form
            class="screen-row screen-row-end"
            noValidate
            mix={on('submit', event => {
              event.preventDefault()
              chat.send()
              focusQuestion()
            })}
          >
            <div class="screen-grow">
              <Input setup={{ autoComplete: 'off', labelPlacement: 'outside', clearable: false }} label={texts.question} value={state.draft} errorMessage={state.error} onValueChange={chat.write} />
            </div>
            <Button setup={{ type: 'submit', color: 'primary' }}>{texts.send}</Button>
            <Button
              setup={{ variant: 'light' }}
              mix={on('click', () => {
                chat.reset()
                focusQuestion()
              })}
            >
              {texts.newChat}
            </Button>
          </form>
        </div>
      </ScreenFrame>
    )
  }
}
