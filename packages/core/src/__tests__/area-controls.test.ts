import { describe, expect, it } from 'vitest'
import { clampRange, moveRangeHandle } from '../range-slider.js'
import { clampSplitterSize } from '../splitter.js'

describe('clampRange', () => {
  it('puts values on the steps from the minimum, without rounding noise', () => {
    expect(clampRange([0.14, 0.29], { min: 0, max: 1, step: 0.1 })).toEqual([0.1, 0.3])
    expect(clampRange([4, 100], { min: 1, max: 10, step: 4 })).toEqual([5, 9])
  })

  it('sorts swapped values, and replaces those that are not numbers with the limits', () => {
    expect(clampRange([80, 20])).toEqual([20, 80])
    expect(clampRange([Number.NaN, 40])).toEqual([0, 40])
    expect(clampRange([10, Number.NaN])).toEqual([10, 100])
  })

  it('keeps the distance, also at the end of the scale', () => {
    expect(clampRange([30, 32], { minDistance: 10 })).toEqual([30, 40])
    expect(clampRange([98, 100], { minDistance: 10 })).toEqual([90, 100])
    expect(clampRange([0, 0], { minDistance: 7, step: 5 })).toEqual([0, 10])
    expect(clampRange([0, 0], { minDistance: 500 })).toEqual([0, 100])
  })
})

it('moves one handle up to the other one', () => {
  expect(moveRangeHandle([20, 60], 0, 90, { minDistance: 5 })).toEqual([55, 60])
  expect(moveRangeHandle([20, 60], 1, -5)).toEqual([20, 20])
  expect(moveRangeHandle([20, 60], 1, 33.4)).toEqual([20, 33])
})

it('keeps the size of a panel between its limits, and closes one that is nearly closed', () => {
  expect(clampSplitterSize(2)).toBe(10)
  expect(clampSplitterSize(97, { maxSize: 70 })).toBe(70)
  expect(clampSplitterSize(9, { minSize: 20, collapsible: true })).toBe(0)
  expect(clampSplitterSize(12, { minSize: 20, collapsible: true })).toBe(20)
  expect(clampSplitterSize(50, { minSize: 80, maxSize: 20 })).toBe(80)
  expect(clampSplitterSize(Number.NaN)).toBe(50)
})
