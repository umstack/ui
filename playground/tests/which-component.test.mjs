import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

installPage('<!doctype html><html lang="en"><body><main></main></body></html>', 'http://localhost:3000/#which-component')

const { registry } = await import('../src/registry.ts')
const { setLocale } = await import('../src/i18n.ts')
const {
  DECISION_QUESTIONS,
  ROOT_QUESTION_ID,
  evaluateWizard,
  resolveRecommendation,
} = await import('../src/which-component-model.ts')
const { renderWhichComponent } = await import('../src/views/which-component.ts')

const main = document.querySelector('main')

afterEach(() => {
  main.replaceChildren()
  setLocale('en')
})

test('every branch in the decision tree ends in valid registry recommendations', () => {
  const knownSlugs = new Set(registry.map(entry => entry.slug))
  const visited = new Set()

  function walk(questionId) {
    assert.ok(!visited.has(questionId), `Cycle detected at question ${questionId}`)
    visited.add(questionId)
    const question = DECISION_QUESTIONS[questionId]
    assert.ok(question, `Missing question: ${questionId}`)
    assert.ok(question.options.length >= 2)

    for (const option of question.options) {
      assert.ok(option.label.en.trim() && option.label.uk.trim())
      if (option.nextQuestionId) {
        walk(option.nextQuestionId)
      } else {
        assert.ok(option.recommendation, `Leaf option ${option.id} has no recommendation`)
        assert.ok(option.recommendation.primarySlugs.length >= 1)
        for (const slug of option.recommendation.primarySlugs) {
          assert.ok(knownSlugs.has(slug), `Unknown slug in recommendation (${option.id}): ${slug}`)
        }
      }
    }
  }

  walk(ROOT_QUESTION_ID)
})

test('resolveRecommendation dynamically includes newly registered components in matching categories', () => {
  const leaf = evaluateWizard([
    { questionId: 'goal', optionId: 'feedback' },
    { questionId: 'feedback-kind', optionId: 'feedback-inline' },
  ])
  assert.ok(leaf.recommendation)
  const augmented = [
    ...registry,
    {
      name: 'ResultBanner',
      slug: 'result-banner',
      category: 'Feedback',
      description: 'Synthetic newly added feedback component.',
      status: 'beta',
    },
  ]
  const resolved = resolveRecommendation(leaf.recommendation, augmented)
  assert.ok(resolved.primary.some(item => item.slug === 'alert'))
  assert.ok(resolved.moreInCategory.some(item => item.slug === 'result-banner'))
})

test('evaluateWizard ignores unknown question or option ids cleanly', () => {
  const bad = evaluateWizard([{ questionId: 'goal', optionId: 'does-not-exist' }])
  assert.equal(bad.currentQuestionId, 'goal')
  assert.equal(bad.history.length, 0)
  assert.equal(bad.recommendation, null)
})

test('wizard UI steps through questions, navigates back, restarts, and renders in Ukrainian', () => {
  renderWhichComponent(main)
  assert.equal(main.querySelector('h1').textContent, 'Which component do I need?')
  const goalButtons = [...main.querySelectorAll('.chooser__option')]
  assert.ok(goalButtons.length >= 5)

  // Pick "Open an overlay or guide attention" -> "Yes — block the page..."
  goalButtons.find(btn => btn.textContent.includes('overlay')).click()
  const overlayButtons = [...main.querySelectorAll('.chooser__option')]
  overlayButtons.find(btn => btn.textContent.includes('block the rest') || btn.textContent.includes('Yes')).click()

  const cards = [...main.querySelectorAll('.chooser__card--primary')]
  assert.ok(cards.some(card => card.getAttribute('href') === '#modal'))
  assert.ok(cards.some(card => card.getAttribute('href') === '#alert-dialog'))

  // Previous question returns to step 2
  const backBtn = [...main.querySelectorAll('.chooser__secondary-btn')].find(btn => btn.textContent.includes('Previous'))
  backBtn.click()
  assert.ok(main.querySelector('.chooser__question'))
  assert.equal(main.querySelectorAll('.chooser__crumb').length, 1)

  // Restart returns to step 1
  const restartBtn = [...main.querySelectorAll('.chooser__secondary-btn')].find(btn => btn.textContent.includes('Start over'))
  restartBtn.click()
  assert.equal(main.querySelectorAll('.chooser__crumb').length, 0)

  // Ukrainian rendering
  setLocale('uk')
  renderWhichComponent(main)
  assert.equal(main.querySelector('h1').textContent, 'Який компонент мені потрібен?')
})
