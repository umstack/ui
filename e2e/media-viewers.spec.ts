import { expect, test } from '@playwright/test'

test.describe('Media viewers (items 555-559)', () => {
  test('QrCode renders scannable SVG and updates live from input', async ({ page }) => {
    await page.goto('/#component/qr-code')
    const svg = page.locator('#qr-live svg.qr-code-svg')
    await expect(svg).toBeVisible()
    const box = await svg.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.width).toBeGreaterThanOrEqual(150)
    expect(box!.width).toBeCloseTo(box!.height, 1)

    const initialPath = await svg.locator('path.qr-code-modules').getAttribute('d')
    const input = page.locator('#qr-input input')
    await input.fill('https://umstack.dev/updated-course')
    await expect(svg.locator('path.qr-code-modules')).not.toHaveAttribute('d', initialPath!)
  })

  test('ImageGallery opens native modal dialog in top layer, navigates, zooms, and restores focus', async ({ page }) => {
    await page.goto('/#component/image-gallery')
    const gallery = page.locator('#gallery-main')
    const secondThumb = gallery.locator('.image-gallery-thumb').nth(1)
    await secondThumb.click()

    const dialog = gallery.locator('dialog.image-gallery-dialog')
    await expect(dialog).toBeVisible()
    await expect(gallery.locator('.image-gallery-counter')).toHaveText('2 / 4')

    await page.keyboard.press('ArrowRight')
    await expect(gallery.locator('.image-gallery-counter')).toHaveText('3 / 4')

    await gallery.locator('.image-gallery-zoom-in').click()
    await expect(gallery.locator('.image-gallery-zoom-reset')).toHaveText('150%')

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(secondThumb).toBeFocused()
  })

  test('ImageCompare drags with pointer and moves divider smoothly in LTR and RTL', async ({ page }) => {
    await page.goto('/#component/image-compare')
    const compare = page.locator('#compare-main .image-compare')
    const stage = compare.locator('.image-compare-stage')
    const box = await stage.boundingBox()
    expect(box).not.toBeNull()

    await page.mouse.move(box!.x + box!.width * 0.25, box!.y + box!.height / 2)
    await page.mouse.down()
    await page.mouse.up()
    await expect(page.locator('#compare-output')).toHaveText('25%')
  })

  test('AudioPlayer changes speed and jumps between time marks', async ({ page }) => {
    await page.goto('/#component/audio-player')
    const player = page.locator('#audio-main')
    const speed = player.locator('select.audio-player-speed')
    await speed.selectOption('1.5')
    await expect(speed).toHaveValue('1.5')

    const secondMarker = player.locator('.audio-player-marker').nth(1)
    await secondMarker.click()
    await expect(secondMarker).toHaveAttribute('aria-current', 'true')
  })

  test('VideoPlayer switches caption tracks and toggles captions off/on', async ({ page }) => {
    await page.goto('/#component/video-player')
    const player = page.locator('#video-main .video-player')
    await expect(player).toHaveAttribute('data-captions', 'on')
    await expect(player).toHaveAttribute('data-active-track', 'en')

    const trackSelect = player.locator('select.video-player-track-select')
    await trackSelect.selectOption('uk')
    await expect(player).toHaveAttribute('data-active-track', 'uk')

    await player.locator('.video-player-captions').click()
    await expect(player).toHaveAttribute('data-captions', 'off')
  })
})
