import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { nameOf, openScreens, ScreenPage, until } from './screen-page.mjs'

/** Behaviour of each screen. The same steps run in every framework, so the seven versions cannot drift apart. */
const behaviour = {
  async auth(page) {
    assert.equal(page.field('Email').autocomplete, 'username')
    assert.equal(page.field('Password').autocomplete, 'current-password')
    await page.click('Sign in')
    await page.focuses('input', 'Email')
    assert.equal(page.description('Email'), 'Enter an email such as name@example.com.')
    assert.equal(page.field('Email').getAttribute('aria-invalid'), 'true')
    assert.equal(page.description('Password'), 'Enter your password.')

    await page.type('Email', 'olena@example.com')
    await page.type('Password', 'wrong')
    await until(() => !page.field('Email').hasAttribute('aria-invalid') || page.field('Email').getAttribute('aria-invalid') === 'false', 'The error stays while the person corrects the field')
    await page.click('Sign in')
    // Neither field is marked: that would tell a stranger which part was right.
    await page.shows('The email or password is not correct. Check both and try again.')
    assert.equal(page.all('[aria-invalid="true"]').length, 0)
    await until(() => page.field('Password').value === '', 'A wrong password stays in the field')
    assert.equal(page.field('Email').value, 'olena@example.com')

    await page.type('Password', 'atlas-2026')
    await page.click('Sign in')
    await page.focuses('h4', 'Check your email')
    const code = page.field('Code from the message')
    assert.equal(code.autocomplete, 'one-time-code')
    // A paste is an ordinary input here, so spaces from the message must not matter.
    const paste = new window.Event('paste', { bubbles: true, cancelable: true })
    code.dispatchEvent(paste)
    assert.equal(paste.defaultPrevented, false)
    assert.ok(code.maxLength < 0 || code.maxLength > 7)
    await page.type('Code from the message', '246 810')
    await page.click('Confirm')
    await page.focuses('h4', 'You are signed in')

    await page.click('Sign out')
    await page.focuses('h4', 'Sign in')
    await page.click('Forgot your password?')
    await page.focuses('h4', 'Reset your password')
    await page.type('Email', 'nobody@example.com')
    await page.click('Send the code')
    await page.focuses('h4', 'Check your email')
    await page.type('Code from the message', '246810')
    await page.click('Confirm')
    await page.focuses('h4', 'Choose a new password')
    assert.equal(page.field('New password').autocomplete, 'new-password')
    await page.type('New password', 'atlas-2027')
    await page.type('Repeat the password', 'atlas-2028')
    await page.click('Save password')
    await page.focuses('input', 'Repeat the password')
    assert.equal(page.description('Repeat the password'), 'The passwords are not the same.')
    await page.type('Repeat the password', 'atlas-2027')
    await page.click('Save password')
    await page.says('Your password was changed. Sign in with the new one.')
    await page.click('Create an account')
    await page.focuses('h4', 'Create an account')
    assert.equal(page.field('Password').autocomplete, 'new-password')
    assert.equal(page.field('Full name').autocomplete, 'name')
  },

  async list(page) {
    const names = () => page.rows().map(([name]) => name)
    assert.deepEqual(names(), ['Introduction to law', 'Basic statistics', 'Academic writing', 'History of Europe', 'Databases'])
    await page.says('12 courses found')
    await page.click('Next page')
    await until(() => names()[0] === 'Macroeconomics', 'The second page does not open')
    await page.type('Search by course or teacher', 'history')
    await until(() => names().join() === 'History of Europe', 'The search does not start from the first page')
    await page.says('1 course found')
    assert.equal(document.activeElement, page.field('Search by course or teacher'))
    await page.type('Search by course or teacher', 'nothing like this')
    await page.shows('Nothing matches')
    await page.click('Clear filters')
    await page.focuses('input', 'Search by course or teacher')
    await until(() => names().length === 5 && page.field('Search by course or teacher').value === '', 'The filters stay')
    await page.type('Status', 'draft')
    await page.says('3 courses found')
    assert.ok(page.rows().every(([, , status]) => status === 'Draft'))
  },

  async detail(page) {
    const tab = name => page.find('[role="tab"]', name)
    await page.click('Publish the course')
    await page.shows('Hide from students')
    assert.equal(nameOf(document.activeElement), 'Hide from students', 'The button lost the focus')
    tab('Overview').focus()
    await page.key('ArrowRight')
    await page.focuses('[role="tab"]', 'History')
    await until(() => tab('History').getAttribute('aria-selected') === 'true', 'An arrow key does not select a tab')
    assert.equal(page.all('[role="tabpanel"]').length, 1)
    assert.equal(page.all('[role="tabpanel"] li').length, 3)
    await page.click(tab('Notes'))
    await until(() => page.all('textarea').length === 1, 'The notes do not open')
    await page.click('Add the note')
    await page.focuses('textarea')
    assert.equal(page.field('New note').getAttribute('aria-invalid'), 'true')
    await page.type('New note', 'Bring <b>chalk</b>')
    await page.click('Add the note')
    await page.shows('Bring <b>chalk</b>')
    await page.focuses('textarea')
    await until(() => page.field('New note').value === '', 'The note stays in the field')
  },

  async settings(page) {
    await page.shows('All changes are saved')
    await page.type('Full name', '')
    await page.shows('You have unsaved changes')
    await page.click(page.find('[role="tab"]', 'Privacy'))
    await until(() => page.all('input[type="checkbox"]').length === 2, 'The section does not open')
    await page.click('Save changes')
    // The problem is in another section, so that section opens.
    await page.focuses('input', 'Full name')
    assert.equal(page.description('Full name'), 'Enter your name.')
    await page.click('Discard changes')
    await page.says('Your changes were discarded.')
    await until(() => page.field('Full name').value === 'Olena Koval', 'The old name does not return')
    assert.equal(nameOf(document.activeElement), 'Discard changes')
    await page.type('Full name', 'Olena Bondar')
    await page.click('Save changes')
    await page.says('Your settings were saved.')
    await page.shows('All changes are saved')
  },

  async members(page) {
    const role = () => page.field('Role: Olena Koval')
    await page.type('Role: Olena Koval', 'viewer')
    await page.says('A course needs at least one owner. Give this role to somebody else first.')
    await until(() => role().value === 'owner', 'A refused role stays in the list')
    await page.type('Role: Marko Levchenko', 'owner')
    await page.says('The role was changed: Marko Levchenko.')
    await page.type('Role: Olena Koval', 'viewer')
    await page.says('The role was changed: Olena Koval.')

    await page.click('Remove Iryna Bondar')
    await page.shows('2 members')
    await page.focuses('button', 'Undo')
    await page.click('Undo')
    await page.shows('3 members')
    await page.focuses('h4', 'Members')

    await page.type('Email', 'marko@example.com')
    await page.click('Send the invitation')
    await page.focuses('input', 'Email')
    assert.equal(page.description('Email'), 'This person is already a member.')
    await page.type('Email', 'new@example.com')
    await page.click('Send the invitation')
    await page.says('The invitation for new@example.com was sent.')
    await page.click('Cancel the invitation of new@example.com')
    await page.says('The invitation of new@example.com was cancelled.')
    await page.focuses('button', 'Undo')
  },

  async approvals(page) {
    await page.shows('3 requests are waiting')
    await page.click('Reject')
    await page.focuses('textarea')
    assert.equal(page.field('Note for the author').getAttribute('aria-invalid'), 'true')
    await page.type('Note for the author', 'The room is free on 12 January.')
    await page.click('Reject')
    await page.says('New statistics module: rejected.')
    await page.focuses('h4', 'Move the exam')
    assert.equal(page.field('Note for the author').value, '')
    await page.click('Approve')
    await page.focuses('h4', 'Guest lecture')
    await page.click('Approve')
    await page.focuses('h4', 'You are done')
    await page.click('Show all requests')
    await page.focuses('h4', 'New statistics module')
    await page.shows('The room is free on 12 January.')
    assert.equal(page.all('button').some(button => nameOf(button) === 'Approve'), false, 'A decided request can be decided again')
    assert.equal(page.field('Show').value, 'all')
  },

  async dashboard(page) {
    await page.shows('342')
    await page.type('Period', 'year')
    await page.shows('1,920')
    await page.hides('342')
    assert.equal(document.activeElement, page.field('Period'))
    assert.equal(page.all('svg[role="img"], [role="img"], .chart').length >= 3, true)
  },

  async chat(page) {
    await page.click('Send')
    await page.focuses('input', 'Your question')
    assert.equal(page.description('Your question'), 'Write a question first.')
    await page.type('Your question', 'When is the course paper due?')
    await page.click('Send')
    await page.shows('Looking in the handbook…')
    assert.equal(page.field('Your question').value, '')
    await page.shows('Hand in the course paper by 20 May.')
    const source = page.all('[role="article"] a, article a').find(link => link.textContent.includes('Deadlines'))
    assert.equal(source.href, 'https://example.com/handbook/deadlines')

    await page.click('What if the connection is lost?')
    await page.shows('The answer did not arrive.')
    await page.click('Ask again')
    await page.focuses('input', 'Your question')
    await page.shows('The connection is back.')
    assert.ok(page.all('article, [role="article"]').every(message => !message.textContent.includes('The answer did not arrive.')))
    assert.equal(page.all('article, [role="article"]').length, 5)

    await page.type('Your question', 'Anything')
    await page.click('Send')
    await page.shows('Looking in the handbook…')
    await page.click('New chat')
    await until(() => page.all('article, [role="article"]').length === 1, 'A new chat keeps the old messages')
    await new Promise(resolve => setTimeout(resolve, 750))
    assert.equal(page.all('article, [role="article"]').length, 1, 'A cancelled answer arrived in the new chat')
  },

  async files(page) {
    const names = () => page.rows().map(([name]) => name)
    assert.equal(names().length, 4)
    await page.click(page.all('[role="treeitem"]').find(item => nameOf(item).endsWith('Lectures')))
    await until(() => names().join() === 'Lecture 1.pdf,Lecture 2.pptx', 'The folder does not open')
    await page.click('Show details of Lecture 1.pdf')
    await page.focuses('h5', 'Lecture 1.pdf')
    await page.shows('PDF document')
    await page.click('Delete the file')
    await page.says('Lecture 1.pdf was deleted.')
    await page.focuses('h4', 'Lectures')

    const large = new window.File(['x'], 'film.mp4')
    Object.defineProperty(large, 'size', { value: 6 * 1024 * 1024 })
    const input = page.all('input[type="file"]')[0]
    const files = [new window.File(['notes'], 'Notes.txt'), new window.File(['plan'], 'Plan.pdf'), large]
    Object.defineProperty(input, 'files', { configurable: true, writable: true, value: Object.assign(files, { item: index => files[index] }) })
    input.dispatchEvent(new window.Event('change', { bubbles: true }))
    await page.says('2 files were added.')
    assert.deepEqual(names(), ['Notes.txt', 'Plan.pdf', 'Lecture 2.pptx'])
    await page.shows('Larger than 5 MB, not added: film.mp4.')
    await page.focuses('input[type="file"]')
    await page.type('Search in this folder', 'plan')
    await until(() => names().join() === 'Plan.pdf', 'The search does not work')
  },

  async notifications(page) {
    const cell = name => page.field(name)
    assert.equal(cell('Sign-in and security: Email').disabled, true)
    assert.equal(cell('Grades: Email').checked, true)
    await page.click(cell('Pause all notifications'))
    await until(() => cell('Grades: Email').disabled, 'The switches are still open')
    assert.equal(cell('Grades: Email').checked, true, 'A pause must not change the choices')
    await page.click(cell('Pause all notifications'))
    await until(() => !cell('Grades: Email').disabled, 'The switches stay closed')
    await page.click(cell('Grades: Email'))
    await page.shows('You have unsaved changes')
    await page.click(cell('Quiet hours on this device'))
    await until(() => page.all('input[type="time"]').length === 2, 'The times do not appear')
    await page.type('From', '08:00')
    await page.click('Save changes')
    await page.focuses('input', 'From')
    assert.equal(cell('From').getAttribute('aria-invalid'), 'true')
    await page.type('From', '21:00')
    await page.click('Save changes')
    await page.shows('All changes are saved')
    await page.click('Restore the defaults')
    await until(() => cell('Grades: Email').checked, 'The default choices do not return')
    assert.equal(page.all('input[type="time"]').length, 0)
  },

  async 'audit-log'(page) {
    assert.equal(page.rows().length, 7)
    assert.ok(page.rows().every(cells => cells.every(Boolean)), 'A cell is empty')
    await page.type('Importance', 'critical')
    await page.says('2 events found')
    await page.type('Search by person, action or object', 'olena')
    await page.says('1 event found')

    const files = []
    URL.createObjectURL = blob => { files.push(blob); return 'blob:test' }
    URL.revokeObjectURL = () => {}
    let download
    window.HTMLAnchorElement.prototype.click = function click() { download = this.download }
    await page.click('Download a table (CSV)')
    delete window.HTMLAnchorElement.prototype.click
    await page.says('The file was downloaded. It has 1 event.')
    assert.equal(download, 'audit-log.csv')
    assert.match(await files[0].text(), /Olena Koval/)
    assert.doesNotMatch(await files[0].text(), /Marko/)
    await page.type('Search by person, action or object', 'nobody')
    await page.shows('Nothing matches')
    await page.click('Clear filters')
    await page.focuses('input', 'Search by person, action or object')
    await until(() => page.rows().length === 7, 'The filters stay')
  },

  async report(page) {
    const cells = page.rows()
    // The chart brings a table of its own for people who cannot see it.
    assert.equal(cells.filter(({ length }) => length === 4).length, 25)
    assert.equal(page.find('table', 'Results by course').querySelectorAll('thead th').length, 4)
    const total = () => page.rows().at(-1).join()
    const first = total()
    await page.type('Period', 'q3')
    await page.shows('Results of the courses, Q3 2026')
    assert.notEqual(total(), first)
    let prints = 0
    window.print = () => { prints++ }
    await page.click('Print or save as PDF')
    assert.equal(prints, 1)
    const paper = page.all('.screen-print')
    assert.equal(paper.length, 1)
    // The styles print this element only, so a control inside it would be on the paper.
    // The invisible slider belongs to the chart and takes no room.
    assert.equal(paper[0].querySelectorAll('select, input:not(.chart-cursor), .btn').length, 0)
  },

  async onboarding(page) {
    const step = name => page.field(name)
    await page.shows('1 of 4 done')
    await page.click('Skip: Invite colleagues')
    await page.shows('Skipped')
    assert.equal(nameOf(document.activeElement), 'Return to the list: Invite colleagues')
    await page.click(step('Describe the course'))
    await page.shows('2 of 4 done')
    assert.equal(document.activeElement, step('Describe the course'))
    await page.click(step('Publish the course'))
    await page.shows('The main steps are ready')
    await page.hides('Everything is ready')
    await page.shows('You skipped 1 step.')
    await page.click(step('Invite colleagues'))
    await page.shows('Everything is ready')
    await page.click('Start again')
    await page.says('The list starts from the beginning.')
    await page.focuses('h4', 'Steps')
    await page.shows('0 of 4 done')
  },

  async shop(page) {
    const names = () => page.headings().filter(({ level }) => level === 4).map(({ text }) => text)
    const count = name => page.field(`How many: ${name}`)
    await page.shows('6 products')
    assert.equal(page.button('Sold out: Semester planner').disabled, true)
    await page.type('Order', 'cheap')
    await until(() => names()[0] === 'Set of pens', 'The order does not change')
    await page.type('Group', 'bags')
    await until(() => names().join() === 'Canvas tote bag,Laptop backpack', 'The group does not filter')
    await page.type('Search for a product', 'nothing like this')
    await page.shows('Nothing matches')
    await page.click('Show everything')
    await page.focuses('input', 'Search for a product')
    await page.shows('6 products')
    assert.equal(page.field('Search for a product').value, '')

    await page.click('Cart: 0 products')
    await page.focuses('h4', 'Your cart')
    await page.shows('The cart is empty')
    await page.click('Back to the shop')
    await page.focuses('p', '6 products')

    await page.click('Add to cart: Squared notebook')
    await page.says('Squared notebook is in the cart. 1 product there now.')
    assert.equal(nameOf(document.activeElement), 'Add to cart: Squared notebook', 'The button lost the focus')
    for (let piece = 0; piece < 3; piece++) await page.click('Add to cart: Laptop backpack')
    await page.says('Laptop backpack is in the cart. 4 products there now.')
    await page.click('Add to cart: Laptop backpack')
    await page.says('There are no more of these: Laptop backpack.')
    await page.click('Cart: 4 products')
    await page.focuses('h4', 'Your cart')
    assert.deepEqual([...count('Laptop backpack').options].filter(({ value }) => value).map(({ value }) => value), ['1', '2', '3'])
    await page.shows('Delivery free')

    await page.click('Remove Laptop backpack')
    await page.says('Laptop backpack was removed from the cart.')
    await page.focuses('button', 'Undo')
    await page.shows('To pay UAH 215.00')
    await page.shows('Add products for UAH 855.00 more, and delivery is free.')
    await page.click('Undo')
    await page.focuses('h4', 'Your cart')
    assert.equal(count('Laptop backpack').value, '3')
    await page.click('Remove Laptop backpack')
    // The focus moves after the page is drawn. Typing before that would lose it again.
    await page.focuses('button', 'Undo')
    await page.type('How many: Squared notebook', '2')
    await page.shows('To pay UAH 360.00')
    assert.equal(document.activeElement, count('Squared notebook'))
    await page.type('Delivery', 'courier')
    await page.shows('To pay UAH 410.00')

    await page.click('Place the order')
    await page.focuses('input', 'Full name')
    assert.equal(page.description('Full name'), 'Enter your name.')
    await page.type('Full name', 'Olena Koval')
    await until(() => page.field('Full name').getAttribute('aria-invalid') !== 'true', 'The error stays while the person corrects the field')
    await page.click('Place the order')
    await page.focuses('input', 'Email')
    await page.type('Email', 'olena@example.com')
    await page.click('Place the order')
    await page.focuses('h4', 'Thank you for your order')
    await page.shows('To pay: UAH 410.00. A real shop would now send the details to olena@example.com.')
    await page.click('Back to the shop')
    await page.shows('Cart: 0 products')
  },
}

