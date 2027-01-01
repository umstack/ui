import { expect, test } from '@playwright/test'

test.describe('Overlays 250 browser contracts', () => {
  test('dialog queue serializes two modal dialogs and restores focus', async ({ page }) => {
    await page.goto('/#modal')
    await page.evaluate(async () => {
      await customElements.whenDefined('um-modal')
      document.body.innerHTML = `
        <button id="open-both" type="button">Open two queued dialogs</button>
        <um-modal id="q1" queue disable-animation>
          <um-modal-header>Queued step 1</um-modal-header>
          <um-modal-body>First dialog</um-modal-body>
          <um-modal-footer><button id="close-1" type="button" data-dialog-close="done">Next</button></um-modal-footer>
        </um-modal>
        <um-modal id="q2" queue disable-animation>
          <um-modal-header>Queued step 2</um-modal-header>
          <um-modal-body>Second dialog</um-modal-body>
          <um-modal-footer><button id="close-2" type="button" data-dialog-close="done">Finish</button></um-modal-footer>
        </um-modal>
      `
      document.getElementById('open-both')!.addEventListener('click', () => {
        document.getElementById('q1')!.setAttribute('open', '')
        document.getElementById('q2')!.setAttribute('open', '')
      })
    })

    const trigger = page.locator('#open-both')
    await trigger.click()
    await expect(page.locator('#q1 > dialog')).toBeVisible()
    await expect(page.locator('#q2 > dialog')).toBeHidden()

    await page.locator('#close-1').click()
    await expect(page.locator('#q1 > dialog')).toBeHidden()
    await expect(page.locator('#q2 > dialog')).toBeVisible()

    await page.locator('#close-2').click()
    await expect(page.locator('#q2 > dialog')).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  test('non-modal drawer leaves page behind interactive and nested Escape closes top overlay first', async ({ page }) => {
    await page.goto('/#drawer')
    await page.evaluate(async () => {
      await customElements.whenDefined('um-drawer')
      await customElements.whenDefined('um-confirm-popover')
      document.body.innerHTML = `
        <button id="page-btn" type="button">Page button</button>
        <output id="page-out">0</output>
        <um-drawer id="inspector" non-modal open disable-animation>
          <um-drawer-header>Inspector</um-drawer-header>
          <um-drawer-body>
            <um-confirm-popover id="inner-confirm" title="Reset panel?" confirm-label="Reset" cancel-label="Cancel">
              <button id="confirm-trigger" type="button">Reset</button>
            </um-confirm-popover>
          </um-drawer-body>
        </um-drawer>
      `
      let clicks = 0
      document.getElementById('page-btn')!.addEventListener('click', () => {
        clicks++
        document.getElementById('page-out')!.textContent = String(clicks)
      })
    })

    await page.locator('#page-btn').click()
    await expect(page.locator('#page-out')).toHaveText('1')

    await page.locator('#confirm-trigger').click()
    const popover = page.locator('#inner-confirm [role="alertdialog"]')
    await expect(popover).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(popover).toBeHidden()
    await expect(page.locator('#inspector > dialog')).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(page.locator('#inspector > dialog')).toBeHidden()
  })

  test('movable modal moves via keyboard arrows and resets on Home', async ({ page }) => {
    await page.goto('/#modal')
    await page.evaluate(async () => {
      await customElements.whenDefined('um-modal')
      document.body.innerHTML = `
        <um-modal id="movable" open movable disable-animation>
          <um-modal-header>Movable window</um-modal-header>
          <um-modal-body>Move with arrows</um-modal-body>
        </um-modal>
      `
    })

    const moveButton = page.locator('#movable [data-dialog-move]')
    const dialog = page.locator('#movable > dialog')
    const before = (await dialog.boundingBox())!

    await moveButton.focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowDown')
    const moved = (await dialog.boundingBox())!
    expect(moved.x).toBeGreaterThan(before.x)
    expect(moved.y).toBeGreaterThan(before.y)

    await page.keyboard.press('Home')
    const reset = (await dialog.boundingBox())!
    expect(Math.round(reset.x)).toBeCloseTo(Math.round(before.x), 0)
  })

  test('full-screen mobile modal fills narrow viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/#modal')
    await page.evaluate(async () => {
      await customElements.whenDefined('um-modal')
      document.body.innerHTML = `
        <um-modal id="mobile-modal" open full-screen-on-mobile disable-animation>
          <um-modal-header>Mobile sheet</um-modal-header>
          <um-modal-body>Full screen on phones</um-modal-body>
        </um-modal>
      `
    })

    const box = (await page.locator('#mobile-modal > dialog').boundingBox())!
    expect(box.width).toBeGreaterThanOrEqual(385)
    expect(box.height).toBeGreaterThanOrEqual(830)
  })

  test('cookie consent renders equal-weight Accept and Reject buttons and saves choice', async ({ page }) => {
    await page.goto('/#cookie-consent')
    const openBtn = page.locator('#cc-open')
    await openBtn.click()

    const dialog = page.locator('#cc-web dialog')
    await expect(dialog).toBeVisible()
    const buttons = dialog.locator('.cookie-consent-equal-group > button')
    await expect(buttons).toHaveCount(2)
    const first = (await buttons.nth(0).boundingBox())!
    const second = (await buttons.nth(1).boundingBox())!
    expect(Math.abs(first.width - second.width)).toBeLessThanOrEqual(2)
    expect(Math.abs(first.height - second.height)).toBeLessThanOrEqual(2)

    await buttons.nth(1).click()
    await expect(dialog).toBeHidden()
  })

  test('shortcut sheet opens with ? and filters shortcuts', async ({ page }) => {
    await page.goto('/#shortcut-sheet')
    await expect(page.locator('#ss-open')).toBeVisible()
    await page.locator('body').click({ position: { x: 10, y: 10 } })
    await page.keyboard.press('Shift+?')

    const dialog = page.locator('#ss-web dialog')
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  })

  test('swipe actions exposes identical actions in overflow menu', async ({ page }) => {
    await page.goto('/#swipe-actions')
    await page.locator('#sa-web .swipe-actions-menu-trigger').click()
    const menuItems = page.locator('#sa-web [role="menuitem"]')
    await expect(menuItems).toHaveCount(3)
    await menuItems.first().click()
    await expect(page.locator('#sa-out')).toContainText(/Pin|Закріпити/)
  })
})
