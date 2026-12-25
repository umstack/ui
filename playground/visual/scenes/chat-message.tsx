import { Button, ChatMessage, ChatMessageList } from '@umstack/react'
import type { Scene } from '../scene'

// Sources are missing here: Web Components take them only as a property, which a scene cannot set.
const answer = 'The exam is on Monday at 10:00 in room 204. Bring your student card and arrive ten minutes early.'

export default {
  react: () => (
    <ChatMessageList label="Course assistant" hasOlder>
      <ChatMessage author="Olena" side="end" time="10:24" dateTime="2026-09-15T10:24">Hello!</ChatMessage>
      <ChatMessage author="Olena" side="end" time="10:24" continued status="read">When is the exam?</ChatMessage>
      <ChatMessage author="Assistant" variant="plain" time="10:25" avatar="A" actions={<Button size="sm">Copy</Button>}>{answer}</ChatMessage>
      <ChatMessage author="Olena" side="end" time="10:26" status="failed" statusText="Not sent">Thank you</ChatMessage>
      <ChatMessage author="Assistant" avatar="A" status="streaming" />
    </ChatMessageList>
  ),
  web: `
    <um-chat-message-list label="Course assistant" has-older>
      <um-chat-message author="Olena" side="end" time="10:24" datetime="2026-09-15T10:24">Hello!</um-chat-message>
      <um-chat-message author="Olena" side="end" time="10:24" continued status="read">When is the exam?</um-chat-message>
      <um-chat-message author="Assistant" variant="plain" time="10:25"><span slot="avatar">A</span>${answer}<um-button slot="actions" size="sm">Copy</um-button></um-chat-message>
      <um-chat-message author="Olena" side="end" time="10:26" status="failed" status-text="Not sent">Thank you</um-chat-message>
      <um-chat-message author="Assistant" status="streaming"><span slot="avatar">A</span></um-chat-message>
    </um-chat-message-list>`,
  angular: async () => {
    const { UmButton, UmChatMessage, UmChatMessageList } = await import('@umstack/angular')
    return {
      imports: [UmButton, UmChatMessage, UmChatMessageList],
      template: `
        <um-chat-message-list label="Course assistant" [hasOlder]="true">
          <um-chat-message author="Olena" side="end" time="10:24" dateTime="2026-09-15T10:24">Hello!</um-chat-message>
          <um-chat-message author="Olena" side="end" time="10:24" [continued]="true" status="read">When is the exam?</um-chat-message>
          <um-chat-message author="Assistant" variant="plain" time="10:25"><span avatar>A</span>${answer}<um-btn actions size="sm">Copy</um-btn></um-chat-message>
          <um-chat-message author="Olena" side="end" time="10:26" status="failed" statusText="Not sent">Thank you</um-chat-message>
          <um-chat-message author="Assistant" status="streaming"><span avatar>A</span></um-chat-message>
        </um-chat-message-list>`,
    }
  },
} satisfies Scene
