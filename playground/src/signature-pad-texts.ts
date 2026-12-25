import { parseSignature } from '@umstack/core'
import type { SignaturePadLabels } from '@umstack/core'
import { getContentLocale } from './i18n'

/** Demo texts in the page language, shared by the Web preview and every framework example. */
interface SignaturePadTexts {
  label: string
  description: string
  labels: Partial<SignaturePadLabels>
  submit: string
  reset: string
  /** Says what a submitted value holds. */
  describe(value: unknown): string
}

const describe = (none: string, drawn: string, typed: string) => (value: unknown) => {
  const signature = parseSignature(typeof value === 'string' ? value : '')
  if (signature?.kind === 'typed') return `${typed}: ${signature.name}`
  return signature?.kind === 'drawn' ? drawn : none
}

const en: SignaturePadTexts = {
  label: 'Parent signature',
  description: 'Draw with a mouse, finger, or pen, or type your name.',
  labels: {},
  submit: 'Submit signature',
  reset: 'Reset signature',
  describe: describe('Not signed', 'Signed with a drawing', 'Signed with a typed name'),
}

const uk: SignaturePadTexts = {
  label: 'Підпис одного з батьків',
  description: 'Намалюйте підпис мишею, пальцем чи пером або введіть своє ім’я.',
  labels: {
    field: 'Підпис',
    hint: 'Підпишіть тут',
    type: 'Або введіть своє ім’я',
    undo: 'Скасувати',
    clear: 'Очистити',
    empty: 'Немає підпису',
    drawn: 'Намальований підпис',
    typed: 'Введений підпис',
    required: 'Намалюйте підпис або введіть своє ім’я.',
  },
  submit: 'Надіслати підпис',
  reset: 'Скинути підпис',
  describe: describe('Не підписано', 'Підписано малюнком', 'Підписано введеним ім’ям'),
}

export const signaturePadTexts = (): SignaturePadTexts => getContentLocale() === 'uk' ? uk : en
