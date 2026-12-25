import assert from 'node:assert/strict'
import { test } from 'node:test'
import './support/source-modules.mjs'

const data = await import('../src/ready-screens-data.ts')
const guides = await import('../src/ready-screens-guides.ts')
const { FRAMEWORK_IDS } = await import('../src/framework-preference.ts')

test('catalog defines all 13 ready screens (items 695-707) with EN and UK copy', () => {
  assert.equal(data.READY_SCREEN_SLUGS.length, 13)
  assert.equal(data.READY_SCREEN_META.length, 13)
  assert.deepEqual(
    data.READY_SCREEN_META.map(m => m.itemNumber),
    [695, 696, 697, 698, 699, 700, 701, 702, 703, 704, 705, 706, 707],
  )
  for (const meta of data.READY_SCREEN_META) {
    assert.ok(data.isReadyScreenSlug(meta.slug))
    assert.ok(meta.name.length > 0 && meta.nameUk.length > 0)
    assert.notEqual(meta.name, meta.nameUk)
    assert.notEqual(meta.description, meta.descriptionUk)
    assert.ok(meta.components.length >= 4)
  }
  assert.equal(data.isReadyScreenSlug('button'), false)
})

test('invented sample data never uses real email domains or live external endpoints', () => {
  for (const locale of ['en', 'uk']) {
    const members = data.getMembersData(locale)
    for (const member of members.initialMembers) {
      assert.ok(member.email.endsWith('@northstar.example'), `unexpected member domain: ${member.email}`)
    }
    for (const invite of members.initialInvites) {
      assert.ok(invite.email.endsWith('@northstar.example'))
      assert.ok(invite.inviteUrl.startsWith('https://northstar.example/'))
    }
    const settings = data.getSettingsData(locale)
    assert.ok(settings.defaults.supportEmail.endsWith('@northstar.example'))
    const chat = data.getChatScreenData(locale)
    for (const msg of chat.initialMessages) {
      for (const source of msg.sources ?? []) {
        assert.ok(source.url.startsWith('https://northstar.example/'))
      }
    }
  }
})

test('695 auth validation enforces email, name, password rules, mismatch, and 6-digit OTP in EN and UK', () => {
  for (const locale of ['en', 'uk']) {
    const copy = data.getAuthCopy(locale)
    assert.equal(
      data.validateAuthSubmission({ mode: 'signin', email: 'bad-email', name: '', password: 'password1', confirmPassword: '', otp: '' }, locale).message,
      copy.errors.emailInvalid,
    )
    assert.equal(
      data.validateAuthSubmission({ mode: 'signup', email: 'a@northstar.example', name: 'A', password: 'password1', confirmPassword: '', otp: '' }, locale).message,
      copy.errors.nameRequired,
    )
    assert.equal(
      data.validateAuthSubmission({ mode: 'signin', email: 'a@northstar.example', name: '', password: 'short', confirmPassword: '', otp: '' }, locale).message,
      copy.errors.passwordShort,
    )
    assert.equal(
      data.validateAuthSubmission({ mode: 'signin', email: 'a@northstar.example', name: '', password: 'nodigitpassword', confirmPassword: '', otp: '' }, locale).message,
      copy.errors.passwordShort,
    )
    assert.equal(
      data.validateAuthSubmission({ mode: 'reset', email: 'a@northstar.example', name: '', password: 'password1', confirmPassword: 'password2', otp: '' }, locale).message,
      copy.errors.passwordMismatch,
    )
    assert.equal(
      data.validateAuthSubmission({ mode: 'code', email: '', name: '', password: '', confirmPassword: '', otp: '12345' }, locale).message,
      copy.errors.otpInvalid,
    )
    const ok = data.validateAuthSubmission({ mode: 'code', email: 'olena.m@northstar.example', name: '', password: '', confirmPassword: '', otp: '482910' }, locale)
    assert.equal(ok.valid, true)
    assert.ok(ok.message.includes('olena.m@northstar.example'))
  }
})

test('696 list filtering and pagination clamp page bounds and search across EN and UK text', () => {
  const { items } = data.getListData('uk')
  const byQuery = data.filterAndPaginateCourses(items, { query: 'алгоритм', status: 'all', department: 'all', page: 1, pageSize: 4 })
  assert.equal(byQuery.filtered.length, 1)
  assert.equal(byQuery.pageItems[0].code, 'CS-101')

  const clamped = data.filterAndPaginateCourses(items, { query: '', status: 'all', department: 'all', page: 99, pageSize: 3 })
  assert.equal(clamped.totalPages, 3)
  assert.equal(clamped.page, 3)
  assert.equal(clamped.pageItems.length, 2)

  const empty = data.filterAndPaginateCourses(items, { query: 'no-such-course', status: 'all', department: 'all', page: 2, pageSize: 4 })
  assert.equal(empty.filtered.length, 0)
  assert.equal(empty.page, 1)
  assert.equal(empty.totalPages, 1)
})

test('698 settings equality detects single-field changes accurately', () => {
  const defaults = data.getSettingsData('en').defaults
  assert.equal(data.areSettingsEqual(defaults, { ...defaults }), true)
  assert.equal(data.areSettingsEqual(defaults, { ...defaults, enforceTwoFactor: false }), false)
  assert.equal(data.areSettingsEqual(defaults, { ...defaults, timezone: 'UTC' }), false)
})

