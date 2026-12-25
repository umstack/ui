import { createRoot } from '@remix-run/component'
import { expect, it, vi } from 'vitest'
import { Progress } from '../progress.js'
import { Slider } from '../slider.js'
import { Table, TableColumn, TableHeader } from '../table.js'
import { Tooltip } from '../tooltip.js'

/** A strict `style-src` blocks `setAttribute('style', …)` and allows `element.style`. */
it('styles progress, table, slider and tooltip without writing a style attribute as text', () => {
  const setAttribute = vi.spyOn(Element.prototype, 'setAttribute')
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  try {
    root.render(<><Progress value={40} /><Table><TableHeader><TableColumn setup={{ width: 80 }}>Name</TableColumn></TableHeader></Table><Slider defaultValue={25} /><Tooltip content="Help"><button>?</button></Tooltip></>)
    root.flush()
    root.render(<><Progress value={60} /><Table><TableHeader><TableColumn>Name</TableColumn></TableHeader></Table><Slider value={75} /><Tooltip content="Help"><button>?</button></Tooltip></>)
    root.flush()
    expect(setAttribute.mock.calls.filter(([name]) => name === 'style')).toEqual([])
    const style = (selector: string) => container.querySelector<HTMLElement>(selector)!.style
    expect(style('.progress-indicator').getPropertyValue('--progress-value')).toBe('60%')
    expect(style('th').width).toBe('80px')
    expect(style('input[type="range"]').getPropertyValue('--slider-percent')).toBe('75%')
    expect(style('.tooltip').getPropertyValue('--tooltip-offset')).toMatch(/^\d+px$/)

    root.render(<Progress setup={{ indeterminate: true }} />)
    root.flush()
    expect(style('.progress-indicator').getPropertyValue('--progress-value')).toBe('')
  } finally {
    setAttribute.mockRestore()
    root.dispose()
    container.remove()
  }
})
