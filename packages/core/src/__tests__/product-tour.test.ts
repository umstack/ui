import { describe, expect, it } from 'vitest'
import { placeTourCard } from '../product-tour.js'

describe('placeTourCard', () => {
  const card = { width: 200, height: 100 }
  const viewport = { width: 1000, height: 600 }
  const at = (left: number, top: number, width = 50, height = 20) => ({ left, top, width, height })

  it('centres the card on the preferred side', () => {
    expect(placeTourCard(at(400, 300), card, viewport)).toEqual({ left: 325, top: 332, side: 'bottom' })
    expect(placeTourCard(at(400, 300), card, viewport, 'right')).toEqual({ left: 462, top: 260, side: 'right' })
  })
  it('swaps left and right in right-to-left layouts', () => {
    expect(placeTourCard(at(400, 300), card, viewport, 'left', true).side).toBe('right')
    expect(placeTourCard(at(400, 300), card, viewport, 'top', true).side).toBe('top')
  })
  it('uses the opposite side, then any side with room', () => {
    expect(placeTourCard(at(400, 560), card, viewport).side).toBe('top')
    expect(placeTourCard(at(10, 300), card, viewport, 'left').side).toBe('right')
    expect(placeTourCard(at(400, 0, 50, 600), card, viewport, 'top').side).toBe('right')
  })
  it('keeps the tour card in the viewport, also when nothing fits or the element is off screen', () => {
    expect(placeTourCard(at(0, 300), card, viewport).left).toBe(8)
    expect(placeTourCard(at(0, 0, 1000, 600), card, viewport)).toEqual({ left: 400, top: 492, side: 'bottom' })
    expect(placeTourCard(at(400, -900), card, viewport).top).toBe(8)
    expect(placeTourCard(at(400, -900), card, viewport, 'bottom', false, false).top).toBe(-868)
  })
})
