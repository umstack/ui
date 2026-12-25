import { afterEach, expect, it, onTestFinished, vi } from 'vitest'
import { countLogLevels, filterLogEntries, LogViewerController, parseLogLines } from '../log-viewer.js'
import type { LogEntry, LogViewerOptions } from '../log-viewer.js'

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

function setup(initial: LogViewerOptions) {
  const host = document.createElement('section')
  document.body.append(host)
  let options = initial
  const controller = new LogViewerController(host, () => options)
  controller.connect()
  onTestFinished(() => controller.disconnect())
  const viewport = host.querySelector<HTMLElement>('.log-viewer-viewport')!
  // jsdom has no layout: 20 pixels for each row, and a window of 100 pixels.
  Object.defineProperty(viewport, 'scrollHeight', { get: () => host.querySelectorAll('.log-viewer-row').length * 20, configurable: true })
  Object.defineProperty(viewport, 'clientHeight', { value: 100, configurable: true })
  controller.sync()
  return {
    host,
    viewport,
    jump: host.querySelector<HTMLButtonElement>('.log-viewer-jump')!,
    status: () => host.querySelector('.log-viewer-status')!.textContent,
    update(next: Partial<LogViewerOptions>) { options = { ...options, ...next }; controller.sync() },
    scrollTo(top: number) { viewport.scrollTop = top; viewport.dispatchEvent(new Event('scroll')) },
  }
}
const lines = (from: number, to: number): LogEntry[] =>
  Array.from({ length: to - from }, (_, index) => ({ id: String(from + index), level: 'info', message: `Line ${from + index}` }))

it('parses log text lines, counts levels, and matches Ukrainian apostrophes and ґ/г', () => {
  const entries = parseLogLines([
    '2026-12-25T10:00:00Z [INFO] Сервер запущено',
    '10:00:01 WARN: Повільний запит до ґрунтової бази',
    'ERROR: Зв’язок втрачено',
    'Plain message without prefix',
  ].join('\n'))
  expect(entries.map(e => e.level)).toEqual(['info', 'warn', 'error', 'info'])
  expect(entries[0]!.timestamp).toBe('2026-12-25T10:00:00Z')
  expect(countLogLevels(entries)).toEqual({ debug: 0, info: 2, warn: 1, error: 1 })

  const apostropheMatch = filterLogEntries(entries, new Set(['error']), "зв'язок")
  expect(apostropheMatch).toHaveLength(1)
  const letterMatch = filterLogEntries(entries, new Set(['warn']), 'грунтової')
  expect(letterMatch).toHaveLength(1)
})

it('reads a level only where a line really has one', () => {
  const levels = (text: string) => parseLogLines(text).map(entry => `${entry.level}: ${entry.message}`)
  expect(levels('[fatal] disk\nCRITICAL db\nTrace: x\nNOTICE y')).toEqual(['error: disk', 'error: db', 'debug: x', 'info: y'])
  // These words start a sentence.
  expect(levels('Error handling was added\nInfo desk opens\nERRORS: 0\n[server] up')).toEqual([
    'info: Error handling was added', 'info: Info desk opens', 'info: ERRORS: 0', 'info: [server] up',
  ])
  expect(parseLogLines('a\r\n\r\nb\r\n').map(entry => entry.message)).toEqual(['a', '', 'b'])
})

it('pauses follow-end when user scrolls up and resumes via jump-to-latest', () => {
  const host = document.createElement('section')
  document.body.append(host)
  const onFollowChange = vi.fn()
  let entries: { id: string; level: 'debug' | 'info' | 'warn' | 'error'; message: string }[] = Array.from({ length: 50 }, (_, i) => ({ id: String(i), level: 'info', message: `Line ${i}` }))
  const ctrl = new LogViewerController(host, () => ({ entries, onFollowChange }))
  ctrl.connect()

  const viewport = host.querySelector<HTMLElement>('.log-viewer-viewport')!
  Object.defineProperty(viewport, 'scrollHeight', { value: 1000, configurable: true })
  Object.defineProperty(viewport, 'clientHeight', { value: 200, configurable: true })
  viewport.scrollTop = 100
  viewport.dispatchEvent(new Event('scroll'))
  expect(onFollowChange).toHaveBeenCalledWith(false)

  entries = [...entries, { id: '50', level: 'error', message: 'Boom' }]
  ctrl.sync()
  const jump = host.querySelector<HTMLButtonElement>('.log-viewer-jump')!
  expect(jump.hidden).toBe(false)
  jump.click()
  expect(onFollowChange).toHaveBeenLastCalledWith(true)
  expect(viewport.scrollTop).toBe(800)

  ctrl.disconnect()
})

