import { afterEach, describe, expect, it, vi } from 'vitest'
import type { NavigationApiLike, NavigationProgressPosition, SemanticColor, TocItem } from '../src/index.js'

export interface ContractHandle<P> {
  container: HTMLElement
  update: (props: Partial<P>) => void | Promise<void>
  flush: () => void | Promise<void>
  destroy: () => void | Promise<void>
}

export interface TocContractProps {
  items: readonly TocItem[]
  label?: string
  title?: string
  activeId?: string
  defaultActiveId?: string
  offset?: number
  onActiveChange?: (id: string) => void
}

export const sampleTocItems: TocItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    children: [{ id: 'goals', label: 'Learning goals' }],
  },
  { id: 'schedule', label: 'Schedule' },
  { id: 'grading', label: 'Grading' },
]

export function tableOfContentsContract(
  adapter: string,
  mount: (props: TocContractProps) => ContractHandle<TocContractProps> | Promise<ContractHandle<TocContractProps>>,
) {
  let view: ContractHandle<TocContractProps> | undefined

  afterEach(async () => {
    await view?.destroy()
    view = undefined
    document.body.replaceChildren()
  })

  describe(`TableOfContents (${adapter})`, () => {
    it('renders real fragment links, marks active section with aria-current="location", and updates on click/scroll', async () => {
      const s1 = document.createElement('section')
      s1.id = 'overview'
      s1.getBoundingClientRect = () => ({ top: -200 } as DOMRect)
      const s2 = document.createElement('section')
      s2.id = 'schedule'
      s2.getBoundingClientRect = () => ({ top: 40 } as DOMRect)
      document.body.append(s1, s2)

      const onActiveChange = vi.fn()
      view = await mount({
        items: sampleTocItems,
        label: 'On this page',
        title: 'Contents',
        defaultActiveId: 'overview',
        onActiveChange,
      })
      await view.flush()

      const nav = view.container.querySelector<HTMLElement>('nav.toc')!
      expect(nav.getAttribute('aria-label')).toBe('On this page')
      const overviewLink = nav.querySelector<HTMLAnchorElement>('a.toc-link[href="#overview"]')!
      const goalsLink = nav.querySelector<HTMLAnchorElement>('a.toc-link[href="#goals"]')!
      const scheduleLink = nav.querySelector<HTMLAnchorElement>('a.toc-link[href="#schedule"]')!
      expect(overviewLink.getAttribute('aria-current')).toBe('location')
      expect(goalsLink.dataset.depth).toBe('1')

      scheduleLink.addEventListener('click', e => e.preventDefault())
      scheduleLink.click()
      await view.flush()
      expect(onActiveChange).toHaveBeenCalledWith('schedule')
      expect(scheduleLink.getAttribute('aria-current')).toBe('location')
      expect(overviewLink.getAttribute('aria-current')).toBeNull()

      // Scroll updates active section automatically
      s1.getBoundingClientRect = () => ({ top: 10 } as DOMRect)
      s2.getBoundingClientRect = () => ({ top: 400 } as DOMRect)
      window.dispatchEvent(new Event('scroll'))
      await view.flush()
      expect(overviewLink.getAttribute('aria-current')).toBe('location')
    })

    it('respects controlled activeId', async () => {
      const onActiveChange = vi.fn()
      view = await mount({ items: sampleTocItems, activeId: 'overview', onActiveChange })
      await view.flush()

      const grading = view.container.querySelector<HTMLAnchorElement>('a.toc-link[href="#grading"]')!
      grading.addEventListener('click', e => e.preventDefault())
      grading.click()
      await view.flush()
      expect(onActiveChange).toHaveBeenCalledWith('grading')
      expect(grading.getAttribute('aria-current')).toBeNull()

      await view.update({ activeId: 'grading' })
      await view.flush()
      expect(grading.getAttribute('aria-current')).toBe('location')
    })
  })
}

export interface NavProgressContractProps {
  active?: boolean
  value?: number
  useNavigationApi?: boolean
  delay?: number
  position?: NavigationProgressPosition
  color?: SemanticColor
  label?: string
  navigation?: NavigationApiLike | null
}

export function navigationProgressContract(
  adapter: string,
  mount: (props: NavProgressContractProps) => ContractHandle<NavProgressContractProps> | Promise<ContractHandle<NavProgressContractProps>>,
) {
  let view: ContractHandle<NavProgressContractProps> | undefined

  afterEach(async () => {
    vi.useRealTimers()
    await view?.destroy()
    view = undefined
    document.body.replaceChildren()
  })

  describe(`NavigationProgress (${adapter})`, () => {
    it('responds to Navigation API navigate and navigatesuccess events with progressbar semantics', async () => {
      vi.useFakeTimers()
      const navTarget = new EventTarget()
      view = await mount({
        label: 'Loading page',
        useNavigationApi: true,
        navigation: navTarget,
        delay: 100,
        position: 'static',
      })
      await view.flush()

      const bar = view.container.querySelector<HTMLElement>('.navigation-progress[role="progressbar"]')!
      expect(bar.getAttribute('aria-label')).toBe('Loading page')
      expect(bar.dataset.visible).toBeUndefined()

      navTarget.dispatchEvent(new Event('navigate'))
      vi.advanceTimersByTime(100)
      await view.flush()
      expect(bar.dataset.visible).toBe('true')
      expect(Number(bar.getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(15)

      navTarget.dispatchEvent(new Event('navigatesuccess'))
      await view.flush()
      expect(bar.getAttribute('aria-valuenow')).toBe('100')

      vi.advanceTimersByTime(180)
      await view.flush()
      expect(bar.dataset.visible).toBeUndefined()
    })

    it('supports declarative value prop without Navigation API', async () => {
      view = await mount({ useNavigationApi: false, value: 65, position: 'static' })
      await view.flush()
      const bar = view.container.querySelector<HTMLElement>('.navigation-progress[role="progressbar"]')!
      expect(bar.dataset.visible).toBe('true')
      expect(bar.getAttribute('aria-valuenow')).toBe('65')

      await view.update({ value: 0 })
      await view.flush()
      expect(bar.dataset.visible).toBeUndefined()
    })
  })
}
