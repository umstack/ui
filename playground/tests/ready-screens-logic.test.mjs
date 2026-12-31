import './support/source-modules.mjs'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SCREEN_NAMES, screenBaseName } from '../src/ready-screens-names.ts'
import { countText, formatDate, loadScreen } from '../src/screens/screen.ts'

const screens = Object.fromEntries(await Promise.all(SCREEN_NAMES.map(async name =>
  [name, await import(`../src/screens/${name}/${name}.ts`)])))
const textsOf = name => Object.entries(screens[name]).find(([key]) => key.endsWith('Texts'))[1]
const sample = async (name, locale = 'en') =>
  (await screens[name][`load${screenBaseName(name)}`](locale, new AbortController().signal)).data

/** Every text with its path. Functions get a sample value, so their words are read as well. */
function* textsIn(value, path = '') {
  if (typeof value === 'string') yield [path, value]
  else if (typeof value === 'function') yield [path, String(value('1', '2'))]
  else if (value && typeof value === 'object') for (const [key, item] of Object.entries(value)) yield* textsIn(item, `${path}.${key}`)
}

test('every screen has the same texts in English and Ukrainian', () => {
  for (const name of SCREEN_NAMES) {
    const { en, uk } = textsOf(name)
    const english = new Map(textsIn(en))
    const ukrainian = new Map(textsIn(uk))
    assert.deepEqual([...ukrainian.keys()], [...english.keys()], name)
    for (const [path, text] of ukrainian) {
      // Values, a file name, and texts that are made only of the given words.
      if (path.endsWith('.value') || ['.file', '.decided', '.cell'].includes(path)) continue
      assert.match(text, /[а-яіїєґ]/i, `${name}${path} is not in Ukrainian: ${text}`)
      assert.doesNotMatch(text, /[ыэёъ]/i, `${name}${path} has a Russian letter: ${text}`)
      // An apostrophe between Ukrainian letters is ’, not '.
      assert.doesNotMatch(text, /[а-яіїєґ]'[а-яіїєґ]/i, `${name}${path}: ${text}`)
    }
  }
})

test('sample data has the same shape in both languages', async () => {
  const shape = value => Array.isArray(value) ? value.map(shape)
    : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shape(item)]))
      : typeof value
  for (const name of SCREEN_NAMES) assert.deepEqual(shape(await sample(name, 'uk')), shape(await sample(name)), name)
})

test('counts and dates follow the rules of each language', () => {
  const forms = { one: 'курс', few: 'курси', many: 'курсів', other: 'курсу' }
  assert.deepEqual([0, 1, 2, 4, 5, 11, 12, 21, 22, 25, 101, 112, 1.5].map(count => countText('uk', count, forms)), [
    '0 курсів', '1 курс', '2 курси', '4 курси', '5 курсів', '11 курсів', '12 курсів', '21 курс', '22 курси', '25 курсів', '101 курс', '112 курсів', '1,5 курсу',
  ])
  assert.deepEqual([0, 1, 2, 21].map(count => countText('en', count, { one: 'course', other: 'courses' })), ['0 courses', '1 course', '2 courses', '21 courses'])
  assert.equal(formatDate('uk', '2026-12-24T09:00:00Z'), '24 грудня 2026 р.')
  assert.equal(formatDate('en', '2026-12-24T09:00:00Z'), '24 December 2026')
  // Kyiv is ahead of the server, so late events belong to the next day.
  assert.match(formatDate('uk', '2026-12-24T22:30:00Z', true), /^25 грудня 2026 р\. о 00:30$/)
})

test('a request that throws is an error, and an answer after closing is ignored', async () => {
  const seen = []
  loadScreen(() => Promise.reject(new Error('offline')), 'en', state => seen.push(state.status))
  const stop = loadScreen(async () => ({ status: 'empty' }), 'en', state => seen.push(`closed ${state.status}`))
  stop()
  await new Promise(resolve => setTimeout(resolve))
  assert.deepEqual(seen, ['loading', 'closed loading', 'error'])
})

