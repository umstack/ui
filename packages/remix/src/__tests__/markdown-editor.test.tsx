import { createRoot } from '@remix-run/component'
import { markdownEditorContract, type MarkdownEditorContractProps } from '../../../core/test-support/markdown-editor-contract.js'
import { MarkdownEditor } from '../markdown-editor.js'

markdownEditorContract('Remix', (host, initial) => {
  const root = createRoot(host)
  const update = (props: MarkdownEditorContractProps) => {
    root.render(<form><MarkdownEditor {...props} /></form>)
    root.flush()
  }
  update(initial)
  return {
    update,
    flush: async () => { await Promise.resolve(); root.flush() },
    destroy: () => root.dispose(),
  }
})