const titles = { en: { loading: 'Loading…', error: 'This page did not load', retry: 'Try again', reload: 'Check again' } }.en

export async function testScreens(frameworks) {
  const { mountReadyScreen, sampleRequest, SCREEN_NAMES, problems } = await openScreens()
  let stop = () => {}

  const open = async (framework, name, props) => {
    problems.length = 0
    const host = document.body.appendChild(document.createElement('main'))
    const unmount = await mountReadyScreen(framework, name, host, { headingLevel: 3, ...props })
    stop = () => {
      unmount()
      host.remove()
      stop = () => {}
    }
    return new ScreenPage(host)
  }
  const isReady = page => until(() => page.message() !== titles.loading && page.all('button, select').length > 0, 'The screen does not load')

  afterEach(() => stop())

  test('there is a behaviour test for every screen', () => {
    assert.deepEqual(Object.keys(behaviour), [...SCREEN_NAMES])
  })

  for (const framework of frameworks) {
    for (const name of SCREEN_NAMES) {
      test(`${framework}: ${name} works`, async () => {
        const page = await open(framework, name)
        await isReady(page)
        await behaviour[name](page)
        checkStructure(page)
        assert.deepEqual(problems, [])
      })

      test(`${framework}: ${name} loads, fails, is empty, and tries again`, async () => {
        const sample = await sampleRequest(name)
        const answers = []
        let aborted = 0
        const load = (locale, signal) => new Promise(resolve => {
          signal.addEventListener('abort', () => { aborted++ })
          answers.push(async status => resolve(status === 'ready' ? await sample(locale, signal) : { status }))
        })
        const page = await open(framework, name, { load })
        await page.says(titles.loading)
        assert.equal(page.all('button').length, 0)
        checkStructure(page)

        await until(() => answers.length === 1, 'The screen does not ask for its data')
        await answers[0]('error')
        await page.shows(titles.error)
        assert.equal(page.all('[role="alert"]').length, 1)
        checkStructure(page)
        await page.click(titles.retry)
        await page.says(titles.loading)
        await page.focuses('section.screen')

        await until(() => answers.length === 2, 'The screen does not ask again')
        await answers[1]('empty')
        await until(() => page.all('button').length === 1, 'The empty screen has no way on')
        assert.equal(page.message(), '')
        checkStructure(page)
        await page.click(titles.reload)
        await until(() => answers.length === 3, 'The empty screen does not ask again')
        await answers[2]('ready')
        await isReady(page)
        checkStructure(page)

        const { host } = page
        const before = aborted
        stop()
        assert.equal(host.textContent, '')
        await until(() => aborted > before, 'The open request goes on after the screen is closed')
        assert.deepEqual(problems, [])
      })
    }
  }
}

/** What must be true of every screen in every state. */
function checkStructure(page) {
  const headings = page.headings()
  assert.equal(headings[0].level, 3, 'The title has the level that the page asked for')
  headings.reduce((previous, heading) => {
    assert.ok(heading.level <= previous + 1 && heading.level >= 3, `"${heading.text}" is h${heading.level} after h${previous}`)
    return heading.level
  }, 3)
  assert.ok(headings.every(({ text }) => text))
  for (const control of page.all('button, a[href], input, select, textarea, table, [role="tablist"], [role="tree"]')) {
    assert.ok(nameOf(control), `${control.outerHTML.slice(0, 160)} has no name`)
  }
  const ids = [...page.host.querySelectorAll('[id]')].map(({ id }) => id)
  assert.deepEqual(ids.filter((id, index) => ids.indexOf(id) !== index), [], 'Two elements share an id')
  assert.equal(page.all('.screen-message[role="status"]').length, 1)
  assert.ok(!page.text().includes('undefined') && !page.text().includes('[object'))
}
