/** @jsxImportSource react */
import { useEffect, useRef, useState } from 'react'
import { Button } from '@umstack/react/button'
import { ChatMessage, ChatMessageList } from '@umstack/react/chat-message'
import { Input } from '@umstack/react/input'
import { ScreenFrame, ScreenHeading } from '../react-screen'
import { focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
import { chatLabels, chatTexts, createChat, formatTime, loadChat, startChat, type ChatData } from './chat'

export function ChatScreen({ locale = 'en', headingLevel = 1, load = loadChat }: ScreenProps<ChatData>) {
  const texts = chatTexts[locale]
  const labels = chatLabels[locale]
  const root = useRef<HTMLDivElement>(null)
  const [state, setState] = useState(startChat)
  const [chat] = useState(() => createChat(locale, setState))
  useEffect(() => () => chat.stop(), [chat])
  const focusQuestion = () => focusAfterUpdate(() => root.current, 'input')

  return (
    <ScreenFrame {...texts} locale={locale} headingLevel={headingLevel} load={load} onData={chat.open}>
      <div ref={root} className="screen-stack">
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
              actions={entry.status === 'failed' && (
                <Button
                  size="sm"
                  variant="light"
                  onClick={() => {
                    chat.retry(entry.id)
                    focusQuestion()
                  }}
                >
                  {texts.retry}
                </Button>
              )}
            >
              {entry.text}
            </ChatMessage>
          ))}
        </ChatMessageList>
        <ScreenHeading level={nextLevel(headingLevel)}>{texts.prompts}</ScreenHeading>
        <div className="screen-row">
          {state.prompts.map(prompt => <Button key={prompt} size="sm" variant="flat" onClick={() => chat.send(prompt)}>{prompt}</Button>)}
        </div>
        <form
          className="screen-row screen-row-end"
          noValidate
          onSubmit={event => {
            event.preventDefault()
            chat.send()
            focusQuestion()
          }}
        >
          <div className="screen-grow">
            <Input label={texts.question} autocomplete="off" noClear value={state.draft} errorMessage={state.error} onValueChange={chat.write} />
          </div>
          <Button type="submit" color="primary">{texts.send}</Button>
          <Button
            variant="light"
            onClick={() => {
              chat.reset()
              focusQuestion()
            }}
          >
            {texts.newChat}
          </Button>
        </form>
      </div>
    </ScreenFrame>
  )
}