test('sign-in never tells which part was wrong or who has an account', async () => {
  const { authTexts, changeAuth, goToAuth, startAuth, submitAuth } = screens.auth
  const data = await sample('auth')
  const fill = (state, values) => Object.entries(values).reduce((next, [field, value]) => changeAuth(next, field, value), state)
  const attempt = values => submitAuth(fill(startAuth(), values), data, 'en')

  const shown = ({ errors }) => Object.values(errors).filter(Boolean)
  const wrongPassword = attempt({ email: data.email, password: 'wrong' })
  const wrongEmail = attempt({ email: 'nobody@example.com', password: data.password })
  assert.equal(wrongPassword.formError, authTexts.en.wrongAccount)
  assert.equal(wrongEmail.formError, wrongPassword.formError)
  assert.deepEqual(shown(wrongPassword).concat(shown(wrongEmail)), [])
  // A short password is not an error while signing in: the rule belongs to a new password.
  assert.deepEqual(shown(attempt({ email: data.email, password: 'a' })), [])

  for (const step of ['forgot', 'signup']) {
    const request = email => submitAuth(fill(goToAuth(startAuth(), step), { name: 'Olena', email, password: 'atlas-2026' }), data, 'en')
    const [known, unknown] = [request(data.email), request('nobody@example.com')]
    assert.equal(known.step, 'code')
    assert.deepEqual({ ...known, values: 0 }, { ...unknown, values: 0 })
    assert.equal(known.values.password, '', 'The password went on to the next step')
  }
  assert.equal(attempt({ email: ` ${data.email.toUpperCase()} `, password: data.password }).step, 'code')
})

test('the audit table is safe and readable in Excel', () => {
  const { exportAuditLog, startAuditLog } = screens['audit-log']
  const event = (target, person = 'Ґалаґан') => ({ id: 'a', date: '2026-12-24T07:42:00Z', person, action: 'Змінено', target, severity: 'info', address: '192.0.2.1' })
  const cells = (target, locale) => {
    const { text } = exportAuditLog(startAuditLog([event(target)]), 'csv', locale)
    return text.slice(text.indexOf('\r\n') + 2, -2)
  }
  for (const start of ['=', '+', '-', '@', '\t', '\r', '\n']) {
    assert.ok(cells(`${start}1+1`, 'en').includes(`"'${start}1+1"`), JSON.stringify(start))
  }
  assert.ok(cells('a "b", c; d\ne', 'en').includes('"a ""b"", c; d\ne"'))
  assert.ok(cells('2+2=4', 'en').includes(',"2+2=4",'))

  const uk = exportAuditLog(startAuditLog([event('Курс'), event('Іспит')]), 'csv', 'uk')
  assert.deepEqual([...new TextEncoder().encode(uk.text).slice(0, 3)], [0xEF, 0xBB, 0xBF])
  assert.equal(uk.text.split('\r\n').length, 4)
  assert.ok(uk.text.startsWith('\uFEFF"Час";"Людина";"Дія"'))
  assert.ok(uk.text.includes('"Ґалаґан"'))
  assert.ok(exportAuditLog(startAuditLog([event('Курс')]), 'csv', 'en').text.startsWith('\uFEFF"Time","Person"'))

  // JSON is data for a program, so its values stay as they are.
  const json = exportAuditLog({ ...startAuditLog([event('=1'), event('b', 'Marko')]), query: 'marko' }, 'json', 'en')
  assert.deepEqual(JSON.parse(json.text).map(({ target }) => target), ['b'])
})

test('the last owner of a course cannot be changed or removed', async () => {
  const { changeRole, membersTexts, removeFromMembers, startMembers, undoRemoval } = screens.members
  const start = startMembers(await sample('members'))
  for (const next of [removeFromMembers(start, 'm1', 'en'), changeRole(start, 'm1', 'editor', 'en')]) {
    assert.deepEqual(next.members, start.members)
    assert.equal(next.message, membersTexts.en.lastOwner)
  }
  const shared = changeRole(start, 'm2', 'owner', 'en')
  const removed = removeFromMembers(shared, 'm1', 'en')
  assert.deepEqual(removed.members.map(({ id }) => id), ['m2', 'm3'])
  assert.deepEqual(undoRemoval(removed, 'en').members, shared.members)
  // An undo from before a role change would bring the old roles back.
  assert.equal(changeRole(removed, 'm3', 'editor', 'en').undo, undefined)
})

test('a report counts large courses for more and copes with an empty period', () => {
  const { describeReport, noReport, selectPeriod } = screens.report
  const row = (id, students, grade) => ({ id, course: id, students, finished: students - 1, grade })
  const { totals, series } = describeReport({ value: '', label: '', rows: [row('a', 10, 100), row('b', 30, 60)] }, 'uk')
  assert.deepEqual(totals, { students: '40', finished: '38', grade: '70' })
  assert.equal(series[0].values.reduce((sum, value) => sum + value), 38)
  assert.deepEqual(describeReport(selectPeriod(noReport, 'q9'), 'en').totals, { students: '0', finished: '0', grade: '0' })
})

