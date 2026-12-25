import { createApp, h, nextTick, shallowReactive } from 'vue'
import { chatMessageContract } from '../../core/test-support/chat-message-contract.js'
import { ChatMessage, ChatMessageList } from '../src/chat-message.js'

chatMessageContract('Vue', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const state = shallowReactive({ ...initial })
  const app = createApp({
    render() {
      const { messages, ...props } = state
      return h(ChatMessageList, props, () => messages.map(({ id, text, avatar, action, ...message }) => h(ChatMessage, { key: id, ...message }, {
        default: () => h('p', text),
        ...(avatar && { avatar: () => h('b', avatar) }),
        ...(action && { actions: () => h('button', { type: 'button' }, action) }),
      })))
    },
  })
  app.mount(container)
  const flush = async () => { await nextTick(); await nextTick() }
  await flush()
  return {
    container,
    flush,
    destroy: () => app.unmount(),
    async update(next) {
      Object.assign(state, next)
      await flush()
    },
  }
})
