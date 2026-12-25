// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import {
  accountInitials,
  buildAccountSwitcherView,
  buildHelpPanelView,
  megaMenuHasPanel,
  resolveAccountSwitcherValue,
  resolveHelpContext,
  resolveMegaMenuHref,
  type AccountSwitcherItem,
  type HelpPanelContext,
} from '../index.js'

describe('AccountSwitcher core', () => {
  const items: AccountSwitcherItem[] = [
    { value: 'knu', name: 'Київський університет', subtitle: 'Організація', group: 'Organizations', badge: 'Pro' },
    { value: 'lviv', name: 'Львівський інститут', subtitle: 'Організація', group: 'Organizations', href: '#org-lviv' },
    { value: 'olena', name: "Олена Коваль", subtitle: 'olena@example.edu', group: 'Accounts', disabled: true },
  ]

  it('derives initials and filters with Ukrainian apostrophe/case folding', () => {
    expect(accountInitials('Olena Koval')).toBe('OK')
    expect(accountInitials('Admin')).toBe('AD')
    expect(accountInitials('Test', 'xy')).toBe('XY')
    expect(accountInitials('')).toBe('?')

    const active = resolveAccountSwitcherValue(items, undefined, 'knu')
    const view = buildAccountSwitcherView({ items, searchable: true }, active, 'львів')
    expect(view.totalMatches).toBe(1)
    expect(view.groups[0]!.items[0]!.item.value).toBe('lviv')
    expect(view.groups[0]!.items[0]!.href).toBe('#org-lviv')
  })
})

describe('MegaMenu core', () => {
  it('distinguishes panel items from direct links and sanitizes hrefs', () => {
    expect(megaMenuHasPanel({ value: 'home', label: 'Home', href: '/' })).toBe(false)
    expect(megaMenuHasPanel({ value: 'fac', label: 'Faculties', columns: [{ links: [{ label: 'CS', href: '/cs' }] }] })).toBe(true)
    expect(resolveMegaMenuHref('/cs', false)).toBe('/cs')
    expect(resolveMegaMenuHref('/cs', true)).toBeUndefined()
    expect(resolveMegaMenuHref('javascript:alert(1)', false)).toBeUndefined()
  })
})

describe('HelpPanel core', () => {
  const contexts: HelpPanelContext[] = [
    { id: 'general', match: '*', title: 'Загальна довідка', fallback: true, articles: [{ id: 'a1', title: 'Початок роботи', body: 'Оберіть курс' }] },
    { id: 'courses', match: '/courses/*', title: 'Курси', articles: [{ id: 'c1', title: 'Запис на курс', body: 'Введіть код' }] },
    { id: 'grading', match: '/courses/grading', title: 'Оцінювання', articles: [{ id: 'g1', title: 'Шкала оцінок', body: '100-бальна шкала' }], links: [{ label: 'Bad', href: 'javascript:alert(1)' }, { label: 'Положення', href: '/docs/grading' }] },
  ]

  it('ranks exact match > longest glob prefix > fallback', () => {
    expect(resolveHelpContext(contexts, '/courses/grading')?.id).toBe('grading')
    expect(resolveHelpContext(contexts, '/courses/algorithms')?.id).toBe('courses')
    expect(resolveHelpContext(contexts, '/courses')?.id).toBe('courses')
    expect(resolveHelpContext(contexts, '/courses-archive')?.id).toBe('general')
    expect(resolveHelpContext(contexts, '/unknown')?.id).toBe('general')
    expect(resolveHelpContext([], '/any')).toBeUndefined()
  })

  it('filters across all topics when searching and strips unsafe doc URLs', () => {
    const view = buildHelpPanelView({ contexts, pageKey: '/courses/grading' }, '', 'current')
    expect(view.links).toEqual([{ label: 'Положення', href: '/docs/grading', external: false }])
    expect(view.articles.map(a => a.id)).toEqual(['g1'])

    const searched = buildHelpPanelView({ contexts, pageKey: '/courses/grading' }, 'початок', 'current')
    expect(searched.isSearching).toBe(true)
    expect(searched.articles.map(a => a.id)).toEqual(['a1'])
  })
})
