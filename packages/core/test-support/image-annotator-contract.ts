import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ImageAnnotationDocument, ImageAnnotationItem, ImageAnnotatorOptions } from '../src/image-annotator.js'
import type { MediaFakes } from './media-fakes.js'
import { chooseFile, installMediaFakes, namedPicture, pictureFile, readDrawing, submittedValue } from './media-fakes.js'

export interface ImageAnnotatorContractProps extends Omit<ImageAnnotatorOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: ImageAnnotationDocument | null) => void
}

export interface ImageAnnotatorHarness {
  update(props: ImageAnnotatorContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

const note = (id: string, text: string): ImageAnnotationItem => ({ id, kind: 'text', x: 100, y: 100, text, color: '#e11d48', fontSize: 28 })
const stored = (...items: ImageAnnotationItem[]): ImageAnnotationDocument => ({ source: '/stored.png', width: 1000, height: 500, items })

export function imageAnnotatorContract(
  adapter: string,
  mount: (host: HTMLElement, props: ImageAnnotatorContractProps) => ImageAnnotatorHarness | Promise<ImageAnnotatorHarness>,
  { controlled = true } = {},
) {
  describe(`${adapter} ImageAnnotator`, () => {
    let host: HTMLElement
    let app: ImageAnnotatorHarness | undefined
    let fakes: MediaFakes
    const form = () => host.querySelector('form')!
    const part = <T extends Element = HTMLElement>(cls: string) => host.querySelector<T>(`.image-annotator-${cls}`)!
    const all = <T extends Element = HTMLElement>(cls: string) => [...host.querySelectorAll<T>(`.image-annotator-${cls}`)]
    const file = () => part<HTMLInputElement>('file')
    const button = (action: string) => host.querySelector<HTMLButtonElement>(`.image-annotator-button[data-action="${action}"]`)!
    const names = () => all('item').map(item => item.textContent?.trim())
    const submitted = () => submittedValue(form(), 'markup')
    const marks = async () => (await readDrawing(submitted())).marks
    const settle = async () => {
      for (let round = 0; round < 3; round++) {
        await app?.flush()
        fakes.loadPictures()
        await vi.advanceTimersByTimeAsync(0)
      }
      await app?.flush()
    }
    const press = async (action: string) => {
      button(action).click()
      await settle()
    }
    const pick = async (tool: string) => {
      host.querySelector<HTMLButtonElement>(`.image-annotator-button[data-tool="${tool}"]`)!.click()
      await settle()
    }
    const write = async (text: string) => {
      const input = part<HTMLInputElement>('note-input')
      input.value = text
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await press('add-note')
    }
    /** The picture is 500 x 250 on the page and 1000 x 500 in drawing units. */
    const pointer = (type: string, x: number, y: number, pointerId = 1) => {
      part('svg').getBoundingClientRect = () => new DOMRect(0, 0, 500, 250)
      const stage = part('stage')
      stage.setPointerCapture = () => {}
      stage.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, button: 0, clientX: x, clientY: y }), { pointerId }))
    }
    const draw = async (...points: [number, number][]) => {
      pointer('pointerdown', ...points[0]!)
      for (const point of points.slice(1)) pointer('pointermove', ...point)
      pointer('pointerup', ...points.at(-1)!)
      await settle()
    }
    const key = async (item: Element, name: string, shiftKey = false) => {
      item.dispatchEvent(new KeyboardEvent('keydown', { key: name, shiftKey, bubbles: true, cancelable: true }))
      await settle()
    }
    const start = async (props: ImageAnnotatorContractProps) => {
      app = await mount(host, { name: 'markup', ...props })
      await settle()
      return app
    }
    const change = async (props: ImageAnnotatorContractProps) => {
      await app!.update({ name: 'markup', ...props })
      await settle()
    }

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      fakes = installMediaFakes()
      fakes.publish('/stored.png', namedPicture(4, 2))
      host = document.createElement('div')
      document.body.append(host)
    })
    afterEach(async () => {
      await app?.destroy()
      app = undefined
      document.body.replaceChildren()
      fakes.restore()
      vi.useRealTimers()
    })

    it('sends the picture together with its marks as one file, before the callback', async () => {
      const seen: [ImageAnnotationDocument | null, FormDataEntryValue | null][] = []
      await start({ label: 'Inspection photo', src: '/stored.png', onValueChange: value => seen.push([value, submitted()]) })
      // Without marks the stored picture is unchanged, so there is nothing to send.
      expect(submitted()).toBeNull()

      await pick('rect')
      await draw([50, 50], [100, 75])
      await pick('arrow')
      await draw([0, 0], [100, 0])
      await write('Тріщина зліва')
      expect(seen).toHaveLength(3)
      expect(seen[0]![1]).toBeInstanceOf(File)
      const drawing = await readDrawing(submitted())
      expect(drawing.pixels).toEqual(['a1 b1 c1 d1', 'a2 b2 c2 d2'])
      expect(drawing.marks).toEqual([
        'rect 100 100 100 50 #e11d48 4',
        'stroke M0 0L200 0 #e11d48 4',
        'fill M200 0L184.4 9L184.4 -9Z #e11d48',
        'text Тріщина зліва 60 50 #e11d48',
      ])
      expect(part('svg').getAttribute('aria-label')).toBe('Marks: Box 1, Arrow 1, Тріщина зліва')
      expect(names()).toEqual(['Box 1', 'Arrow 1', 'Тріщина зліва'])
    })

    it('draws with one finger at a time and drops a stroke the browser cancelled', async () => {
      await start({ src: '/stored.png' })
      pointer('pointerdown', 10, 10)
      pointer('pointermove', 60, 10)
      expect(part('live').getAttribute('d')).toMatch(/^M20 20/)
      pointer('pointerdown', 200, 200, 2)
      pointer('pointerup', 200, 200, 2)
      pointer('pointerup', 60, 10)
      await settle()
      expect(names()).toEqual(['Drawing 1'])
      expect((await marks())[0]).toMatch(/^stroke M20 20.*120 20 /)

      pointer('pointerdown', 10, 10)
      pointer('pointermove', 60, 10)
      pointer('pointercancel', 60, 10)
      await settle()
      expect(names()).toEqual(['Drawing 1'])
    })

    it('puts a shape where the person taps, for people who cannot drag', async () => {
      await start({ src: '/stored.png' })
      await pick('rect')
      await draw([250, 125])
      expect(await marks()).toEqual(['rect 350 175 300 150 #e11d48 4'])
      // At an edge the whole shape stays inside the picture.
      await draw([500, 0])
      expect((await marks())[1]).toBe('rect 700 0 300 150 #e11d48 4')
    })

    it('adds, moves, resizes and removes marks with the keyboard alone', async () => {
      await start({ src: '/stored.png' })
      expect(button('add-shape').hidden).toBe(true)
      await pick('rect')
      await press('add-shape')
      expect(await marks()).toEqual(['rect 350 175 300 150 #e11d48 4'])

      const item = part('item')
      item.focus()
      await key(item, 'ArrowRight')
      await key(item, 'ArrowDown')
      await key(item, 'ArrowRight', true)
      expect(await marks()).toEqual(['rect 370 185 320 150 #e11d48 4'])
      expect(part('status').textContent).toBe('Box 1: 53% from the left, 52% from the top')
      expect(document.activeElement).toBe(part('item'))
      // All steps of one move are one step back.
      await press('undo')
      expect(await marks()).toEqual(['rect 350 175 300 150 #e11d48 4'])

      await write('first')
      await write('second')
      const remove = all('remove-item')[1]!
      expect(remove.getAttribute('aria-label')).toBe('Remove first')
      remove.focus()
      remove.click()
      await settle()
      expect(names()).toEqual(['Box 1', 'second'])
      expect(document.activeElement?.getAttribute('aria-label')).toBe('Remove second')
    })

    it('adds a note with Enter without sending the form', async () => {
      await start({ src: '/stored.png' })
      const input = part<HTMLInputElement>('note-input')
      input.value = 'Check hinge'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
      input.dispatchEvent(enter)
      await settle()
      expect(enter.defaultPrevented).toBe(true)
      expect(names()).toEqual(['Check hinge'])
      expect(part<HTMLInputElement>('note-input').value).toBe('')
    })

    it('undoes and redoes every change, and forgets the undone ones after a new mark', async () => {
      await start({ src: '/stored.png' })
      await write('one')
      await write('two')
      await press('clear')
      expect(submitted()).toBeNull()
      await press('undo')
      expect(names()).toEqual(['one', 'two'])
      await press('undo')
      await press('undo')
      expect(names()).toEqual([])
      expect(button('undo').getAttribute('aria-disabled')).toBe('true')
      await press('redo')
      expect(names()).toEqual(['one'])
      await write('three')
      await press('redo')
      expect(names()).toEqual(['one', 'three'])
    })

    it('gives new marks their own names after a stored value', async () => {
      const onValueChange = vi.fn()
      await start({ defaultValue: stored(note('item-1', 'A'), note('item-2', 'B')), onValueChange })
      all('remove-item')[0]!.click()
      await settle()
      await write('C')
      const { items } = onValueChange.mock.lastCall![0] as ImageAnnotationDocument
      expect(items.map(item => item.kind === 'text' && item.text)).toEqual(['B', 'C'])
      expect(new Set(items.map(item => item.id)).size).toBe(2)
    })

    it('starts over with a chosen picture, and undo brings the old one back with its marks', async () => {
      await start({ defaultValue: stored(note('n1', 'A')) })
      const chosen = pictureFile('new.jpg', namedPicture(2, 2), 'image/jpeg')
      chooseFile(file(), chosen)
      expect(form().checkValidity()).toBe(false)
      await settle()
      expect(names()).toEqual([])
      expect([(submitted() as File).name, (submitted() as File).type]).toEqual(['new.jpg', 'image/jpeg'])
      expect((await readDrawing(submitted())).pixels).toEqual(['a1 b1', 'a2 b2'])
      await press('undo')
      expect(names()).toEqual(['A'])
      expect((await readDrawing(submitted())).pixels).toEqual(['a1 b1 c1 d1', 'a2 b2 c2 d2'])
      expect(fakes.liveUrls()).toEqual([])

      chooseFile(file(), pictureFile('broken.png'))
      await settle()
      expect(part('error').textContent).toBe('Choose a valid image file.')
      expect(names()).toEqual(['A'])
    })

    it('explains a picture from a site that forbids copies and stops the form instead of losing the marks', async () => {
      fakes.publish('https://other.example/a.png', namedPicture(4, 2), { open: false })
      await start({ src: 'https://other.example/a.png' })
      expect(form().checkValidity()).toBe(true)
      await write('Look here')
      expect(submitted()).toBeNull()
      expect(part('error').textContent).toContain('another site')
      expect(form().checkValidity()).toBe(false)
    })

    it('ignores marks before there is a picture', async () => {
      const onValueChange = vi.fn()
      await start({ onValueChange })
      await write('Nowhere')
      await draw([10, 10], [60, 60])
      expect(onValueChange).not.toHaveBeenCalled()
      expect(part<HTMLInputElement>('note-input').value).toBe('Nowhere')
      expect(part('empty').hidden).toBe(false)
    })

    it('requires a mark, restores the default on reset, and leaves a disabled field out', async () => {
      await start({ label: 'Анотація', src: '/stored.png', required: true, labels: { addNote: 'Додати підпис' } })
      expect(button('add-note').textContent?.trim()).toBe('Додати підпис')
      // Typed text that was not added is not a mark.
      const input = part<HTMLInputElement>('note-input')
      input.value = 'draft'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      expect(form().checkValidity()).toBe(false)
      await settle()
      expect(part('error').textContent).toBe('Draw a mark or add a text note on the picture.')
      expect(file().getAttribute('aria-describedby')).toContain(part('error').id)
      await write('done')
      expect(form().checkValidity()).toBe(true)
      expect(part('error').hidden).toBe(true)
      await app!.destroy()

      const initial = stored(note('n1', 'Позначка'))
      await start({ defaultValue: initial })
      await press('clear')
      form().reset()
      await settle()
      expect(names()).toEqual(['Позначка'])
      expect(button('undo').getAttribute('aria-disabled')).toBe('true')
      await change({ defaultValue: initial, disabled: true })
      expect(submitted()).toBeNull()
      await change({ defaultValue: initial, readOnly: true })
      expect(await marks()).toHaveLength(1)
      await press('clear')
      await key(part('item'), 'ArrowRight')
      expect(await marks()).toEqual(['text Позначка 100 100 #e11d48'])
    })

    it('shows each colour on its button and draws with the chosen one', async () => {
      const shown = () => all('color').map(swatch => [swatch.getAttribute('aria-label'), swatch.style.backgroundColor])
      const [ink, sun, sea] = [{ value: '#112233', label: 'Ink' }, { value: '#ffcc00', label: 'Sun' }, { value: '#0066ff', label: 'Sea' }]
      await start({ src: '/stored.png', colors: [ink, sun] })
      expect(shown()).toEqual([['Ink', 'rgb(17, 34, 51)'], ['Sun', 'rgb(255, 204, 0)']])
      await change({ src: '/stored.png', colors: [sun, sea] })
      expect(shown()).toEqual([['Sun', 'rgb(255, 204, 0)'], ['Sea', 'rgb(0, 102, 255)']])
      all('color')[1]!.click()
      await settle()
      await write('Leak')
      expect(await marks()).toEqual(['text Leak 60 50 #0066ff'])
    })

    it('makes a large result smaller without moving the marks', async () => {
      fakes.publish('/large.png', namedPicture(4000, 2000))
      await start({ src: '/large.png', maxDimension: 800 })
      await write('here')
      expect(await readDrawing(submitted())).toMatchObject({ width: 800, height: 400, marks: ['text here 60 50 #e11d48'] })
    })

    it.runIf(controlled)('shows and sends only what the owner of a controlled value accepts', async () => {
      const onValueChange = vi.fn()
      const props = { src: '/stored.png', onValueChange }
      await start({ ...props, value: null })
      await write('Check hinge')
      expect(onValueChange).toHaveBeenCalledOnce()
      expect(submitted()).toBeNull()
      await change({ ...props, value: onValueChange.mock.calls[0]![0] as ImageAnnotationDocument })
      expect(names()).toEqual(['Check hinge'])
      await press('undo')
      expect(onValueChange).toHaveBeenLastCalledWith(null)
      expect(names()).toEqual(['Check hinge'])
      await change({ ...props, value: null })
      expect(names()).toEqual([])
      await press('redo')
      expect((onValueChange.mock.lastCall![0] as ImageAnnotationDocument).items).toHaveLength(1)
    })

    it('frees the address of the picture on unmount', async () => {
      await start({})
      chooseFile(file(), pictureFile('a.png', namedPicture(2, 2)))
      await settle()
      expect(fakes.liveUrls()).toHaveLength(1)
      await app!.destroy()
      app = undefined
      expect(fakes.liveUrls()).toEqual([])
    })
  })
}
