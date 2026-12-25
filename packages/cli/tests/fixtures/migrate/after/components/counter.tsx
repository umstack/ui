import { on } from '@remix-run/component'
import type { Handle } from '@remix-run/component'

export interface CounterProps {
  initial?: number
  step?: number
}

export function Counter(handle: Handle<{ setup: CounterProps }>) {
  let { setup: props } = handle.props
  let count = props.initial ?? 0
  let step = props.step ?? 1

  return () => (
    <div>
      <span>{count}</span>
      <button
        mix={[
          on('click', () => {
            count += step
            handle.update()
          }),
        ]}
      >
        +
      </button>
      <button
        mix={[
          on('click', () => {
            count -= step
            handle.update()
          }),
        ]}
      >
        -
      </button>
    </div>
  )
}
