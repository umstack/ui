import { flushSync, mount, tick, unmount } from 'svelte'
import { smallDisplayContract } from '../../core/test-support/small-display-contract.js'
import SmallDisplayHarness from './SmallDisplayHarness.svelte'

function makeSvelteMount(kind: string) {
  return async (initial: Record<string, any>) => {
    const container = document.createElement('div')
    document.body.append(container)
    const instance = mount(SmallDisplayHarness, { target: container, props: { kind, props: initial } })
    flushSync()
    await tick()
    return {
      container,
      flush: async () => { flushSync(); await tick(); await Promise.resolve() },
      update: async (next: Record<string, any>) => {
        instance.update(next)
        flushSync()
        await tick()
      },
      destroy: async () => {
        await unmount(instance)
        container.remove()
      },
    }
  }
}

smallDisplayContract('Svelte', {
  relativeTime: makeSvelteMount('relativeTime'),
  countdown: makeSvelteMount('countdown'),
  countUp: makeSvelteMount('countUp'),
  meter: makeSvelteMount('meter'),
  statusDot: makeSvelteMount('statusDot'),
  reactionBar: makeSvelteMount('reactionBar'),
  resultPage: makeSvelteMount('resultPage'),
  errorPage: makeSvelteMount('errorPage'),
  settingsList: makeSvelteMount('settingsList'),
  watermark: makeSvelteMount('watermark'),
})
