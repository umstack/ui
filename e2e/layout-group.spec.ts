import { expect, test, type Locator, type Page } from '@playwright/test'

/** Put markup on a page that already registers the elements and loads their styles. */
async function mountFixture(page: Page, html: string) {
  await page.goto('/#split-tabs')
  await expect(page.locator('#split-demo [role="tablist"]')).toBeAttached()
  await page.evaluate(markup => {
    const fixture = document.createElement('div')
    fixture.id = 'fixture'
    fixture.innerHTML = markup
    document.body.prepend(fixture)
  }, html)
  return page.locator('#fixture')
}

/** Edges on the screen, without the rounding of `boundingBox`. */
const edges = (locator: Locator) => locator.evaluate(element => {
  const { top, right, bottom, left } = element.getBoundingClientRect()
  return { top, right, bottom, left }
})

test.describe('Layout group (610-618) real browser geometry and accessibility', () => {
  test('610 OverflowList collapses items to +N and exposes hidden items in keyboard menu', async ({ page }) => {
    await page.goto('/#overflow-list')
    const trigger = page.locator('#overflow-main .overflow-list-trigger')
    await expect(trigger).toBeVisible()
    await expect(trigger).toHaveText(/\+\d+/)
    await trigger.click()
    const menu = page.locator('#overflow-main .overflow-list-menu')
    await expect(menu).toBeVisible()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(menu).toBeHidden()
    await expect(page.locator('#overflow-status')).toContainText('Selected topic:')
  })

  test('610 OverflowList fits real widths, larger text and both directions', async ({ page }) => {
    await page.goto('/#overflow-list')
    const list = page.locator('#overflow-main .overflow-list')
    const range = page.locator('#overflow-width-range')
    /** Space left after the last entry on screen, and how many items are shown. */
    const fit = (root: Locator) => root.evaluate(element => {
      const track = element.querySelector('.overflow-list-track')!.getBoundingClientRect()
      const entries = [...element.querySelectorAll('.overflow-list-entry:not([hidden])')].map(entry => entry.getBoundingClientRect())
      return {
        shown: element.querySelectorAll('[data-overflow-item]:not([hidden])').length,
        inside: entries.every(entry => entry.left >= track.left - 1 && entry.right <= track.right + 1),
      }
    })
    const counts: number[] = []
    for (const width of [680, 420, 240]) {
      await range.fill(String(width))
      await expect.poll(async () => (await fit(list)).inside).toBe(true)
      counts.push((await fit(list)).shown)
    }
    expect(counts[0]).toBeGreaterThan(counts[1]!)
    expect(counts[1]).toBeGreaterThan(counts[2]!)

    // A late web font changes the items, not the list.
    await range.fill('420')
    await expect.poll(async () => (await fit(list)).shown).toBe(counts[1])
    await page.addStyleTag({ content: '.overflow-list-item { font-size: 1.75rem !important; }' })
    await expect.poll(async () => (await fit(list)).shown).toBeLessThan(counts[1]!)
    expect((await fit(list)).inside).toBe(true)

    const rtl = page.locator('#overflow-uk .overflow-list')
    await expect.poll(async () => (await fit(rtl)).inside).toBe(true)
    await expect(rtl.getByRole('button', { name: /^Показати ще/ })).toBeVisible()
  })

  test('610 OverflowList keeps keyboard focus on screen and skips hidden items', async ({ page }) => {
    await page.goto('/#overflow-list')
    const list = page.locator('#overflow-main .overflow-list')
    const range = page.locator('#overflow-width-range')
    const items = list.locator('.overflow-list-entry:not([hidden]) .overflow-list-item')
    const trigger = list.locator('.overflow-list-trigger')
    await range.fill('420')
    await expect(trigger).toBeVisible()
    await items.last().focus()
    await page.keyboard.press('Tab')
    await expect(trigger).toBeFocused()

    await items.last().focus()
    await page.locator('#overflow-stage').evaluate(stage => { stage.style.inlineSize = '200px' })
    await expect(trigger).toBeFocused()
    await page.keyboard.press('Enter')
    const menu = list.getByRole('menu')
    await expect(menu).toBeVisible()
    const box = await edges(menu)
    expect(box.left).toBeGreaterThanOrEqual(0)
    expect(box.right).toBeLessThanOrEqual(page.viewportSize()!.width)
  })

  test('611 ContainerVisibility toggles visibility by container width and removes hidden content from a11y tree', async ({ page }) => {
    await page.goto('/#container-visibility')
    const range = page.locator('#cv-width-range')
    // Wide (640px): above="sm" and min-width="600" visible; below="sm" hidden
    await range.fill('640')
    await range.dispatchEvent('input')
    await expect(page.getByText('Visible at ≥ 480px')).toBeVisible()
    await expect(page.getByText('Compact view')).toBeHidden()
    await expect(page.getByText('Custom pixel rule')).toBeVisible()

    // Narrow (340px): below="sm" visible; above="sm" and min-width="600" hidden from visual + a11y tree
    await range.fill('340')
    await range.dispatchEvent('input')
    await expect(page.getByText('Compact view')).toBeVisible()
    await expect(page.getByText('Visible at ≥ 480px')).toBeHidden()
    await expect(page.getByText('Custom pixel rule')).toBeHidden()
  })

  test('611 ContainerVisibility hides a range and takes hidden controls out of the Tab order', async ({ page }) => {
    const fixture = await mountFixture(page, `
      <button type="button">Before</button>
      <div id="stage"><um-container-visibility mode="hide" above="sm" below="lg"><button type="button">Outside the range</button></um-container-visibility></div>
      <button type="button">After</button>`)
    const inside = fixture.getByRole('button', { name: 'Outside the range' })
    for (const [width, visible] of [[400, true], [600, false], [900, true]] as const) {
      await fixture.locator('#stage').evaluate((stage, size) => { stage.style.inlineSize = `${size}px` }, width)
      await expect(inside).toBeVisible({ visible })
      await fixture.getByRole('button', { name: 'Before' }).focus()
      await page.keyboard.press('Tab')
      await expect(visible ? inside : fixture.getByRole('button', { name: 'After' })).toBeFocused()
    }
  })

  test('612 StickySection bars stick to the page and never cover the focused control', async ({ page }) => {
    await page.goto('/#sticky-section')
    const frame = page.locator('#sticky-frame')
    const header = frame.locator('.sticky-section-header')
    const footer = frame.locator('.sticky-section-footer')
    await frame.evaluate(element => { element.scrollTop = 200 })
    const frameTop = (await edges(frame)).top
    expect(Math.abs((await edges(header)).top - frameTop)).toBeLessThan(24)

    const expectClear = async () => {
      const focused = page.locator(':focus')
      await expect.poll(async () => {
        const [target, top, bottom] = await Promise.all([edges(focused), edges(header), edges(footer)])
        return target.top >= top.bottom - 1 && target.bottom <= bottom.top + 1
      }).toBe(true)
    }
    await frame.getByRole('button', { name: 'Open week 1', exact: true }).focus()
    for (let step = 0; step < 11; step++) { await page.keyboard.press('Tab'); await expectClear() }
    for (let step = 0; step < 11; step++) { await page.keyboard.press('Shift+Tab'); await expectClear() }
  })

  test('612 StickySection keeps focused body buttons completely clear of sticky header and footer', async ({ page }) => {
    await page.goto('/#sticky-section')
    const section = page.locator('section.sticky-section').first()
    const header = section.locator('header.sticky-section-header')
    const footer = section.locator('footer.sticky-section-footer')
    const lastBtn = section.getByRole('button', { name: 'Open week 12' })

    await lastBtn.focus()
    const [headerBox, footerBox, btnBox] = await Promise.all([
      header.boundingBox(),
      footer.boundingBox(),
      lastBtn.boundingBox(),
    ])
    expect(headerBox).not.toBeNull()
    expect(footerBox).not.toBeNull()
    expect(btnBox).not.toBeNull()
    expect(btnBox!.y).toBeGreaterThanOrEqual(headerBox!.y + headerBox!.height - 1)
    expect(btnBox!.y + btnBox!.height).toBeLessThanOrEqual(footerBox!.y + 1)
  })

  test('613 Masonry packs uneven cards while preserving sequential Tab order', async ({ page }) => {
    await page.goto('/#masonry')
    const masonry = page.locator('.masonry').first()
    await expect(masonry).toHaveAttribute('data-masonry-ready', '')
    const buttons = masonry.getByRole('button')
    await buttons.first().focus()
    await expect(buttons.nth(0)).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(buttons.nth(1)).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(buttons.nth(2)).toBeFocused()
  })

  test('613 Masonry places cards in reading order and follows a late image', async ({ page }) => {
    await page.goto('/#masonry')
    const wall = page.locator('.masonry').first()
    await expect(wall).toHaveAttribute('data-masonry-ready', '')
    const layout = () => wall.evaluate(element => {
      const boxes = [...element.children].map(card => card.getBoundingClientRect())
      const overlaps = boxes.some((a, i) => boxes.some((b, j) => j > i
        && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1))
      return { overlaps, ordered: boxes.every((box, i) => i === 0 || box.top >= boxes[i - 1]!.top - 1) }
    })
    await expect.poll(layout).toEqual({ overlaps: false, ordered: true })
    // An image without a size grows its card once it loads.
    await wall.locator('article').first().evaluate(card => {
      const image = document.createElement('div')
      image.style.blockSize = '260px'
      card.append(image)
    })
    await expect.poll(layout).toEqual({ overlaps: false, ordered: true })
  })

  test('614 SplitTabs chooses its form with CSS alone', async ({ page }) => {
    const markup = (width: number) => `
      <div style="inline-size:${width}px"><div class="split-tabs" data-breakpoint="md">
        <div class="split-tabs-tablist" role="tablist"><button role="tab" class="split-tabs-tab">One</button></div>
        <div class="split-tabs-panels">
          <section class="split-tabs-panel" data-side="start">First</section>
          <section class="split-tabs-panel" data-side="end" data-inactive="true">Second</section>
        </div>
      </div></div>`
    // Plain markup, as a server sends it: no script has set `data-mode`.
    const fixture = await mountFixture(page, markup(500) + markup(800))
    const [narrow, wide] = [fixture.locator('.split-tabs').nth(0), fixture.locator('.split-tabs').nth(1)]
    await expect(narrow.getByRole('tablist')).toBeVisible()
    await expect(narrow.getByText('Second')).toBeHidden()
    await expect(wide.locator('.split-tabs-tablist')).toBeHidden()
    await expect(wide.getByText('Second')).toBeVisible()
  })

  test('614 SplitTabs keeps the field in use on screen when columns become tabs', async ({ page }) => {
    await page.goto('/#split-tabs')
    const stage = page.locator('#split-stage')
    const demo = page.locator('#split-demo .split-tabs')
    const field = page.locator('#split-demo-check')
    await stage.evaluate(element => { element.style.inlineSize = '760px' })
    await expect(demo).toHaveAttribute('data-mode', 'split')
    await expect(demo.getByRole('region', { name: 'Checklist' })).toBeVisible()
    await field.focus()
    await stage.evaluate(element => { element.style.inlineSize = '420px' })
    await expect(demo).toHaveAttribute('data-mode', 'tabs')
    await expect(field).toBeFocused()
    await expect(demo.getByRole('tab', { name: 'Checklist' })).toHaveAttribute('aria-selected', 'true')
    await expect(demo.getByRole('tabpanel', { name: 'Checklist' })).toBeVisible()
  })

  test('614 SplitTabs turns two columns into tabs when narrow and keeps input state in both sides', async ({ page }) => {
    await page.goto('/#split-tabs')
    const note = page.locator('#split-demo-note')
    const check = page.locator('#split-demo-check')
    const tablist = page.locator('#split-demo [role="tablist"]')

    // Starts narrow (420px) -> tabs visible
    await expect(tablist).toBeVisible()
    await note.fill('Edited in narrow tab')
    await tablist.getByRole('tab', { name: 'Checklist' }).click()
    await expect(check).toBeVisible()
    await check.fill('Updated checklist state')

    // Widen container to 760px -> two columns, tablist hidden, both inputs visible with retained state
    const range = page.locator('#split-width-range')
    await range.fill('760')
    await range.dispatchEvent('input')
    await expect(tablist).toBeHidden()
    await expect(note).toBeVisible()
    await expect(check).toBeVisible()
    await expect(note).toHaveValue('Edited in narrow tab')
    await expect(check).toHaveValue('Updated checklist state')
  })

  test('615 SnapRow snaps cards with keyboard keys and updates visible position', async ({ page }) => {
    await page.goto('/#snap-row')
    const row = page.locator('#snap-row-main')
    const track = row.locator('.snap-row-track')
    const position = row.locator('.snap-row-position')
    await expect(position).toHaveText('1 / 5')
    await track.focus()
    await page.keyboard.press('ArrowRight')
    await expect(position).toHaveText('2 / 5')
    await page.keyboard.press('End')
    await expect(position).toHaveText('5 / 5')
  })

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`615 SnapRow scrolls the chosen card into place in ${dir}`, async ({ page }) => {
      const cards = Array.from({ length: 6 }, (_, index) => `<article style="block-size:60px">Card ${index + 1}</article>`).join('')
      const fixture = await mountFixture(page, `
        <div dir="${dir}" style="inline-size:500px;margin-inline-start:60px">
          <um-snap-row label="Cards" item-width="200" gap="10">${cards}</um-snap-row>
        </div>`)
      const track = fixture.locator('.snap-row-track')
      const position = fixture.locator('.snap-row-position')
      const next = fixture.getByRole('button', { name: 'Next card' })
      const previous = fixture.getByRole('button', { name: 'Previous card' })
      /** Distance between a card and the start or end of the row. */
      const gap = (index: number, side: 'start' | 'end') => track.evaluate((element, [card, edge, rtl]) => {
        const row = element.getBoundingClientRect()
        const box = element.children[card]!.getBoundingClientRect()
        const onLeft = (edge === 'start') !== rtl
        return Math.abs(onLeft ? box.left - row.left : row.right - box.right)
      }, [index, side, dir === 'rtl'] as const)

      await next.click()
      await expect(position).toHaveText('2 / 6')
      await expect.poll(() => gap(1, 'start')).toBeLessThan(3)

      // The end button keeps focus, and going back moves the row at once.
      await track.focus()
      await page.keyboard.press('End')
      await expect(position).toHaveText('6 / 6')
      await expect.poll(() => gap(5, 'end')).toBeLessThan(3)
      await expect(next).toHaveAttribute('aria-disabled', 'true')
      await previous.click()
      await expect(position).toHaveText('4 / 6')
      await expect.poll(() => gap(3, 'start')).toBeLessThan(3)

      // A swipe reports the card it stops at.
      await track.evaluate((element, sign) => element.scrollTo({ left: sign * 210, behavior: 'instant' }), dir === 'rtl' ? -1 : 1)
      await expect(position).toHaveText('2 / 6')
    })
  }

  test('615 SnapRow returns to the card of an owner that refuses a swipe', async ({ page }) => {
    const cards = Array.from({ length: 6 }, (_, index) => `<article style="block-size:60px">Card ${index + 1}</article>`).join('')
    const fixture = await mountFixture(page, `
      <div style="inline-size:500px"><um-snap-row label="Cards" item-width="200" gap="10" index="1">${cards}</um-snap-row></div>`)
    const track = fixture.locator('.snap-row-track')
    await expect.poll(() => track.evaluate(element => Math.round(element.scrollLeft))).toBe(210)
    await track.evaluate(element => element.scrollTo({ left: 630, behavior: 'instant' }))
    await expect.poll(() => track.evaluate(element => Math.round(element.scrollLeft))).toBe(210)
    await expect(fixture.locator('.snap-row-position')).toHaveText('2 / 6')
  })

  test('616 AutoHideHeader never covers the control that Shift+Tab reaches', async ({ page }) => {
    const rows = Array.from({ length: 20 }, (_, index) => `<p style="margin:0;block-size:44px"><button type="button">Row ${index + 1}</button></p>`).join('')
    const fixture = await mountFixture(page, `
      <div id="frame" style="block-size:300px;overflow-y:auto">
        <um-auto-hide-header scroll-target="nearest"><strong>Title</strong></um-auto-hide-header>${rows}
      </div>`)
    const header = fixture.locator('.auto-hide-header')
    await fixture.getByRole('button', { name: 'Row 20' }).focus()
    for (let step = 0; step < 15; step++) {
      await page.keyboard.press('Shift+Tab')
      await expect.poll(async () => {
        if (await header.getAttribute('data-hidden')) return true
        const [target, bar] = await Promise.all([edges(page.locator(':focus')), edges(header)])
        return target.top >= bar.bottom - 1
      }).toBe(true)
    }
  })

  test('616 AutoHideHeader hides on scroll down, returns on scroll up and focus, and stays with reduced motion', async ({ page }) => {
    await page.goto('/#auto-hide-header')
    const frame = page.locator('#auto-hide-frame')
    const header = page.locator('#auto-hide-demo header.auto-hide-header')
    await frame.evaluate(el => { el.scrollTop = 180 })
    await expect(header).toHaveAttribute('data-hidden', 'true')

    await header.getByRole('button', { name: 'Table of contents' }).focus()
    await expect(header).not.toHaveAttribute('data-hidden', 'true')

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.locator('body').click()
    await frame.evaluate(el => { el.scrollTop = 260 })
    await expect(header).not.toHaveAttribute('data-hidden', 'true')
  })

  test('617 Heading decouples semantic h2/h3 level from shared visual font size', async ({ page }) => {
    await page.goto('/#heading')
    const h2Size = await page.locator('h2.typography-heading').first().evaluate(el => Number.parseFloat(getComputedStyle(el).fontSize))
    const h3Size = await page.locator('h3.typography-heading').first().evaluate(el => Number.parseFloat(getComputedStyle(el).fontSize))
    expect(h3Size).toBeGreaterThan(h2Size)
  })

  test('617 Text shortens inline text inside its container', async ({ page }) => {
    const fixture = await mountFixture(page, `
      <div id="box" style="inline-size:160px"><um-text as="span" truncate>A long line of text that does not fit into the box</um-text></div>`)
    const [box, text] = await Promise.all([edges(fixture.locator('#box')), edges(fixture.locator('span.typography-text'))])
    expect(text.right).toBeLessThanOrEqual(box.right + 1)
    expect(await fixture.locator('span.typography-text').evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true)
  })

  test('618 VisuallyHidden focusable skip link expands to visible box on focus', async ({ page }) => {
    await page.goto('/#visually-hidden')
    const skipLink = page.getByRole('link', { name: 'Skip to course summary' })
    const hiddenBox = await page.locator('.visually-hidden').filter({ has: skipLink }).boundingBox()
    expect(hiddenBox!.width).toBeLessThanOrEqual(2)
    await skipLink.focus()
    const visibleBox = await skipLink.boundingBox()
    expect(visibleBox!.width).toBeGreaterThan(80)
    expect(visibleBox!.height).toBeGreaterThanOrEqual(24)
  })
})
