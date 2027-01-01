import { expect, test } from '@playwright/test'

test('the component chooser gives one answer and keeps it when the language changes', async ({ page }) => {
  await page.goto('/#which-component')
  await expect(page.getByRole('heading', { level: 1, name: 'Which component do I need?' })).toBeVisible()
  await page.getByRole('button', { name: /See something on top of the page/ }).click()
  await page.locator('.chooser__option').first().click()
  const answer = page.locator('.chooser__result h2')
  await expect(answer).toBeFocused()
  await expect(page.locator('.chooser__card--best')).toHaveCount(1)

  await page.selectOption('#playground-language', 'uk')
  await expect(page.getByRole('heading', { level: 1, name: 'Який компонент мені потрібен?' })).toBeVisible()
  await expect(page.locator('.chooser__card--best')).toHaveCount(1)
})

test('a component page shows a good and a bad example', async ({ page }) => {
  await page.goto('/#button')
  await expect(page.locator('#section-good-bad .good-bad__card--good')).toBeVisible()
  await expect(page.locator('#section-good-bad .good-bad__card--bad')).toBeVisible()
})

test.describe('the example editor', () => {
  const editor = '.live-sandbox__textarea'
  const frame = 'iframe.live-sandbox__frame'

  test.beforeEach(async ({ page }) => {
    await page.goto('/#button')
    await page.getByText('Change the example and see the result').click()
    await expect(page.locator(frame)).toBeVisible()
  })

  test('runs changed code without access to the site or the network', async ({ page }) => {
    const sent: string[] = []
    page.on('request', request => {
      if (request.url().includes('outside.example')) sent.push(request.url())
    })
    // The browser also reports a request that it stops before sending.
    page.on('requestfailed', request => {
      const failure = request.failure()
      if (failure !== null && failure.errorText === 'csp') sent.splice(sent.indexOf(request.url()), 1)
    })
    expect((await page.locator(frame).getAttribute('sandbox'))?.split(' ')).not.toContain('allow-same-origin')
    await page.locator(editor).fill(`<um-button id="changed" color="danger">My text</um-button>
<script>
  const denied = {}
  const attempt = (name, run) => { try { run(); denied[name] = false } catch { denied[name] = true } }
  attempt('storage', () => localStorage.getItem('x'))
  attempt('cookie', () => document.cookie)
  attempt('page', () => window.parent.document.title)
  document.querySelector('#changed').dataset.denied = JSON.stringify(denied)
  new Image().src = 'https://outside.example/picture.png'
</script>`)
    await page.locator(editor).press('ControlOrMeta+Enter')
    const changed = page.frameLocator(frame).locator('#changed')
    await expect(changed).toContainText('My text')
    await expect(changed).toHaveAttribute('data-denied', '{"storage":true,"cookie":true,"page":true}')
    await expect(page.locator('.live-sandbox__error')).toContainText('no network access')
    expect(sent).toEqual([])
  })

  test('stops an endless loop and names its line', async ({ page }) => {
    await page.locator(editor).fill('<p>Text</p>\n<script>\nwhile (true) {}\n</script>')
    await page.locator('.live-sandbox__btn--primary').click()
    await expect(page.locator('.live-sandbox__error')).toContainText('line 3')
    await page.getByRole('button', { name: 'Restore the example' }).click()
    await expect(page.locator('.live-sandbox__error')).toBeHidden()
  })
})

test('changes can be narrowed to one component', async ({ page }) => {
  await page.goto('/#changelog')
  await expect(page.getByRole('heading', { level: 1, name: 'Changes by component' })).toBeVisible()
  const select = page.locator('#changelog-component')
  const slug = await select.locator('option').nth(1).getAttribute('value')
  await select.selectOption(slug)
  await expect(page.locator('.changelog__group-title')).toHaveCount(1)
})

test('the migration guide opens its second part with the keyboard and keeps it in the address', async ({ page }) => {
  await page.goto('/#migration')
  const sources = page.locator('input[name="migration-source"]')
  await expect(sources).toHaveCount(2)
  await sources.nth(0).focus()
  await page.keyboard.press('ArrowRight')
  await expect(sources.nth(1)).toBeFocused()
  await expect(sources.nth(1)).toBeChecked()
  await expect(page).toHaveURL(/#migration\/react-aria$/)
})

test('search inside the guides opens a guide', async ({ page }) => {
  await page.goto('/#guides')
  await page.locator('#guides-search-input').fill('showModal')
  const hit = page.locator('.guides__hit').first()
  await expect(hit).toBeVisible()
  await hit.click()
  await expect(page.locator('.guide-reader h1')).toBeVisible()
})

test('the same form works in all seven frameworks', async ({ page }) => {
  await page.goto('/#frameworks-compare')
  const tabs = page.locator('.compare__tab')
  await expect(tabs).toHaveCount(7)
  for (const tab of await tabs.all()) {
    await tab.click()
    const form = page.locator('.compare-screen__form')
    await form.getByLabel('Student name').fill('Olena Koval')
    await form.getByLabel('Study track').selectOption('data')
    await form.getByText('I agree to the course terms').click()
    await form.getByRole('button', { name: 'Enroll' }).click()
    await expect(form).toContainText('Olena Koval · Data analysis · reminders on')
    await form.getByRole('button', { name: 'Reset' }).click()
    await expect(form).not.toContainText('Olena Koval')
    await expect(form.getByLabel('Student name')).toHaveValue('')
    await expect(form.getByLabel('Study track')).toHaveValue('web')
    await expect(form.locator('input[name="reminders"]')).toBeChecked()
  }

  await page.getByRole('button', { name: 'Two side by side' }).click()
  await expect(page.locator('.compare-pane')).toHaveCount(2)
})
