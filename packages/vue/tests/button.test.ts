import { createApp, h, nextTick, shallowReactive } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Button from '../src/Button.vue'

type ButtonProps = InstanceType<typeof Button>['$props'] & Record<string, unknown>

let cleanup = () => {}

afterEach(() => {
  cleanup()
  document.body.replaceChildren()
})

async function mountButton(
  initial: ButtonProps = {},
  slots: Record<string, () => unknown> = { default: () => 'Save' },
  withForm = false,
) {
  const props = shallowReactive<ButtonProps>({ ...initial })
  const container = document.createElement('div')
  document.body.append(container)
  const app = createApp({
    render: () => {
      const btn = h(Button, props, slots)
      return withForm ? h('form', [h('input', { name: 'note', value: 'initial' }), btn]) : btn
    },
  })
  app.mount(container)
  cleanup = () => app.unmount()
  await nextTick()
  return {
    container,
    props,
    form: () => container.querySelector('form'),
    button: () => container.querySelector<HTMLButtonElement>('button.btn'),
    link: () => container.querySelector<HTMLAnchorElement>('a.btn'),
    update: async (next: Partial<ButtonProps>) => {
      Object.assign(props, next)
      await nextTick()
    },
  }
}

describe('Vue Button', () => {
  it('handles clicks and defaults to type="button" without submitting a parent form', async () => {
    const onClick = vi.fn()
    const onSubmit = vi.fn((event: Event) => event.preventDefault())
    const view = await mountButton({ onClick }, { default: () => 'Action' }, true)
    view.form()!.addEventListener('submit', onSubmit)

    const button = view.button()!
    expect(button.type).toBe('button')
    expect(button.dataset.variant).toBe('solid')
    expect(button.dataset.color).toBe('default')
    expect(button.dataset.size).toBe('md')

    button.click()
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('submits and resets parent forms when type="submit" or type="reset"', async () => {
    const onSubmit = vi.fn((event: Event) => event.preventDefault())
    const submitView = await mountButton(
      { type: 'submit', name: 'intent', value: 'publish' },
      { default: () => 'Publish' },
      true,
    )
    const form = submitView.form()!
    form.addEventListener('submit', onSubmit)

    const button = submitView.button()!
    expect(button.type).toBe('submit')
    expect(button.name).toBe('intent')
    expect(button.value).toBe('publish')

    button.click()
    expect(onSubmit).toHaveBeenCalledTimes(1)

    cleanup()
    document.body.replaceChildren()

    const resetView = await mountButton({ type: 'reset' }, { default: () => 'Reset' }, true)
    const resetForm = resetView.form()!
    const input = resetForm.querySelector<HTMLInputElement>('input[name="note"]')!
    input.value = 'changed'
    expect(input.value).toBe('changed')

    resetView.button()!.click()
    expect(input.value).toBe('initial')
  })

  it('blocks clicks when disabled or loading and manages aria-busy and spinner placement', async () => {
    const onClick = vi.fn()
    const view = await mountButton(
      { disabled: true, onClick },
      { default: () => 'Submit' },
    )

    const button = view.button()!
    expect(button.disabled).toBe(true)
    expect(button.getAttribute('aria-busy')).toBeNull()
    button.click()
    expect(onClick).not.toHaveBeenCalled()

    await view.update({ disabled: false, loading: true, spinnerPlacement: 'start' })
    expect(button.disabled).toBe(true)
    expect(button.getAttribute('aria-busy')).toBe('true')
    const spinner = button.querySelector('.btn-spinner')!
    expect(spinner.getAttribute('aria-hidden')).toBe('true')
    expect(button.firstElementChild).toBe(spinner)

    button.click()
    expect(onClick).not.toHaveBeenCalled()

    await view.update({ spinnerPlacement: 'end' })
    expect(button.lastElementChild).toBe(button.querySelector('.btn-spinner'))

    await view.update({ loading: false })
    expect(button.disabled).toBe(false)
    expect(button.getAttribute('aria-busy')).toBeNull()
    expect(button.querySelector('.btn-spinner')).toBeNull()
    button.click()
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('supports custom spinner slot and icon-only accessible labels', async () => {
    const view = await mountButton(
      {
        iconOnly: true,
        loading: true,
        title: 'Refresh data',
        'aria-label': 'Refresh data',
        fullWidth: true,
        variant: 'bordered',
        color: 'primary',
        radius: 'full',
      },
      {
        spinner: () => h('span', { class: 'custom-spinner', 'aria-hidden': 'true' }, '...'),
        default: () => h('svg', { 'aria-hidden': 'true' }),
      },
    )

    const button = view.button()!
    expect(button.dataset.iconOnly).toBe('true')
    expect(button.dataset.fullWidth).toBe('true')
    expect(button.dataset.variant).toBe('bordered')
    expect(button.dataset.color).toBe('primary')
    expect(button.dataset.radius).toBe('full')
    expect(button.getAttribute('aria-label')).toBe('Refresh data')
    expect(button.title).toBe('Refresh data')
    expect(button.querySelector('.custom-spinner')?.textContent).toBe('...')
    expect(button.querySelector('.btn-spinner')).toBeNull()
  })

  it('renders an anchor for href when enabled and falls back to a disabled button when disabled or loading', async () => {
    const onClick = vi.fn((event: Event) => event.preventDefault())
    const view = await mountButton(
      { href: '/docs', variant: 'light', color: 'secondary', onClick },
      { default: () => 'Docs' },
    )

    const link = view.link()!
    expect(link).not.toBeNull()
    expect(view.button()).toBeNull()
    expect(link.getAttribute('href')).toBe('/docs')
    expect(link.dataset.variant).toBe('light')
    expect(link.dataset.color).toBe('secondary')
    link.click()
    expect(onClick).toHaveBeenCalledTimes(1)

    await view.update({ disabled: true })
    expect(view.link()).toBeNull()
    const disabledBtn = view.button()!
    expect(disabledBtn.disabled).toBe(true)
    expect(disabledBtn.getAttribute('href')).toBeNull()
    disabledBtn.click()
    expect(onClick).toHaveBeenCalledTimes(1)

    await view.update({ disabled: false, loading: true })
    expect(view.link()).toBeNull()
    const loadingBtn = view.button()!
    expect(loadingBtn.disabled).toBe(true)
    expect(loadingBtn.getAttribute('aria-busy')).toBe('true')
  })
})
