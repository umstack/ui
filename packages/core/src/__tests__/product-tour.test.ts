import { afterEach, describe, expect, it, vi } from 'vitest'
import { measureTarget, placeTourCard } from '../product-tour.js'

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

describe('measureTarget', () => {
  afterEach(() => { vi.restoreAllMocks(); document.body.replaceChildren() })

  /** Boxes come from `data-box="left top width height"`. An element without one has an empty box. */
  function page(html: string) {
    document.body.innerHTML = html
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const [left = 0, top = 0, width = 0, height = 0] = this.getAttribute('data-box')?.split(' ').map(Number) ?? []
      return DOMRect.fromRect({ x: left, y: top, width, height })
    })
    return document.querySelector('#target')!
  }

  it('covers the control inside an inline host such as um-button', () => {
    const target = page('<um-button id="target" data-box="10 20 80 18"><button data-box="10 10 80 40"></button></um-button>')
    expect(measureTarget(target)).toMatchObject({ left: 10, top: 10, width: 80, height: 40, element: target })
  })
  it('uses the content of a host without a box, and scrolls to that content', () => {
    const target = page('<um-field id="target" style="display: contents"><label data-box="10 10 50 20"></label><input data-box="10 30 200 40"></um-field>')
    expect(measureTarget(target)).toMatchObject({ left: 10, top: 10, width: 200, height: 60, element: target.firstElementChild })
  })
  it('leaves out an open list or dialog that belongs to the control', () => {
    const target = page('<um-select id="target" data-box="10 10 80 18"><div popover style="display: block" data-box="10 60 300 400"></div></um-select>')
    expect(measureTarget(target)).toMatchObject({ width: 80, height: 18 })
  })
  it('reports nothing when neither the host nor its content has a box', () => {
    expect(measureTarget(page('<um-field id="target" style="display: contents"><input></um-field>'))).toBeUndefined()
    expect(measureTarget(page('<um-field id="target" style="display: none"><input data-box="1 1 9 9"></um-field>'))).toBeUndefined()
  })
})
