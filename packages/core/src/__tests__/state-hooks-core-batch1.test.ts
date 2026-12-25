import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createAsyncAction,
  createDelayedLoading,
  createFormDraft,
  createTableUrlState,
  createUnsavedChanges,
  extractSafeFormValues,
  parseTableUrlState,
  sanitizeFormDraft,
  serializeTableUrlState,
} from '../index.js'

function createMemoryStorage(initial: Record<string, string> = {}): Storage {
  const map = new Map(Object.entries(initial))
  return {
    get length() { return map.size },
    clear() { map.clear() },
    getItem(key: string) { return map.get(key) ?? null },
    key(index: number) { return Array.from(map.keys())[index] ?? null },
    removeItem(key: string) { map.delete(key) },
    setItem(key: string, value: string) { map.set(key, String(value)) },
  }
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
  window.history.replaceState(null, '', '/')
})

describe('UnsavedChangesController (619)', () => {
  it('blocks beforeunload only while dirty and releases the listener on clean or dispose', () => {
    const blocked: string[] = []
    const controller = createUnsavedChanges({
      onBlocked: reason => blocked.push(reason),
    })

    const fireBeforeUnload = () => {
      const event = new Event('beforeunload', { cancelable: true }) as BeforeUnloadEvent
      Object.defineProperty(event, 'returnValue', { value: undefined, writable: true })
      window.dispatchEvent(event)
      return event
    }

    expect(fireBeforeUnload().defaultPrevented).toBe(false)

    controller.markDirty()
    const blockedEvent = fireBeforeUnload()
    expect(blockedEvent.defaultPrevented).toBe(true)
    expect(blockedEvent.returnValue).toBe('')
    expect(blocked).toEqual(['beforeunload'])

    controller.markClean()
    expect(fireBeforeUnload().defaultPrevented).toBe(false)

    controller.markDirty()
    controller.dispose()
    expect(fireBeforeUnload().defaultPrevented).toBe(false)
  })

  it('guards in-app navigation and supports async confirmation dialogs', async () => {
    let resolveConfirm!: (value: boolean) => void
    const confirm = vi.fn(() => new Promise<boolean>((resolve) => { resolveConfirm = resolve }))
    const controller = createUnsavedChanges({
      dirty: true,
      message: 'Є незбережені зміни. Вийти?',
      confirm,
    })

    const navigated = vi.fn()
    const pending = controller.guardNavigation(navigated)
    expect(controller.getSnapshot().promptActive).toBe(true)
    expect(confirm).toHaveBeenCalledWith('Є незбережені зміни. Вийти?')

    // Second concurrent prompt is rejected while first is active
    expect(await controller.confirmLeave()).toBe(false)

    resolveConfirm(false)
    expect(await pending).toBe(false)
    expect(navigated).not.toHaveBeenCalled()
    expect(controller.getSnapshot().promptActive).toBe(false)

    // Allow navigation on retry
    confirm.mockResolvedValueOnce(true)
    expect(await controller.guardNavigation(navigated)).toBe(true)
    expect(navigated).toHaveBeenCalledTimes(1)

    // Clean form navigates immediately without prompting
    controller.markClean()
    expect(await controller.guardNavigation(navigated)).toBe(true)
    expect(confirm).toHaveBeenCalledTimes(2)
    expect(navigated).toHaveBeenCalledTimes(2)
    controller.dispose()
  })

  it('intercepts same-origin anchor clicks when interceptLinks is enabled', async () => {
    const confirm = vi.fn(() => true)
    const controller = createUnsavedChanges({
      dirty: true,
      interceptLinks: true,
      confirm,
    })
    const opened: string[] = []
    const openPage = (event: Event) => {
      if (event.defaultPrevented) return
      event.preventDefault()
      opened.push((event.target as HTMLAnchorElement).href)
    }
    document.body.addEventListener('click', openPage)

    const link = document.createElement('a')
    link.href = '/courses'
    document.body.append(link)

    const click = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })
    link.dispatchEvent(click)
    expect(click.defaultPrevented).toBe(true)
    await Promise.resolve()
    await Promise.resolve()
    expect(confirm).toHaveBeenCalledTimes(1)
    expect(opened).toEqual([link.href])
    document.body.removeEventListener('click', openPage)

    // Modified clicks (open in new tab) are not intercepted
    let ctrlWasPreventedByGuard = true
    const silenceNavigation = (e: Event) => {
      ctrlWasPreventedByGuard = e.defaultPrevented
      e.preventDefault()
    }
    link.addEventListener('click', silenceNavigation)
    const ctrlClick = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ctrlKey: true })
    link.dispatchEvent(ctrlClick)
    link.removeEventListener('click', silenceNavigation)
    expect(ctrlWasPreventedByGuard).toBe(false)

    controller.dispose()
  })

  it('is SSR safe when window is undefined', async () => {
    vi.stubGlobal('window', undefined)
    const controller = createUnsavedChanges({ dirty: true })
    expect(controller.isDirty()).toBe(true)
    expect(await controller.confirmLeave()).toBe(true)
    controller.dispose()
  })
})

