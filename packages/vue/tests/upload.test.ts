import { createApp, h, nextTick, shallowReactive } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import Upload from '../src/Upload.vue'
import { resetForm } from '../../core/test-support/reset-form.js'

type UploadProps = InstanceType<typeof Upload>['$props'] & Record<string, unknown>

let cleanup = () => {}

afterEach(() => {
  cleanup()
  document.body.replaceChildren()
})

function attachFiles(input: HTMLInputElement, files: File[]) {
  const fileList = Object.assign(files.slice(), {
    item: (index: number) => files[index] ?? null,
  }) as unknown as FileList
  Object.defineProperty(input, 'files', {
    configurable: true,
    value: fileList,
  })
  input.dispatchEvent(new Event('change', { bubbles: true }))
}

async function mountUpload(initial: UploadProps = {}) {
  const props = shallowReactive<UploadProps>({ ...initial })
  const container = document.createElement('div')
  document.body.append(container)
  const app = createApp({
    render: () => h('form', [h(Upload, props)]),
  })
  app.mount(container)
  cleanup = () => app.unmount()
  await nextTick()
  return {
    container,
    props,
    form: () => container.querySelector('form')!,
    wrapper: () => container.querySelector<HTMLElement>('.upload-wrapper')!,
    dropzone: () => container.querySelector<HTMLElement>('.upload-dropzone')!,
    input: () => container.querySelector<HTMLInputElement>('input[type="file"]')!,
    label: () => container.querySelector<HTMLLabelElement>('label.upload-label'),
    description: () => container.querySelector<HTMLElement>('.upload-description'),
    error: () => container.querySelector<HTMLElement>('.upload-error-message'),
    hint: () => container.querySelector<HTMLElement>('.upload-dropzone-hint'),
    update: async (next: Partial<UploadProps>) => {
      Object.assign(props, next)
      await nextTick()
    },
  }
}

describe('Vue Upload', () => {
  it('renders native file input linked to label, placeholder, accept/hint fallback, and ARIA descriptions', async () => {
    const view = await mountUpload({
      label: 'Attachments',
      name: 'docs',
      accept: '.pdf,.png',
      multiple: true,
      required: true,
      description: 'PDF or PNG files.',
      ariaDescribedby: 'external-help',
    })

    const input = view.input()
    const label = view.label()!
    const desc = view.description()!

    expect(input.type).toBe('file')
    expect(input.id).not.toBe('')
    expect(label.htmlFor).toBe(input.id)
    expect(input.name).toBe('docs')
    expect(input.accept).toBe('.pdf,.png')
    expect(input.multiple).toBe(true)
    expect(input.required).toBe(true)
    expect(view.wrapper().dataset.required).toBe('true')
    expect(view.dropzone().querySelector('.upload-dropzone-text')?.textContent).toBe('Drop files here or click to browse')
    expect(view.hint()?.textContent).toBe('.pdf,.png')
    expect(input.getAttribute('aria-invalid')).toBeNull()
    expect(input.getAttribute('aria-describedby')).toBe(`external-help ${desc.id} ${view.hint()!.id}`)

    await view.update({
      placeholder: 'Select invoice',
      hint: 'Up to 5 MB',
      errorMessage: 'File is required',
    })

    const err = view.error()!
    expect(view.dropzone().querySelector('.upload-dropzone-text')?.textContent).toBe('Select invoice')
    expect(view.hint()?.textContent).toBe('Up to 5 MB')
    expect(err.textContent).toBe('File is required')
    expect(view.wrapper().dataset.invalid).toBe('true')
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(input.getAttribute('aria-describedby')).toBe(`external-help ${desc.id} ${view.hint()!.id} ${err.id}`)
  })

  it('tracks selected files on the native input and clears on form reset', async () => {
    const view = await mountUpload({ name: 'upload', multiple: true })
    const input = view.input()
    const form = view.form()

    const first = new File(['hello'], 'notes.txt', { type: 'text/plain' })
    const second = new File(['world'], 'report.pdf', { type: 'application/pdf' })
    attachFiles(input, [first, second])

    expect(Array.from(input.files ?? [])).toEqual([first, second])

    // Re-enable default writable files property behavior for native form reset check
    delete (input as unknown as Record<string, unknown>).files
    await resetForm(form)
    await nextTick()
    expect(input.value).toBe('')
    expect(input.files?.length ?? 0).toBe(0)
  })

  it('applies disabled state across wrapper, dropzone, and native input and forwards explicit ARIA labels', async () => {
    const view = await mountUpload({
      name: 'avatar',
      disabled: true,
      ariaLabel: 'Upload profile picture',
      ariaLabelledby: 'avatar-heading',
    })

    const input = view.input()
    expect(input.disabled).toBe(true)
    expect(view.wrapper().dataset.disabled).toBe('true')
    expect(view.dropzone().dataset.disabled).toBe('true')
    expect(input.getAttribute('aria-label')).toBe('Upload profile picture')
    expect(input.getAttribute('aria-labelledby')).toBe('avatar-heading')
    expect(new FormData(view.form()).has('avatar')).toBe(false)

    await view.update({ disabled: false })
    expect(input.disabled).toBe(false)
    expect(view.wrapper().dataset.disabled).toBeUndefined()
    expect(view.dropzone().dataset.disabled).toBeUndefined()
  })
})
