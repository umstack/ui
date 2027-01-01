import { flushSync, mount, tick, unmount, type ComponentProps } from 'svelte'
import { afterEach, describe, expect, it } from 'vitest'
import Upload from '../src/Upload.svelte'
import Harness from './UploadHarness.svelte'
import { resetForm } from '../../core/test-support/reset-form.js'

type UploadProps = ComponentProps<typeof Upload>
let cleanup = async () => {}
const flush = async () => {
  flushSync()
  await tick()
  flushSync()
  await tick()
}

class FakeDataTransfer {
  private readonly list: File[] = []
  items = {
    add: (file: File) => {
      this.list.push(file)
    },
  }
  get files(): FileList {
    return Object.assign(this.list.slice(), {
      item: (index: number) => this.list[index] ?? null,
    }) as unknown as FileList
  }
}

const originalDataTransfer = globalThis.DataTransfer

afterEach(async () => {
  await cleanup()
  document.body.replaceChildren()
  if (originalDataTransfer === undefined) {
    delete (globalThis as Record<string, unknown>).DataTransfer
  } else {
    globalThis.DataTransfer = originalDataTransfer
  }
})

function setSelectedFiles(input: HTMLInputElement, files: File[]) {
  const fileList = Object.assign(files.slice(), {
    item: (index: number) => files[index] ?? null,
  }) as unknown as FileList
  let currentFiles: FileList = fileList
  Object.defineProperty(input, 'files', {
    configurable: true,
    get: () => currentFiles,
    set: (next: FileList) => {
      currentFiles = next
    },
  })
  input.dispatchEvent(new Event('change', { bubbles: true }))
}

async function setup(initial: UploadProps = {}) {
  globalThis.DataTransfer = FakeDataTransfer as unknown as typeof DataTransfer
  const container = document.createElement('div')
  document.body.append(container)
  const app = mount(Harness, { target: container, props: { initial } })
  cleanup = () => unmount(app)
  await flush()
  return {
    container,
    app,
    form: () => container.querySelector('form')!,
    wrapper: () => container.querySelector<HTMLElement>('.upload-wrapper')!,
    dropzone: () => container.querySelector<HTMLElement>('.upload-dropzone')!,
    input: () => container.querySelector<HTMLInputElement>('input[type="file"]')!,
    label: () => container.querySelector<HTMLLabelElement>('label.upload-label'),
    description: () => container.querySelector<HTMLElement>('.upload-description'),
    error: () => container.querySelector<HTMLElement>('.upload-error-message'),
  }
}

const hintIds = (container: Element) => [...container.querySelectorAll('.upload-dropzone-hint')].map(hint => hint.id).join(' ')

describe('Svelte Upload', () => {
  it('renders native file input, label, maxSize hint, and accepts valid files', async () => {
    const view = await setup({
      label: 'Documents',
      name: 'docs',
      accept: '.pdf,.txt',
      multiple: true,
      maxSize: 1024,
      maxFiles: 2,
      description: 'Upload up to 2 files.',
      'aria-describedby': 'upload-note',
    })

    const input = view.input()
    expect(input.type).toBe('file')
    expect(view.label()!.htmlFor).toBe(input.id)
    expect(input.accept).toBe('.pdf,.txt')
    expect(input.multiple).toBe(true)
    expect(view.container.textContent).toContain('Max size: 1 KB')
    expect(input.getAttribute('aria-describedby')).toBe(`upload-note ${view.description()!.id} ${hintIds(view.container)}`)
    expect(input.getAttribute('aria-invalid')).toBeNull()

    const ok = new File(['hello'], 'readme.txt', { type: 'text/plain' })
    setSelectedFiles(input, [ok])
    await flush()

    expect(Array.from(input.files ?? [])).toEqual([ok])
    expect(view.error()).toBeNull()
    expect(view.wrapper().dataset.invalid).toBeUndefined()
  })

  it('rejects disallowed file types, oversized files, and excess files while syncing accepted files back to input', async () => {
    const view = await setup({
      label: 'Images',
      accept: 'image/*',
      multiple: true,
      maxSize: 10,
      maxFiles: 1,
    })

    const input = view.input()
    const badType = new File(['abc'], 'script.js', { type: 'application/javascript' })
    setSelectedFiles(input, [badType])
    await flush()
    expect(view.error()?.textContent).toContain('this type of file is not accepted. Choose another type.')
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(view.wrapper().dataset.invalid).toBe('true')
    expect(input.getAttribute('aria-describedby')).toBe(`${hintIds(view.container)} ${view.error()!.id}`)

    const tooBig = new File(['0123456789abcdef'], 'big.png', { type: 'image/png' })
    setSelectedFiles(input, [tooBig])
    await flush()
    expect(view.error()?.textContent).toContain('file is too large')

    const validOne = new File(['123'], 'one.png', { type: 'image/png' })
    const extraTwo = new File(['456'], 'two.png', { type: 'image/png' })
    setSelectedFiles(input, [validOne, extraTwo])
    await flush()
    expect(view.error()?.textContent).toContain('too many files')
    expect(Array.from(input.files ?? [])).toEqual([validOne])

    // Selecting a single valid file clears previous rejection error
    setSelectedFiles(input, [validOne])
    await flush()
    expect(view.error()).toBeNull()
    expect(input.getAttribute('aria-invalid')).toBeNull()
  })

  it('enforces disabled guard and clears rejection state on native form reset', async () => {
    const view = await setup({
      name: 'receipt',
      accept: '.pdf',
      disabled: true,
    })

    const input = view.input()
    expect(input.disabled).toBe(true)
    expect(view.wrapper().dataset.disabled).toBe('true')
    expect(view.dropzone().dataset.disabled).toBe('true')
    expect(new FormData(view.form()).has('receipt')).toBe(false)

    view.app.update({ disabled: false })
    await flush()
    expect(input.disabled).toBe(false)

    const wrong = new File(['text'], 'note.txt', { type: 'text/plain' })
    setSelectedFiles(input, [wrong])
    await flush()
    expect(view.error()?.textContent).toContain('this type of file is not accepted. Choose another type.')

    delete (input as unknown as Record<string, unknown>).files
    await resetForm(view.form())
    await flush()
    expect(input.value).toBe('')
    expect(view.error()).toBeNull()
    expect(input.getAttribute('aria-invalid')).toBeNull()
  })
})
