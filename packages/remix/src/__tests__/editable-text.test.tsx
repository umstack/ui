import { createRoot } from '@remix-run/component'
import { editableTextContract } from '../../../core/test-support/editable-text-contract.js'
import { EditableText } from '../editable-text.js'

function makeMount<P extends object>(render: (props: P) => ReturnType<typeof EditableText> extends () => infer R ? R : never) {
  return async (initial: P, parent: HTMLElement = document.body) => {
    const container = document.createElement('div')
    parent.append(container)
    const root = createRoot(container)
    let current = initial
    const draw = () => { root.render(render(current)); root.flush() }
    const flush = async () => { await Promise.resolve(); root.flush(); await Promise.resolve() }
    draw()
    return {
      container,
      flush,
      destroy: () => root.dispose(),
      async update(next: Partial<P>) {
        current = { ...current, ...next }
        draw()
        await flush()
      },
    }
  }
}

editableTextContract('Remix', makeMount(props => <EditableText {...props} />))