describe('FormDraftController (620)', () => {
  it('saves, offers on later visit, restores, discards, and clears drafts with Ukrainian text', () => {
    let clock = 10_000
    const storage = createMemoryStorage()
    const first = createFormDraft<{ title: string; notes: string }>({
      key: 'course-form',
      version: 2,
      maxAgeMs: 60_000,
      storage,
      now: () => clock,
    })

    expect(first.getSnapshot().status).toBe('empty')
    expect(first.save({ title: 'Алгебра та геометрія', notes: 'Чернетка заняття' })).toBe(true)
    expect(first.getSnapshot().storageStatus).toBe('ok')
    expect(first.getSnapshot().savedAt).toBe(10_000)
    first.dispose()

    clock = 30_000
    const second = createFormDraft<{ title: string; notes: string }>({
      key: 'course-form',
      version: 2,
      maxAgeMs: 60_000,
      storage,
      now: () => clock,
    })

    expect(second.getSnapshot().status).toBe('available')
    expect(second.getSnapshot().hasDraft).toBe(true)
    expect(second.restore()).toEqual({ title: 'Алгебра та геометрія', notes: 'Чернетка заняття' })
    expect(second.getSnapshot().status).toBe('restored')
    expect(second.getSnapshot().hasDraft).toBe(false)

    second.clear()
    expect(storage.getItem('course-form')).toBeNull()
    expect(second.getSnapshot().status).toBe('empty')
    second.dispose()
  })

  it('discards drafts with mismatched version, expired age, or corrupted JSON', () => {
    const storage = createMemoryStorage()
    storage.setItem('v-draft', JSON.stringify({ version: 1, savedAt: 1000, data: { name: 'Old' } }))
    const versionMismatch = createFormDraft({ key: 'v-draft', version: 2, storage, now: () => 2000 })
    expect(versionMismatch.getSnapshot().status).toBe('version-mismatch')
    expect(versionMismatch.getSnapshot().hasDraft).toBe(false)
    expect(storage.getItem('v-draft')).toBeNull()
    versionMismatch.dispose()

    storage.setItem('age-draft', JSON.stringify({ version: 1, savedAt: 1000, data: { name: 'Stale' } }))
    const expired = createFormDraft({ key: 'age-draft', version: 1, maxAgeMs: 5000, storage, now: () => 6001 })
    expect(expired.getSnapshot().status).toBe('expired')
    expect(storage.getItem('age-draft')).toBeNull()
    expired.dispose()

    storage.setItem('bad-draft', '{not valid json')
    const corrupted = createFormDraft({ key: 'bad-draft', version: 1, storage })
    expect(corrupted.getSnapshot().status).toBe('corrupted')
    expect(storage.getItem('bad-draft')).toBeNull()
    corrupted.dispose()
  })

  it('never stores password inputs, file inputs, sensitive autocomplete fields, or File/Blob payloads', () => {
    const form = document.createElement('form')
    form.innerHTML = `
      <input name="email" value="olena@example.ua" />
      <input type="password" name="secret_entry" value="super-secret" />
      <input type="text" name="confirmPassword" value="super-secret" />
      <input type="text" name="otp" autocomplete="one-time-code" value="123456" />
      <input type="text" name="ignored" data-draft-ignore value="nope" />
      <input type="file" name="attachment" />
      <input type="checkbox" name="subscribe" checked />
      <input type="checkbox" name="tags" value="math" checked />
      <input type="checkbox" name="tags" value="history" />
      <textarea name="bio">Викладач</textarea>
    `
    const extracted = extractSafeFormValues(form)
    expect(extracted).toEqual({
      email: 'olena@example.ua',
      subscribe: true,
      tags: ['math'],
      bio: 'Викладач',
    })

    const file = new File(['hello'], 'photo.png', { type: 'image/png' })
    const sanitized = sanitizeFormDraft({
      title: 'Note',
      password: '123',
      avatar: file,
      attachments: [file, 'kept-ref'],
      nested: { userPassword: 'abc', safe: 'ok' },
    })
    expect(sanitized).toEqual({
      title: 'Note',
      attachments: ['kept-ref'],
      nested: { safe: 'ok' },
    })
  })

  it('handles full (QuotaExceededError) and blocked (SecurityError) storage gracefully', () => {
    const quotaError = Object.assign(new Error('Quota exceeded'), { name: 'QuotaExceededError' })
    const fullStorage = createMemoryStorage()
    fullStorage.setItem = () => { throw quotaError }

    const fullDraft = createFormDraft({ key: 'full', storage: fullStorage })
    expect(fullDraft.save({ name: 'Big' })).toBe(false)
    expect(fullDraft.getSnapshot().storageStatus).toBe('full')
    expect(fullDraft.getSnapshot().error).toBe(quotaError)
    fullDraft.dispose()

    const securityError = Object.assign(new Error('Blocked'), { name: 'SecurityError' })
    const blockedStorage = createMemoryStorage()
    blockedStorage.getItem = () => { throw securityError }
    blockedStorage.setItem = () => { throw securityError }

    const blockedDraft = createFormDraft({ key: 'blocked', storage: blockedStorage })
    expect(blockedDraft.getSnapshot().storageStatus).toBe('blocked')
    expect(blockedDraft.save({ name: 'Test' })).toBe(false)
    expect(blockedDraft.getSnapshot().storageStatus).toBe('blocked')
    blockedDraft.dispose()
  })

  it('supports debounced saving and writes waiting text on dispose', () => {
    vi.useFakeTimers()
    const storage = createMemoryStorage()
    const draft = createFormDraft({ key: 'debounced', storage, debounceMs: 300 })

    draft.save({ text: 'a' })
    draft.save({ text: 'ab' })
    expect(storage.getItem('debounced')).toBeNull()
    vi.advanceTimersByTime(299)
    expect(storage.getItem('debounced')).toBeNull()
    vi.advanceTimersByTime(1)
    expect(storage.getItem('debounced')).toContain('"text":"ab"')

    draft.save({ text: 'last words' })
    draft.dispose()
    vi.advanceTimersByTime(500)
    expect(storage.getItem('debounced')).toContain('"text":"last words"')
  })
})

