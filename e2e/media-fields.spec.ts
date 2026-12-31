import { expect, test } from '@playwright/test'

test.describe('Media form fields', () => {
  test('ImageCropper rotates, moves the frame with the keyboard, and submits the picture', async ({ page }) => {
    await page.goto('/#image-cropper')
    const field = page.locator('#demo-cropper')
    await expect(field).toBeVisible()
    await field.getByRole('button', { name: 'Rotate right 90°' }).click()
    await field.locator('.image-cropper-frame').focus()
    await page.keyboard.press('ArrowRight')
    await page.locator('um-form').first().getByRole('button', { name: 'Submit' }).click()
    await expect(page.locator('.preview__mount output').first()).toContainText('image/png')
  })

  test('CameraCapture keeps upload fallback visible without auto-opening camera', async ({ page }) => {
    await page.goto('/#camera-capture')
    const field = page.locator('#demo-camera')
    await expect(field.getByRole('button', { name: 'Open camera' })).toBeVisible()
    await expect(field.getByRole('button', { name: 'Upload photo' })).toBeEnabled()
    await expect(field.locator('.camera-capture-video')).toBeHidden()
  })

  test('VoiceRecorder shows timer, duration limit, and upload audio fallback', async ({ page }) => {
    await page.goto('/#voice-recorder')
    const field = page.locator('#demo-voice')
    await expect(field.locator('.voice-recorder-duration')).toHaveText('00:00')
    await expect(field.locator('.voice-recorder-limit')).toContainText('02:00')
    await expect(field.getByRole('button', { name: 'Upload audio' })).toBeEnabled()
  })

  test('BarcodeScanner allows manual input without a camera and submits the code', async ({ page }) => {
    await page.goto('/#barcode-scanner')
    const field = page.locator('#demo-scanner')
    const input = field.locator('.barcode-scanner-input')
    await input.fill('UA-E2E-9001')
    await page.locator('um-form').first().getByRole('button', { name: 'Submit' }).click()
    await expect(page.locator('.preview__mount output').first()).toContainText('Code: UA-E2E-9001')
  })

  test('BarcodeScanner scans a picture with the decoder of the application', async ({ page }) => {
    await page.goto('/#barcode-scanner')
    const field = page.locator('#demo-own-decoder')
    await expect(field.getByRole('button', { name: 'Scan with camera' })).toBeVisible()
    await field.locator('.barcode-scanner-file').setInputFiles('playground/public/photo-demo.svg')
    await expect(field.locator('.barcode-scanner-input')).toHaveValue('UA-2026-0042')
  })

  test('ImageAnnotator adds a keyboard text note, and submits the picture with its marks', async ({ page }) => {
    await page.goto('/#image-annotator')
    const field = page.locator('#demo-annotator')
    await field.locator('.image-annotator-note-input').fill('Corner scratch')
    await field.getByRole('button', { name: 'Add note' }).click()
    await expect(field.locator('.image-annotator-list')).toContainText('Corner scratch')
    await page.locator('um-form').first().getByRole('button', { name: 'Submit' }).click()
    await expect(page.locator('.preview__mount output').first()).toContainText('image/png')
  })
})
