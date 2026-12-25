import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CarouselController } from '../carousel.js'
import { FileViewerController } from '../file-viewer.js'
import { ImageCompareController } from '../image-compare.js'
import { KanbanState, moveKanbanCard } from '../kanban.js'
import { SignaturePadState } from '../signature-pad.js'
import { UploadController } from '../upload.js'
import { stubCarouselLayout } from './carousel-layout.js'

let restoreLayout: (() => void) | undefined
const cleanups: Array<() => void> = []

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
})

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup()
  restoreLayout?.()
  restoreLayout = undefined
  document.body.replaceChildren()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('WCAG 2.5.7 drag alternatives (item 657)', () => {
  it('Kanban exposes single-click menu move targets for every valid move without dragging', () => {
    const columns = [
      { value: 'todo', label: 'To do', cards: [{ value: 'c1', label: 'Draft syllabus' }, { value: 'c2', label: 'Review' }] },
      { value: 'done', label: 'Done', cards: [] },
    ]
    const state = new KanbanState({ columns })
    expect(state.openMenu('c1')).toBe(true)
    const menu = state.menu
    expect(menu.items.some(item => item.key === 'column:done' && !item.disabled)).toBe(true)
    const move = state.choose('column:done')
    expect(move).toBeDefined()
    const next = moveKanbanCard(columns, move!)
    expect(next[0]!.cards.map(c => c.value)).toEqual(['c2'])
    expect(next[1]!.cards.map(c => c.value)).toEqual(['c1'])
  })

  it('Carousel advances and selects slides with single button clicks without pointer drag', () => {
    restoreLayout = stubCarouselLayout()
    const root = document.createElement('section')
    root.className = 'carousel'
    root.innerHTML = `<button class="carousel-rotation" hidden></button>
      <button class="carousel-previous" hidden></button>
      <button class="carousel-next" hidden></button>
      <div class="carousel-viewport">
        <div class="carousel-slide"><p>One</p></div>
        <div class="carousel-slide"><p>Two</p></div>
        <div class="carousel-slide"><p>Three</p></div>
      </div>
      <div class="carousel-indicators" hidden></div>
      <div class="carousel-status"></div>`
    document.body.append(root)

    const onIndexChange = vi.fn()
    const controller = new CarouselController(root, () => ({ label: 'Highlights', onIndexChange }))
    controller.connect()
    cleanups.push(() => controller.disconnect())

    const nextButton = root.querySelector<HTMLButtonElement>('.carousel-next')!
    const prevButton = root.querySelector<HTMLButtonElement>('.carousel-previous')!
    expect(nextButton.hidden).toBe(false)

    nextButton.click()
    expect(onIndexChange).toHaveBeenLastCalledWith(1)
    prevButton.click()
    expect(onIndexChange).toHaveBeenLastCalledWith(0)

    const thirdDot = root.querySelectorAll<HTMLButtonElement>('.carousel-indicators button')[2]
    expect(thirdDot).toBeDefined()
    thirdDot!.click()
    expect(onIndexChange).toHaveBeenLastCalledWith(2)
  })

  it('UploadController selects files through the native file input change without drag-and-drop', () => {
    vi.stubGlobal('DataTransfer', class {
      files: File[] = []
      items = { add: (file: File) => this.files.push(file) }
    })
    const dropzone = document.createElement('div')
    const input = document.createElement('input')
    input.type = 'file'
    let currentFiles: File[] = []
    Object.defineProperty(input, 'files', { get: () => currentFiles, set: next => { currentFiles = [...next] } })
    Object.defineProperty(input, 'value', { get: () => '', set: () => { currentFiles = [] } })
    dropzone.append(input)
    document.body.append(dropzone)

    const onChange = vi.fn()
    const controller = new UploadController(input, { getOptions: () => ({ accept: '.pdf' }), onUpdate: vi.fn(), onChange })
    controller.connect(dropzone)
    cleanups.push(() => controller.disconnect())

    currentFiles = [new File(['pdf'], 'syllabus.pdf', { type: 'application/pdf' })]
    input.dispatchEvent(new Event('change'))
    expect(controller.files.map(f => f.name)).toEqual(['syllabus.pdf'])
    expect(onChange).toHaveBeenCalledOnce()
  })

  it('ImageCompare moves the divider to the place of a single tap without dragging', () => {
    const root = document.createElement('div')
    document.body.append(root)
    const onPositionChange = vi.fn()
    const controller = new ImageCompareController(root, () => ({
      beforeSrc: '/a.svg', beforeAlt: 'Old', afterSrc: '/b.svg', afterAlt: 'New', onPositionChange,
    }))
    controller.connect()
    cleanups.push(() => controller.disconnect())
    const stage = root.querySelector<HTMLElement>('.image-compare-stage')!
    stage.getBoundingClientRect = () => new DOMRect(0, 0, 200, 100)
    stage.setPointerCapture = vi.fn()
    for (const type of ['pointerdown', 'pointerup']) {
      stage.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', clientX: 40, clientY: 50, bubbles: true }))
    }
    expect(onPositionChange).toHaveBeenCalledExactlyOnceWith(20)
  })

  it('SignaturePad allows completing a required signature by typing a name without drawing strokes', () => {
    const state = new SignaturePadState('sig', { required: true })
    expect(state.view.inputRequired).toBe(true)
    const value = state.input('Олена Коваленко')
    expect(value).toContain('<svg')
    expect(value).toContain('Олена Коваленко')
    expect(state.view.name).toBe('Олена Коваленко')
    expect(state.view.error).toBe('')
  })

  it('FileViewer exposes zoom, rotate, and navigation tools as single-click buttons without mouse drag', () => {
    URL.createObjectURL = () => 'blob:image'
    URL.revokeObjectURL = () => {}
    document.body.innerHTML = `<section>
      <button type="button" data-file-action="next">Next file</button>
      <div class="file-viewer-stage"></div>
    </section>`
    const controller = new FileViewerController({
      files: [
        { src: new Blob(['a']), name: 'one.png', type: 'image/png' },
        { src: new Blob(['b']), name: 'two.png', type: 'image/png' },
      ],
    })
    const onIndexChange = vi.fn()
    const disconnect = controller.connect(document.querySelector('section')!, {
      onIndexChange,
      onFileError() {},
      render() {},
    })
    cleanups.push(disconnect)

    const toolActions = controller.view.tools.map(tool => tool.action)
    expect(toolActions).toEqual(expect.arrayContaining(['previous', 'next', 'zoom-in', 'zoom-out', 'zoom-reset', 'rotate']))
    expect(controller.view.tools.find(t => t.action === 'next')?.disabled).toBe(false)
    document.querySelector<HTMLButtonElement>('[data-file-action="next"]')!.click()
    expect(onIndexChange).toHaveBeenCalledWith(1)
    expect(controller.view.name).toBe('two.png')
    // The scrollbars of the stage reach every part of a zoomed page that dragging reaches.
    expect(readFileSync(resolve(import.meta.dirname, '../css/file-viewer.css'), 'utf8')).toMatch(/\.file-viewer-stage \{[^}]*overflow: auto;/)
  })
})