describe('AsyncActionController (621)', () => {
  it('runs once, ignores double clicks while busy, and captures success and error state', async () => {
    let resolveFirst!: (value: string) => void
    const fn = vi.fn((label: string) => new Promise<string>((resolve) => {
      resolveFirst = () => resolve(`saved:${label}`)
    }))
    const onSuccess = vi.fn()
    const action = createAsyncAction(fn, { onSuccess })

    const p1 = action.run('course')
    const p2 = action.run('duplicate')
    expect(fn).toHaveBeenCalledTimes(1)
    expect(action.getSnapshot().busy).toBe(true)
    expect(action.getSnapshot().status).toBe('busy')
    expect(await p2).toBeUndefined()

    resolveFirst('done')
    expect(await p1).toBe('saved:course')
    expect(action.getSnapshot()).toMatchObject({
      status: 'success',
      busy: false,
      data: 'saved:course',
      error: undefined,
      runCount: 1,
    })
    expect(onSuccess).toHaveBeenCalledExactlyOnceWith('saved:course')

    const boom = new Error('Network error')
    const onError = vi.fn()
    action.setAction(async () => { throw boom }, { onError })
    expect(await action.run('fail')).toBeUndefined()
    expect(action.getSnapshot().status).toBe('error')
    expect(action.getSnapshot().error).toBe(boom)
    expect(onError).toHaveBeenCalledExactlyOnceWith(boom)
    action.dispose()
  })

  it('ignores late answers after cancel, reset, or dispose', async () => {
    let resolveRun!: (value: string) => void
    let rejectRun!: (reason: Error) => void
    const onSuccess = vi.fn()
    const onError = vi.fn()

    const action = createAsyncAction(
      (mode: 'resolve' | 'reject') => new Promise<string>((resolve, reject) => {
        if (mode === 'resolve') resolveRun = resolve
        else rejectRun = reject
      }),
      { onSuccess, onError },
    )

    const p1 = action.run('resolve')
    expect(action.signal?.aborted).toBe(false)
    action.cancel()
    expect(action.getSnapshot().busy).toBe(false)
    expect(action.getSnapshot().status).toBe('idle')

    resolveRun('late-value')
    expect(await p1).toBeUndefined()
    expect(action.getSnapshot().data).toBeUndefined()
    expect(onSuccess).not.toHaveBeenCalled()

    const p2 = action.run('reject')
    action.dispose()
    rejectRun(new Error('late-error'))
    expect(await p2).toBeUndefined()
    expect(onError).not.toHaveBeenCalled()
  })
})

