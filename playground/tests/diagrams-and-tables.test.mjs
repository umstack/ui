import assert from 'node:assert/strict'
import { test } from 'node:test'
import './support/source-modules.mjs'

const labels = await import('../src/diagrams-and-tables-labels.ts')
const { addComment, commentThreadData, removeComment } = await import('../src/diagrams-and-tables-data.ts')

/** Arguments that fit every label function of the group. */
const calls = {
  activityFeedUk: { groupedSummary: [{ actors: ['Олена', 'Тарас'], events: [1, 2], target: 'Силабус' }, 'Зміни'], groupExpanded: [5] },
  comparisonTableUk: { toggleGroup: ['Безпека', true] },
  flowDiagramUk: { summary: [{ approved: 1, total: 3, active: 1 }], selected: ['Крок', 'Очікує'] },
  pivotTableUk: { cell: ['Ряд', 'Осінь', '5'], sortedAnnouncement: ['Осінь', 'asc'] },
  seatMapUk: { itemAriaLabel: [{ label: 'A1', row: 'A' }, 'Вільне', ''] },
}

for (const [name, texts] of Object.entries(labels)) {
  test(`${name} has only Ukrainian texts`, () => {
    const check = (key, value) => {
      if (typeof value === 'object') { for (const [inner, text] of Object.entries(value)) check(inner, text); return }
      const text = typeof value === 'function' ? value(...calls[name]?.[key] ?? [2, 2]) : value
      assert.match(text, /[а-яіїєґ]/i, `${key}: ${text}`)
      assert.doesNotMatch(text, /undefined|NaN|[a-z]{3,}/i, `${key}: ${text}`)
    }
    check(name, texts)
  })
}

test('counted words take the right Ukrainian form', () => {
  assert.deepEqual([1, 2, 5, 11, 21, 22, 112].map(labels.commentThreadUk.repliesCount),
    ['1 відповідь', '2 відповіді', '5 відповідей', '11 відповідей', '21 відповідь', '22 відповіді', '112 відповідей'])
})

test('the comment demos add an answer under its parent and delete a branch', () => {
  const { comments } = commentThreadData.uk
  const answered = addComment(comments, 'c2', 'Так', 'uk')
  assert.equal(answered[0].replies[0].replies[0].body, 'Так')
  assert.equal(answered[0].replies[0].replies[0].time, 'Щойно')
  assert.equal(removeComment(answered, 'c2')[0].replies.length, 1)
  assert.equal(comments[0].replies[0].replies, undefined)
})