test('699 invite validation rejects malformed and duplicate emails case-insensitively', () => {
  const { initialMembers, initialInvites, invalidEmailError, duplicateEmailError } = data.getMembersData('en')
  assert.equal(data.validateNewInvite('not-an-email', initialMembers, initialInvites, 'en'), invalidEmailError)
  assert.equal(data.validateNewInvite('OLENA.M@northstar.example', initialMembers, initialInvites, 'en'), duplicateEmailError)
  assert.equal(data.validateNewInvite('SOFIIA.M@northstar.example', initialMembers, initialInvites, 'en'), duplicateEmailError)
  assert.equal(data.validateNewInvite('fresh.person@northstar.example', initialMembers, initialInvites, 'en'), null)
})

test('700 approvals require a reviewer note for changes or rejection, but allow direct approval', () => {
  const { initialItems, noteRequiredError } = data.getApprovalsData('en')
  const rejectedWithoutNote = data.applyApprovalDecision(initialItems, 'ap-1', 'rejected', '  ', 'en')
  assert.equal(rejectedWithoutNote.error, noteRequiredError)
  assert.equal(rejectedWithoutNote.items[0].status, 'pending')

  const changesWithNote = data.applyApprovalDecision(initialItems, 'ap-1', 'changes', 'Add vendor quote', 'en')
  assert.equal(changesWithNote.error, null)
  assert.equal(changesWithNote.items[0].status, 'changes')
  assert.ok(changesWithNote.feedback?.includes('Spring lab hardware refresh'))

  const approvedDirect = data.applyApprovalDecision(initialItems, 'ap-2', 'approved', '', 'en')
  assert.equal(approvedDirect.error, null)
  assert.equal(approvedDirect.items[1].status, 'approved')
})

test('703 file filtering scopes by folder while root shows all folders', () => {
  const { initialFiles } = data.getFilesData('en')
  assert.equal(data.filterFilesByFolderAndQuery(initialFiles, 'root', '').length, initialFiles.length)
  assert.equal(data.filterFilesByFolderAndQuery(initialFiles, 'slides', '').length, 1)
  assert.equal(data.filterFilesByFolderAndQuery(initialFiles, 'root', 'syllabus').length, 1)
  assert.equal(data.filterFilesByFolderAndQuery(initialFiles, 'labs', 'syllabus').length, 0)
})

test('704 notification matrix toggles single cells and preserves security alerts when muted', () => {
  const { initialRows } = data.getNotificationsData('en')
  const toggled = data.toggleNotificationCell(initialRows, 'comments', 'email', true)
  assert.equal(toggled.find(r => r.id === 'comments')?.email, true)
  assert.equal(initialRows.find(r => r.id === 'comments')?.email, false)

  const unmutedCount = data.countEnabledNotifications(toggled, false)
  const mutedCount = data.countEnabledNotifications(toggled, true)
  assert.ok(unmutedCount > mutedCount)
  // Security row keeps its 2 enabled channels even when muteAll is true.
  assert.equal(mutedCount, 2)
})

test('705 audit log filter and CSV export safely neutralize formula cells and escape quotes', () => {
  const { initialEvents } = data.getAuditLogData('en')
  assert.equal(data.filterAuditEvents(initialEvents, '', 'danger').length, 1)
  assert.equal(data.filterAuditEvents(initialEvents, '2fa', 'all').length, 1)

  const csv = data.serializeAuditCsv([
    { id: '1', timestamp: '2026-12-25', actor: '=CMD("evil")', action: 'Said "hello", world', resource: '+sum', severity: 'warning', ip: '198.51.100.1' },
  ])
  const [, row] = csv.split('\n')
  assert.ok(row.includes(`"'=CMD(""evil"")"`), `formula prefix must be neutralized and quoted: ${row}`)
  assert.ok(row.includes(`"Said ""hello"", world"`), `quotes and commas must follow RFC 4180: ${row}`)
  assert.ok(row.includes(`'+sum`), `leading plus must be neutralized: ${row}`)
})

test('706 report totals sum courses and learners across all quarters', () => {
  const report = data.getReportData('en')
  const q1 = data.computeReportTotals(report.byPeriod.q1.rows)
  assert.deepEqual(q1, { courses: 24, learners: 1420 })
  const q3 = data.computeReportTotals(report.byPeriod.q3.rows)
  assert.deepEqual(q3, { courses: 30, learners: 1840 })
})

test('707 onboarding progress tracks done vs skipped steps accurately', () => {
  const { initialSteps } = data.getOnboardingData('en')
  const initial = data.computeOnboardingProgress(initialSteps)
  assert.deepEqual(initial, { doneCount: 1, totalCount: 4, percent: 25, allResolved: false })

  const allResolved = data.computeOnboardingProgress(
    initialSteps.map((s, i) => (i === 3 ? { ...s, skipped: true } : { ...s, done: true })),
  )
  assert.deepEqual(allResolved, { doneCount: 3, totalCount: 4, percent: 75, allResolved: true })
  assert.deepEqual(data.computeOnboardingProgress([]), { doneCount: 0, totalCount: 0, percent: 0, allResolved: false })
})

test('every ready screen provides copyable code guides for all 7 frameworks without React in Remix', () => {
  for (const slug of data.READY_SCREEN_SLUGS) {
    const guide = guides.getReadyScreenGuide(slug)
    assert.ok(guide, `missing guide for ${slug}`)
    for (const fw of FRAMEWORK_IDS) {
      const entry = guide[fw]
      assert.ok(entry, `missing ${fw} guide for ${slug}`)
      assert.ok(entry.code.length > 80, `${slug} (${fw}) snippet too short`)
      assert.ok(entry.imports.some(line => line.includes('@umstack/')), `${slug} (${fw}) missing @umstack import`)
    }
    assert.equal(/\bfrom\s+['"]react(?:-dom)?['"]/.test(guide.remix.code), false, `${slug} remix guide must not import react`)
    assert.ok(guide.remix.code.includes('@remix-run/component'), `${slug} remix guide must use @remix-run/component`)
  }
})
