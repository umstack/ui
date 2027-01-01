import { describe, expect, it, vi } from 'vitest'
import { CameraCaptureState } from '../camera-capture.js'
import { createDictation } from '../dictation.js'
import { createI18nContext, defaultI18nContext } from '../i18n/index.js'
import { uk } from '../locales/uk.js'
import { createPasswordRules } from '../password-field.js'

const ukrainian = createI18nContext({ locale: 'uk', locales: [uk] })

describe('a new language while a component is open', () => {
  it('changes the words of an error that is already shown', async () => {
    const camera = new CameraCaptureState('photo', {})
    await camera.choosePhoto(new File(['text'], 'notes.txt', { type: 'text/plain' }))
    expect(camera.view.error).toBe('Choose a valid image file.')

    camera.sync({ i18n: ukrainian })
    expect(camera.view.error).toBe('Виберіть файл зображення.')
  })

  it('changes the message of a state hook and tells its component', () => {
    const dictation = createDictation()
    void dictation.start()
    expect(dictation.getSnapshot().error).toBe('Speech recognition is not supported on this device. Type the text instead.')

    const listener = vi.fn()
    dictation.subscribe(listener)
    dictation.setI18n(ukrainian)
    expect(listener).toHaveBeenCalledOnce()
    expect(dictation.getSnapshot().error).toBe('Цей пристрій не підтримує розпізнавання мовлення. Натомість введіть текст.')
    dictation.dispose()
  })
})

it('writes the ready password rules in the given language', () => {
  const texts = (i18n?: typeof ukrainian) => createPasswordRules({ minLength: 12, i18n }).map(rule => rule.label)
  expect(texts()).toContain('At least 12 characters')
  expect(texts(ukrainian)).toContain('Щонайменше символів: 12')
  // The browser asks for Ukrainian, but the page has no provider: nothing changes for it.
  expect(texts(defaultI18nContext('uk'))).toEqual(texts())
})