test('skipped steps are never reported as finished', async () => {
  const { describeOnboarding, setStep, startOnboarding } = screens.onboarding
  const steps = await sample('onboarding', 'uk')
  const done = steps.filter(({ optional }) => !optional).reduce((state, { id }) => setStep(state, id, 'done'), startOnboarding(steps))
  assert.equal(describeOnboarding(done, 'uk').finished, undefined)
  const skipped = describeOnboarding(setStep(done, 'team', 'skipped'), 'uk')
  assert.equal(skipped.percent, 75)
  assert.equal(skipped.progress, 'Виконано 3 з 4')
  assert.match(skipped.finished.text, /^Пропущено: 1 крок\./)
  assert.equal(describeOnboarding(setStep(done, 'team', 'done'), 'uk').percent, 100)
})

test('files show their real type and size', () => {
  const { fileSize, fileType } = screens.files
  assert.deepEqual([0, 900, 64_000, 2_340_000].map(bytes => fileSize(bytes, 'en')), ['0 bytes', '900 bytes', '63 kB', '2.2 MB'])
  assert.equal(fileSize(1, 'uk').replace(/\s/g, ' '), '1 байт')
  assert.equal(fileSize(2_340_000, 'uk').replace(/\s/g, ' '), '2,2 МБ')
  assert.equal(fileType('Звіт.PDF', 'uk'), 'Документ PDF')
  assert.equal(fileType('constructor', 'en'), 'File')
})

test('a chat answers once, and a closed chat stays silent', async () => {
  const { createChat } = screens.chat
  const requests = []
  const ask = (question, signal) => new Promise((resolve, reject) => { requests.push({ question, signal, resolve, reject }) })
  let state
  const chat = createChat('en', next => { state = next })
  chat.open({ welcome: 'Hello', prompts: [], ask })
  assert.equal(chat.send('  First  '), true)
  assert.equal(chat.send('Second'), false, 'Two questions run at the same time')
  assert.equal(requests[0].question, 'First')
  requests[0].reject(new Error('offline'))
  await new Promise(resolve => setTimeout(resolve))
  assert.deepEqual(state.entries.map(({ status }) => status), ['sent', 'sent', 'failed'])

  chat.retry(state.entries[2].id)
  assert.equal(requests[1].question, 'First')
  requests[1].resolve({ text: 'Answer', sources: [] })
  await new Promise(resolve => setTimeout(resolve))
  assert.deepEqual(state.entries.map(({ text }) => text), ['Hello', 'First', 'Answer'])

  chat.send('Third')
  chat.stop()
  assert.equal(requests[2].signal.aborted, true)
  const before = state
  requests[2].resolve({ text: 'Late', sources: [] })
  await new Promise(resolve => setTimeout(resolve))
  assert.equal(state, before)
})

test('a shop never sells more than it has, and its sums are exact', async () => {
  const { addToCart, changeCount, changeOrder, placeOrder, removeFromCart, shopTotals, startShop, undoCart } = screens.shop
  const products = await sample('shop')
  let shop = startShop(products)
  assert.equal(addToCart(shop, 'planner', 'en').cart.length, 0, 'A sold out product is in the cart')
  assert.equal(addToCart(shop, 'unknown', 'en'), shop)
  assert.equal(placeOrder(shop, 'en'), shop, 'An empty cart can be ordered')

  shop = addToCart(addToCart(shop, 'pens', 'en'), 'notebook', 'en')
  for (const [wanted, count] of [[99, 25], [0, 1], [Number.NaN, 1], [2.7, 2], [3, 3]]) {
    shop = changeCount(shop, 'pens', wanted)
    assert.equal(shop.cart[0].count, count, String(wanted))
  }
  assert.deepEqual(shopTotals(shop), { goods: 44350, delivery: 7000, total: 51350, untilFree: 55650 })
  // The free delivery starts exactly at the limit.
  assert.equal(shopTotals({ ...shop, products: [{ ...products[0], price: 100000 }], cart: [{ id: 'notebook', count: 1 }] }).delivery, 0)

  // Undo brings back one product and keeps what changed after the removal.
  const undone = undoCart(changeCount(removeFromCart(shop, 'pens', 'en'), 'notebook', 5), 'en')
  assert.deepEqual(undone.cart, [{ id: 'pens', count: 3 }, { id: 'notebook', count: 5 }])

  const done = placeOrder(changeOrder(shop, { name: 'Olena', email: ' olena@example.com ' }), 'en')
  assert.deepEqual(done.order, { email: 'olena@example.com', total: 51350 })
  assert.deepEqual(done.cart, [])
  assert.equal(done.products.find(({ id }) => id === 'pens').stock, 22)
})
