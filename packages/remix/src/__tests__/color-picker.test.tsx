import { createRoot } from '@remix-run/component'
import { colorPickerContract } from '../../../core/test-support/color-picker-contract.js'
import type { ColorPickerContractProps } from '../../../core/test-support/color-picker-contract.js'
import { ColorPicker } from '../color-picker.js'

colorPickerContract('Remix', (host, initial) => {
  const root = createRoot(host)
  const update = (props: ColorPickerContractProps) => {
    root.render(<form><ColorPicker {...props} /></form>)
    root.flush()
  }
  update(initial)
  return {
    update,
    flush: async () => { await Promise.resolve(); root.flush() },
    destroy: () => root.dispose(),
  }
})
