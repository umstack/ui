import { createRoot } from '@remix-run/component'
import { textEditorContract, type TextEditorContractProps } from '../../../core/test-support/text-editor-contract.js'
import { TextEditor } from '../text-editor.js'

textEditorContract('Remix', (host, initial) => {
  const root = createRoot(host)
  const update = (props: TextEditorContractProps) => {
    root.render(<form><TextEditor {...props} /></form>)
    root.flush()
  }
  update(initial)
  return {
    update,
    flush: async () => { await Promise.resolve(); root.flush() },
    destroy: () => root.dispose(),
  }
})
