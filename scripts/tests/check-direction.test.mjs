import assert from 'node:assert/strict'
import test from 'node:test'
import { checkDirection, findDirectionProblems } from '../check-direction.mjs'

const css = declarations => findDirectionProblems('a.css', `.a {\n${declarations}\n}`).map(problem => problem.line - 1)
const script = source => findDirectionProblems('a.ts', source).map(problem => problem.line)

test('every library source follows the reading direction or explains why not', async () => {
  const { checked, failures } = await checkDirection(new URL('../../', import.meta.url))
  assert.ok(checked > 300, `only ${checked} files were found`)
  assert.deepEqual(failures, [])
})

test('flags stylesheet rules that fix a side', () => {
  for (const declaration of [
    'left: 0;',
    'right: 1rem;',
    'margin-left: 1rem;',
    'padding-right: 1rem !important;',
    'border-left: 1px solid red;',
    'border-top-left-radius: 4px;',
    'padding: 0 1rem 0 2rem;',
    'border-radius: 4px 0 0 4px;',
    'text-align: left;',
    'float: right;',
    'transform-origin: left center;',
    'transition: left 200ms;',
    'position-area: block-end span-inline-end;',
    'position-area: bottom span-right;',
    'background: linear-gradient(to right, red, blue);',
    'background-image: linear-gradient(110deg, rgb(0 0 0 / 0.1), blue);',
    'inset-inline-start: 50%;',
    'translate: 100% 0;',
    'transform: scale(0.9) translateX(-0.5rem);',
    'transform: translate(var(--shift), 0);',
  ]) assert.deepEqual(css(declaration), [1], declaration)
})

test('accepts logical, mirrored, symmetric, and centering stylesheet rules', () => {
  for (const declaration of [
    'inset-inline-start: 0;',
    'left: 50%; translate: -50% 0;',
    'padding: 1rem 2rem 0 2rem;',
    'border-radius: 4px 4px 0 0;',
    'text-align: start;',
    'transform-origin: var(--um-side-start);',
    'position-area: bottom var(--um-span-end);',
    'position-area: block-end;',
    'background: linear-gradient(to var(--um-side-end), red, blue);',
    'background: linear-gradient(to bottom, red, blue);',
    'translate: calc(var(--um-inline-sign) * 100%) 0;',
    'translate: 0 0.5rem;',
    '--shift: calc(var(--um-inline-sign) * 4px); translate: var(--shift) 0;',
    '&[data-placement="left"]:hover { color: red; }',
  ]) assert.deepEqual(css(declaration), [], declaration)
})

test('a reason covers its rule and the flagged lines right after it, not the rest of the block', () => {
  assert.deepEqual(css([
    '/* rtl: safe areas belong to the device. */',
    'padding-left: 1rem;',
    'padding-right: 2rem;',
    'color: red;',
    'left: 0;',
  ].join('\n')), [5])
  assert.deepEqual(css('left: 0; /* rtl: a pointer position is physical. */'), [])
  assert.deepEqual(css('left: 0; /* rtl: */'), [1])
  assert.deepEqual(css('/* left: 0; */'), [])
})

test('flags scripts that read or compare sides without the shared direction helper', () => {
  assert.deepEqual(script("if (getComputedStyle(node).direction === 'rtl') move()"), [1])
  assert.deepEqual(script('const atStart = node.scrollLeft <= 1'), [1])
  assert.deepEqual(script("\nif (event.key === 'ArrowLeft') move(-1)"), [2])
  assert.deepEqual(script('cursor.style.left = "4px"'), [1])

  assert.deepEqual(script('const position = Math.abs(node.scrollLeft)'), [])
  assert.deepEqual(script("const step = inlineArrowStep(event.key, node)\nif (event.key === 'ArrowLeft') stop()"), [])
  assert.deepEqual(script("// rtl: codes read left to right, so arrows stay physical.\nif (key === 'ArrowLeft') move(-1)"), [])
})
