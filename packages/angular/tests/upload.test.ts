import '@angular/compiler'
import {
  Component,
  createComponent,
  provideZonelessChangeDetection,
  signal,
} from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { afterEach, describe, expect, it } from 'vitest'
import { UmUpload } from '../dist/upload.js'

const cleanups: Array<() => void> = []

afterEach(() => {
  for (const cleanup of cleanups.splice(0).reverse()) cleanup()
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

async function render<T>(component: new () => T) {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const host = document.createElement('div')
  document.body.append(host)
  const ref = createComponent(component, { environmentInjector: app.injector, hostElement: host })
  app.attachView(ref.hostView)
  app.tick()
  await Promise.resolve()
  app.tick()
  cleanups.push(() => {
    ref.destroy()
    app.destroy()
  })
  return { app, host, ref }
}

describe('Angular UmUpload', () => {
  it('renders native file input linked to label, placeholder, hint/accept fallback, and ARIA error/description ids', async () => {
    const errorMessage = signal<string | undefined>(undefined)
    const hint = signal<string | undefined>(undefined)
    const placeholder = signal<string | undefined>(undefined)

    class Host {
      errorMessage = errorMessage
      hint = hint
      placeholder = placeholder
    }
    Component({
      standalone: true,
      imports: [UmUpload],
      template: `
        <form>
          <um-upload
            name="attachments"
            label="Attachments"
            accept=".pdf,.png"
            description="PDF or PNG only."
            aria-describedby="external-help"
            [multiple]="true"
            [required]="true"
            [placeholder]="placeholder()"
            [hint]="hint()"
            [errorMessage]="errorMessage()"
          />
        </form>
      `,
    })(Host)

    const { app, host } = await render(Host)
    const wrapper = host.querySelector<HTMLElement>('.upload-wrapper')!
    const input = host.querySelector<HTMLInputElement>('input[type="file"]')!
    const label = host.querySelector<HTMLLabelElement>('label.upload-label')!
    const desc = host.querySelector<HTMLElement>('.upload-description')!

    expect(input.type).toBe('file')
    expect(input.id).not.toBe('')
    expect(label.htmlFor).toBe(input.id)
    expect(input.name).toBe('attachments')
    expect(input.accept).toBe('.pdf,.png')
    expect(input.multiple).toBe(true)
    expect(input.required).toBe(true)
    expect(wrapper.dataset.required).toBe('true')
    expect(host.querySelector('.upload-dropzone-text')?.textContent?.trim()).toBe('Drop files here or click to browse')
    expect(host.querySelector('.upload-dropzone-hint')?.textContent?.trim()).toBe('.pdf,.png')
    expect(input.getAttribute('aria-invalid')).toBeNull()
    expect(input.getAttribute('aria-describedby')).toBe(`external-help ${desc.id} ${host.querySelector('.upload-dropzone-hint')!.id}`)

    placeholder.set('Choose invoice')
    hint.set('Max 5 MB')
    errorMessage.set('Attachment required')
    app.tick()

    const err = host.querySelector<HTMLElement>('.upload-error-message')!
    expect(host.querySelector('.upload-dropzone-text')?.textContent?.trim()).toBe('Choose invoice')
    expect(host.querySelector('.upload-dropzone-hint')?.textContent?.trim()).toBe('Max 5 MB')
    expect(err.textContent?.trim()).toBe('Attachment required')
    expect(wrapper.dataset.invalid).toBe('true')
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(input.getAttribute('aria-describedby')).toBe(`external-help ${desc.id} ${host.querySelector('.upload-dropzone-hint')!.id} ${err.id}`)
  })

  it('accepts file selection on native input and resets on native form reset', async () => {
    class Host {}
    Component({
      standalone: true,
      imports: [UmUpload],
      template: `<form><um-upload name="docs" [multiple]="true" /></form>`,
    })(Host)

    const { host } = await render(Host)
    const form = host.querySelector('form')!
    const input = host.querySelector<HTMLInputElement>('input[type="file"]')!

    const first = new File(['one'], 'one.txt', { type: 'text/plain' })
    const second = new File(['two'], 'two.pdf', { type: 'application/pdf' })
    attachFiles(input, [first, second])
    expect(Array.from(input.files ?? [])).toEqual([first, second])

    delete (input as unknown as Record<string, unknown>).files
    form.reset()
    expect(input.value).toBe('')
    expect(input.files?.length ?? 0).toBe(0)
  })

  it('applies disabled state across wrapper, dropzone, and input and forwards explicit ARIA labels', async () => {
    const disabled = signal(true)

    class Host {
      disabled = disabled
    }
    Component({
      standalone: true,
      imports: [UmUpload],
      template: `
        <form>
          <um-upload
            name="avatar"
            aria-label="Upload avatar"
            aria-labelledby="avatar-heading"
            [disabled]="disabled()"
          />
        </form>
      `,
    })(Host)

    const { app, host } = await render(Host)
    const form = host.querySelector('form')!
    const wrapper = host.querySelector<HTMLElement>('.upload-wrapper')!
    const dropzone = host.querySelector<HTMLElement>('.upload-dropzone')!
    const input = host.querySelector<HTMLInputElement>('input[type="file"]')!

    expect(input.disabled).toBe(true)
    expect(wrapper.dataset.disabled).toBe('true')
    expect(dropzone.dataset.disabled).toBe('true')
    expect(input.getAttribute('aria-label')).toBe('Upload avatar')
    expect(input.getAttribute('aria-labelledby')).toBe('avatar-heading')
    expect(new FormData(form).has('avatar')).toBe(false)

    disabled.set(false)
    app.tick()
    expect(input.disabled).toBe(false)
    expect(wrapper.dataset.disabled).toBeUndefined()
    expect(dropzone.dataset.disabled).toBeUndefined()
  })
})