it('resumes when the reader scrolls back to the end, but not after the button paused it', () => {
  const onFollowChange = vi.fn()
  const { host, scrollTo, update } = setup({ entries: lines(0, 20), onFollowChange })
  scrollTo(100)
  scrollTo(300)
  expect(onFollowChange.mock.calls).toEqual([[false], [true]])
  host.querySelector<HTMLButtonElement>('.log-viewer-follow')!.click()
  scrollTo(100)
  scrollTo(300)
  expect(onFollowChange.mock.calls.slice(2)).toEqual([[false]])
  update({ entries: lines(0, 40) })
  expect(host.querySelector('.log-viewer-viewport')!.scrollTop).toBe(300)
})

it('counts new lines of a log with a fixed length and reads the news aloud once for each pause', () => {
  const { jump, status, scrollTo, update, viewport } = setup({ entries: lines(0, 20) })
  expect(viewport.getAttribute('aria-live')).toBe('off')
  scrollTo(0)
  update({ entries: lines(5, 25) })
  expect(jump.textContent).toBe('Jump to latest (5)')
  expect(status()).toBe('New log entries.')
  const said = document.createTreeWalker(jump.parentElement!.querySelector('.log-viewer-status')!).firstChild()
  update({ entries: lines(10, 30) })
  expect(jump.textContent).toBe('Jump to latest (10)')
  expect(jump.parentElement!.querySelector('.log-viewer-status')!.firstChild).toBe(said)
  expect(status()).toBe('New log entries.')

  jump.focus()
  jump.click()
  expect(jump.hidden).toBe(true)
  expect(document.activeElement).toBe(viewport)
  scrollTo(0)
  update({ entries: lines(15, 35) })
  // The same words again need a change, or a screen reader stays silent.
  expect(status()).toBe('New log entries.')
  expect(jump.textContent).toBe('Jump to latest (5)')
})

it('keeps rows and open details while old lines leave', () => {
  const details = (entry: LogEntry) => entry.id === '6' ? { ...entry, details: 'stack' } : entry
  const { host, update } = setup({ entries: lines(0, 10).map(details) })
  const toggle = host.querySelector<HTMLButtonElement>('.log-viewer-details-toggle')!
  toggle.focus()
  toggle.click()
  update({ entries: lines(4, 14).map(details) })
  expect(document.activeElement).toBe(toggle)
  expect(toggle.getAttribute('aria-expanded')).toBe('true')
  expect(host.querySelector('.log-viewer-details')!.textContent).toBe('stack')
  expect(toggle.closest('.log-viewer-row')!.querySelector('.log-viewer-number')!.textContent).toBe('7')

  // Another log starts from one again.
  update({ entries: lines(100, 103) })
  expect([...host.querySelectorAll('.log-viewer-number')].map(item => item.textContent)).toEqual(['1', '2', '3'])
})

it('changes only the first and the last row when a full log moves on', () => {
  const { host, update } = setup({ entries: lines(0, 1_000) })
  const changes: MutationRecord[] = []
  const observer = new MutationObserver(records => changes.push(...records))
  observer.observe(host.querySelector('.log-viewer-list')!, { childList: true, characterData: true, attributes: true, subtree: true })
  update({ entries: lines(1, 1_001) })
  changes.push(...observer.takeRecords())
  observer.disconnect()
  expect(changes).toHaveLength(2)
  expect(host.querySelector('.log-viewer-row:last-child .log-viewer-number')!.textContent).toBe('1001')
})

it('reads only the added part of a growing text', () => {
  const { host, update } = setup({ text: 'INFO one\nWARN tw' })
  const first = host.querySelector('.log-viewer-row')
  update({ text: 'INFO one\nWARN two\nERROR three\n' })
  expect(host.querySelector('.log-viewer-row')).toBe(first)
  expect([...host.querySelectorAll('.log-viewer-message')].map(item => item.textContent)).toEqual(['one', 'two', 'three'])
  update({ text: 'DEBUG new file' })
  expect([...host.querySelectorAll('.log-viewer-row')].map(item => item.textContent)).toEqual(['1Debugnew file'])
})

it('shows entries with a level it does not know, a repeated id, and marks with other lengths', () => {
  const entries = [
    { id: 'a', level: 'verbose', message: 'Зв’язок є' }, { id: 'a', level: 'info', message: "зв'язок" },
  ] as unknown as LogEntry[]
  const { host } = setup({ entries, query: 'звязок' })
  expect(host.querySelector('.log-viewer-summary')!.textContent).toBe('2 of 2')
  expect(host.querySelectorAll('.log-viewer-badge')[0]!.textContent).toBe('Info')
  expect([...host.querySelectorAll('mark')].map(mark => mark.textContent)).toEqual(['Зв’язок', "зв'язок"])
})

it('copies the shown lines with their levels and details', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
  const { host } = setup({
    entries: [{ level: 'error', timestamp: '10:00', source: 'db', message: 'Down', details: 'at x' }, { level: 'info', message: 'Up' }],
    levels: ['error'],
  })
  host.querySelector<HTMLButtonElement>('.log-viewer-copy')!.click()
  await Promise.resolve()
  expect(writeText).toHaveBeenCalledWith('10:00 [ERROR] db Down\nat x')
})
