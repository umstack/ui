// oxlint-disable-next-line typescript/triple-slash-reference
/// <reference path="./html-parity-cases.d.ts" />
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { I18nConfig } from '../src/i18n/context.js'
import { uk } from '../src/locales/uk.js'
import { htmlDifference } from './html-difference.js'
import { normalizeAdapterHtml, prepareParityPage, settle, type HtmlParityHarness } from './html-parity.js'

export interface TranslatedExampleHarness extends HtmlParityHarness {
  /** Gives the provider around the example another language. */
  update: (config: I18nConfig) => void | Promise<void>
}

const TEXT_ATTRIBUTES = ['alt', 'aria-description', 'aria-label', 'aria-placeholder', 'aria-roledescription', 'aria-valuetext', 'placeholder', 'title']

const words = (text: string) => text.replace(/https?:\S+/g, '').match(/[A-Za-z]{2,}/g) ?? []

/** Every text and accessible name of a page. */
function readTexts(container: Element): string[] {
  const texts: string[] = []
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node instanceof Element) {
      for (const name of TEXT_ATTRIBUTES) {
        const value = node.getAttribute(name)
        if (value) texts.push(value)
      }
    } else if (node.parentElement?.closest('script, style') === null && node.nodeValue?.trim()) {
      texts.push(node.nodeValue.trim())
    }
  }
  return texts
}

/** Two capital letters are the initials of a person. The others are names that Ukrainian readers see in Latin letters too. */
const SAME_IN_UKRAINIAN = /^(?:[A-Z]{2}|Ctrl|Tx|SHA)$/

/**
 * Texts of a Ukrainian page with no Ukrainian word and with an English one that the example did not pass itself.
 * An example that asks for English with its own `locale` gets it on every page.
 */
function untranslated(container: Element, source: string): string[] {
  // The example for Web is markup in a string.
  const code = source.replaceAll('\\n', ' ').replaceAll('\\"', '"')
  if (/\blocale(?:="| = ')en/.test(code)) return []
  const known = new Set(words(code))
  // A chart shortens a long name of the example to "Teachi…".
  const isCut = (text: string, word: string) => text.endsWith(`${word}…`) && [...known].some(name => name.startsWith(word))
  return [...new Set(readTexts(container).filter(text =>
    !/\p{Script=Cyrillic}/u.test(text) && words(text).some(word => !known.has(word) && !isCut(text, word) && !SAME_IN_UKRAINIAN.test(word))))]
}

/** Hidden live regions that speak while an example starts. What they said was spoken once, and nothing says it again. */
const PAST_MESSAGES = '.file-viewer-status'

function withoutPastMessages(container: Element): Element {
  for (const region of container.querySelectorAll(PAST_MESSAGES)) region.textContent = ''
  return container
}

/**
 * Renders every documented example inside a provider: a Ukrainian page has no English text of the library, and
 * a page that becomes Ukrainian while it is open ends up the same as one that started Ukrainian.
 */
export function translatedExamplesContract<Module>(
  adapter: string,
  cases: Record<string, unknown>,
  sources: Record<string, string>,
  mount: (example: Module, config: I18nConfig) => TranslatedExampleHarness | Promise<TranslatedExampleHarness>,
) {
  describe(`${adapter} translated examples`, () => {
    let mounted: TranslatedExampleHarness | undefined
    const locales = [uk]

    const finish = async ({ container, flush }: TranslatedExampleHarness) => {
      await flush()
      await vi.waitFor(() => expect(container.querySelector('[aria-busy="true"]')).toBeNull())
      await settle()
      await flush()
    }
    const open = async (example: unknown, locale: string) => {
      mounted = await mount(example as Module, { locale, locales })
      await finish(mounted)
      return mounted
    }
    const close = async () => {
      await mounted?.destroy()
      mounted = undefined
    }

    beforeEach(() => prepareParityPage())
    afterEach(close)

    for (const [name, example] of Object.entries(cases)) {
      it(`shows ${name} in the language of the page, also after it changes`, async () => {
        const { container } = await open(example, 'uk')
        const english = untranslated(container, sources[name] ?? '')
        const expected = normalizeAdapterHtml(withoutPastMessages(container))
        await close()
        document.body.replaceChildren()

        const page = await open(example, 'en')
        await page.update({ locale: 'uk', locales })
        await finish(page)
        const problems = [
          ...english.map(text => `English text on a Ukrainian page: ${text}`),
          ...htmlDifference(expected, normalizeAdapterHtml(withoutPastMessages(page.container))).map(line => `After the language changed: ${line}`),
        ]
        expect(problems, problems.join('\n')).toEqual([])
      })
    }
  })
}