describe('DelayedLoadingController (622)', () => {
  it('never shows spinner for fast operations shorter than delayMs', () => {
    vi.useFakeTimers()
    const controller = createDelayedLoading({ delayMs: 200, minDurationMs: 400 })

    controller.setLoading(true)
    vi.advanceTimersByTime(199)
    expect(controller.getSnapshot().visible).toBe(false)

    controller.setLoading(false)
    vi.advanceTimersByTime(500)
    expect(controller.getSnapshot().visible).toBe(false)
    controller.dispose()
  })

  it('shows spinner after delayMs and keeps it visible for at least minDurationMs', () => {
    vi.useFakeTimers()
    const controller = createDelayedLoading({ delayMs: 200, minDurationMs: 400 })

    controller.setLoading(true)
    vi.advanceTimersByTime(200)
    expect(controller.getSnapshot().visible).toBe(true)

    // Loading finishes 100 ms after spinner appeared -> must remain visible for 300 ms more
    vi.advanceTimersByTime(100)
    controller.setLoading(false)
    expect(controller.getSnapshot().visible).toBe(true)

    vi.advanceTimersByTime(299)
    expect(controller.getSnapshot().visible).toBe(true)
    vi.advanceTimersByTime(1)
    expect(controller.getSnapshot().visible).toBe(false)
    controller.dispose()
  })

  it('stays continuously visible if loading restarts during the minimum-duration grace period', () => {
    vi.useFakeTimers()
    const controller = createDelayedLoading({ delayMs: 150, minDurationMs: 400 })

    controller.setLoading(true)
    vi.advanceTimersByTime(150)
    expect(controller.getSnapshot().visible).toBe(true)

    vi.advanceTimersByTime(100)
    controller.setLoading(false)
    vi.advanceTimersByTime(100)
    controller.setLoading(true)
    vi.advanceTimersByTime(500)
    expect(controller.getSnapshot().visible).toBe(true)

    controller.setLoading(false)
    expect(controller.getSnapshot().visible).toBe(false)
    controller.dispose()
  })
})

