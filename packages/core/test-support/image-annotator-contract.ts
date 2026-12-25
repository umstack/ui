import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { formatImageAnnotations, parseImageAnnotations } from '../src/image-annotator.js'
import type { ImageAnnotatorOptions } from '../src/image-annotator.js'

export interface ImageAnnotatorContractProps extends Omit<ImageAnnotatorOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: string) => void
}

export interface ImageAnnotatorHarness {
  update(props: ImageAnnotatorContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

const sampleImage = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2dIAAAAASUVORK5CYII='

export function imageAnnotatorContract(
  adapter: string,
  mount: (host: HTMLElement, props: ImageAnnotatorContractProps) => ImageAnnotatorHarness | Promise<ImageAnnotatorHarness>,
  { controlled = true } = {},
) {
  describe(`${adapter} ImageAnnotator`, () => {
    let host: HTMLElement
    let app: ImageAnnotatorHarness | undefined
    const form = () => host.querySelector('form')!
    const part = <T extends Element = HTMLElement>(cls: string) => host.querySelector<T>(`.image-annotator-${cls}`)!
    const button = (action: string) => host.querySelector<HTMLButtonElement>(`.image-annotator-button[data-action="${action}"]`)!
    const toolButton = (tool: string) => host.querySelector<HTMLButtonElement>(`.image-annotator-button[data-tool="${tool}"]`)!
    const submitted = () => new FormData(form()).get('markup')
    const parsed = () => parseImageAnnotations(String(submitted() ?? ''))
    const settle = async () => {
      await app!.flush()
      await vi.advanceTimersByTimeAsync(0)
      await app!.flush()
    }
    const start = async (props: ImageAnnotatorContractProps) => {
      app = await mount(host, props)
      await app.flush()
      return app
    }
    const pointer = (type: string, x: number, y: number) => {
      const stage = part<HTMLElement>('stage')
      stage.getBoundingClientRect = () => new DOMRect(0, 0, 800, 500)
      part('svg').getBoundingClientRect = () => new DOMRect(0, 0, 800, 500)
      stage.setPointerCapture = () => {}
      const event = new MouseEvent(type, { bubbles: true, button: 0, clientX: x, clientY: y })
      Object.defineProperty(event, 'pointerId', { value: 1 })
      stage.dispatchEvent(event)
    }

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      host = document.createElement('div')
      document.body.append(host)
    })
    afterEach(async () => {
      await app?.destroy()
      app = undefined
      document.body.replaceChildren()
      vi.useRealTimers()
    })

    it('draws strokes, switches tools, adds keyboard text notes, and submits JSON before callback', async () => {
      const seen: Array<[string, FormDataEntryValue | null]> = []
      await start({
        name: 'markup',
        label: 'Inspection photo',
        src: sampleImage,
        onValueChange: value => seen.push([value, submitted()]),
      })

      pointer('pointerdown', 40, 50)
      pointer('pointermove', 120, 80)
      pointer('pointerup', 160, 100)
      await settle()
      expect(parsed()?.items).toHaveLength(1)
      expect(parsed()?.items[0]?.kind).toBe('path')
      expect(seen[0]![1]).toBe(seen[0]![0])

      // Keyboard text note alternative (no pointer required)
      const noteInput = part<HTMLInputElement>('note-input')
      noteInput.value = 'Тріщина зліва'
      noteInput.dispatchEvent(new Event('input', { bubbles: true }))
      button('add-note').click()
      await settle()
      expect(parsed()?.items).toHaveLength(2)
      expect(parsed()?.items[1]).toMatchObject({ kind: 'text', text: 'Тріщина зліва' })

      // Arrow tool
      toolButton('arrow').click()
      await settle()
      expect(toolButton('arrow').getAttribute('aria-pressed')).toBe('true')
      pointer('pointerdown', 100, 100)
      pointer('pointermove', 250, 200)
      pointer('pointerup', 250, 200)
      await settle()
      expect(parsed()?.items[2]?.kind).toBe('arrow')

      // Undo, redo, and clear
      button('undo').click()
      await settle()
      expect(parsed()?.items).toHaveLength(2)
      button('redo').click()
      await settle()
      expect(parsed()?.items).toHaveLength(3)
      button('clear').click()
      await settle()
      expect(submitted()).toBe('')
    })

    it('validates required annotations, resets cleanly, respects disabled/readOnly, and renders Ukrainian labels', async () => {
      const initial = formatImageAnnotations({
        src: sampleImage,
        width: 800,
        height: 500,
        items: [{ id: 'n1', kind: 'text', x: 80, y: 80, text: 'Позначка', color: '#e11d48', fontSize: 22 }],
      })
      await start({
        name: 'markup',
        label: 'Анотація',
        src: sampleImage,
        required: true,
        labels: { addNote: 'Додати підпис', clear: 'Очистити' },
      })
      expect(button('add-note').textContent?.trim()).toBe('Додати підпис')
      expect(form().checkValidity()).toBe(false)
      await settle()
      expect(part('error').textContent).toBe('Draw a mark or add a text note on the picture.')

      await app!.update({ name: 'markup', defaultValue: initial, disabled: true })
      form().reset()
      await settle()
      expect(submitted()).toBeNull()

      await app!.update({ name: 'markup', defaultValue: initial, readOnly: true })
      await settle()
      expect(parsed()?.items).toHaveLength(1)
      button('clear').click()
      await settle()
      expect(parsed()?.items).toHaveLength(1)
    })

    it.runIf(controlled)('respects controlled value ownership', async () => {
      const onValueChange = vi.fn()
      await start({ name: 'markup', src: sampleImage, value: '', onValueChange })
      const noteInput = part<HTMLInputElement>('note-input')
      noteInput.value = 'Check hinge'
      noteInput.dispatchEvent(new Event('input', { bubbles: true }))
      button('add-note').click()
      await settle()
      expect(onValueChange).toHaveBeenCalledOnce()
      expect(submitted()).toBe('')

      const accepted = onValueChange.mock.calls[0]![0] as string
      await app!.update({ name: 'markup', src: sampleImage, value: accepted, onValueChange })
      await settle()
      expect(parsed()?.items).toHaveLength(1)
    })
  })
}
