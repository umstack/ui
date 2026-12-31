// @vitest-environment node
import { render } from 'svelte/server'
import { describe, expect, it } from 'vitest'
import SsrFixture from './SsrFixture.svelte'

describe('Svelte 5 SSR (node environment without browser globals)', () => {
  it('runs without window or document globals', () => {
    expect(typeof window).toBe('undefined')
    expect(typeof document).toBe('undefined')
  })

  it('renders core components to valid HTML with expected attributes, labels, and ARIA wiring', () => {
    const { body } = render(SsrFixture)

    expect(body).toContain('<button')
    expect(body).toContain('type="submit"')
    expect(body).toContain('data-color="primary"')
    expect(body).toContain('Save changes')
    expect(body).toContain('href="/guide"')
    expect(body).toContain('Read guide')

    expect(body).toContain('role="alert"')
    expect(body).toContain('Heads up')
    expect(body).toContain('Session expires soon.')
    expect(body).toContain('aria-label="Dismiss"')

    expect(body).toContain('class="badge"')
    expect(body).toContain('<bdi>5</bdi>')
    expect(body).toContain('Inbox')

    expect(body).toContain('class="input-label"')
    expect(body).toContain('Email')
    expect(body).toContain('value="ada@example.com"')
    expect(body).toContain('aria-invalid="true"')
    expect(body).toContain('Required field')

    expect(body).toContain('class="textarea-label"')
    expect(body).toContain('Notes')
    expect(body).toContain('Max 200 chars')

    expect(body).toContain('role="switch"')
    expect(body).toContain('Enable alerts')

    expect(body).toContain('type="checkbox"')
    expect(body).toContain('Accept terms')

    expect(body).toContain('<select')
    expect(body).toContain('Country')
    expect(body).toContain('Ukraine')
    expect(body).toContain('Poland')

    expect(body).toContain('role="tablist"')
    expect(body).toContain('aria-label="Account sections"')
    expect(body).toContain('id="account-tabs-tab-profile"')
    expect(body).toContain('aria-controls="account-tabs-panel-profile"')
    expect(body).toContain('aria-selected="true"')
    expect(body).toContain('id="account-tabs-panel-profile"')
    expect(body).toContain('aria-labelledby="account-tabs-tab-profile"')
    expect(body).toContain('Profile content')
    expect(body).toContain('Security content')

    expect(body).toContain('<details')
    expect(body).toContain('FAQ 1')
    expect(body).toContain('Answer 1')
    expect(body).toContain('FAQ 2')
    expect(body).toContain('aria-disabled="true"')
  })
})