describe('TableUrlStateController (624)', () => {
  const schema = {
    sortableColumns: ['name', 'credits', 'updatedAt'],
    filterKeys: ['q', 'status'],
    pageSizes: [10, 20, 50],
    maxPage: 500,
    defaults: { page: 1, pageSize: 20 },
  }

  it('ignores bad URL values and parses valid sort, filters, page, and pageSize', () => {
    const invalid = parseTableUrlState(
      '?sort=evil&dir=sideways&page=-4&pageSize=999&filter_unknown=1&filter_status=',
      schema,
    )
    expect(invalid).toEqual({
      sort: null,
      filters: {},
      page: 1,
      pageSize: 20,
    })

    const badPage = parseTableUrlState('?page=1.5&pageSize=abc&sort=name&dir=invalid', schema)
    expect(badPage).toEqual({
      sort: null,
      filters: {},
      page: 1,
      pageSize: 20,
    })

    // Valid direction with disallowed column must still be ignored
    expect(parseTableUrlState('?sort=evil&dir=asc', schema).sort).toBeNull()

    const valid = parseTableUrlState('?sort=credits&dir=desc&page=3&pageSize=50&filter_q=%D0%9A%D0%B8%D1%97%D0%B2&filter_status=active', schema)
    expect(valid).toEqual({
      sort: { column: 'credits', direction: 'desc' },
      filters: { q: 'Київ', status: 'active' },
      page: 3,
      pageSize: 50,
    })
  })

  it('preserves unrelated query parameters and omits defaults on serialization', () => {
    const serialized = serializeTableUrlState(
      { sort: { column: 'name', direction: 'asc' }, filters: { q: 'algebra' }, page: 1, pageSize: 20 },
      schema,
      '?utm_source=newsletter&page=4&sort=old',
    )
    const params = new URLSearchParams(serialized)
    expect(params.get('utm_source')).toBe('newsletter')
    expect(params.get('sort')).toBe('name')
    expect(params.get('dir')).toBe('asc')
    expect(params.get('filter_q')).toBe('algebra')
    expect(params.has('page')).toBe(false)
    expect(params.has('pageSize')).toBe(false)
  })

  it('syncs state with window history, resets page on sort/filter change, and listens to popstate', () => {
    window.history.replaceState(null, '', '/courses?tab=all&page=2&sort=name&dir=asc')
    const controller = createTableUrlState({ ...schema, historyMode: 'push' })

    expect(controller.getSnapshot()).toEqual({
      sort: { column: 'name', direction: 'asc' },
      filters: {},
      page: 2,
      pageSize: 20,
    })

    controller.setFilter('status', 'open')
    expect(controller.getSnapshot().page).toBe(1)
    expect(controller.getSnapshot().filters).toEqual({ status: 'open' })
    expect(new URLSearchParams(window.location.search).get('tab')).toBe('all')
    expect(new URLSearchParams(window.location.search).get('filter_status')).toBe('open')

    controller.toggleSort('name')
    expect(controller.getSnapshot().sort).toEqual({ column: 'name', direction: 'desc' })
    controller.toggleSort('name')
    expect(controller.getSnapshot().sort).toBeNull()

    // Invalid programmatic changes are ignored
    controller.setPage(0)
    controller.setPage(999)
    controller.setPageSize(13)
    controller.toggleSort('forbidden')
    expect(controller.getSnapshot().page).toBe(1)
    expect(controller.getSnapshot().pageSize).toBe(20)
    expect(controller.getSnapshot().sort).toBeNull()

    // Popstate updates state from address
    window.history.replaceState(null, '', '/courses?page=4&sort=credits&dir=desc')
    window.dispatchEvent(new PopStateEvent('popstate'))
    expect(controller.getSnapshot()).toEqual({
      sort: { column: 'credits', direction: 'desc' },
      filters: {},
      page: 4,
      pageSize: 20,
    })

    controller.dispose()
  })
})
