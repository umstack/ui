import { describe, expect, it } from 'vitest'
import { formatColor, parseColor } from '../color.js'

const canonical = (text: string) => {
  const color = parseColor(text)
  return color && formatColor(color)
}

describe('color parsing and formatting', () => {
  it.each([
    ['#006FEE', '#006fee'],
    ['006fee', '#006fee'],
    ['  #0f8 ', '#00ff88'],
    ['#0f88', '#00ff8888'],
    ['#006fee80', '#006fee80'],
    ['#006feeff', '#006fee'],
    ['RebeccaPurple', '#663399'],
    ['white', '#ffffff'],
    ['transparent', '#00000000'],
    ['rgb(0, 111, 238)', '#006fee'],
    ['rgba(0, 111, 238, 0.5)', '#006fee80'],
    ['rgb(0 111 238 / 50%)', '#006fee80'],
    ['rgb(100% 0% 50%)', '#ff0080'],
    ['rgb(300 -20 0)', '#ff0000'],
    ['hsl(0 100% 50%)', '#ff0000'],
    ['hsl(120deg, 100%, 25%)', '#008000'],
    ['hsla(-120, 100%, 50%, .2)', '#0000ff33'],
    ['hsl(212.02 100% 46.67%)', '#006fee'],
  ])('reads %s as %s', (text, expected) => {
    expect(canonical(text)).toBe(expected)
  })

  it.each([
    undefined, '', '   ', '#', '#12', '#12345', '#1234567', '#ggg', 'blurple', 'currentcolor', 'toString',
    'rgb(1 2)', 'rgb(1, 2, 3, 4, 5)', 'rgb(1 2 3 / 1 / 1)', 'rgb(1 2 x)', 'rgb(10deg 2 3)', 'hsl(50% 10% 10%)',
    'hsl(10 20deg 30%)', 'rgb(1 2 3', 'url(#fff)',
  ])('rejects %s', text => {
    expect(parseColor(text)).toBeUndefined()
  })

  it('round-trips every channel byte and every whole opacity percent', () => {
    for (let byte = 0; byte < 256; byte++) {
      const pair = byte.toString(16).padStart(2, '0')
      const text = `#${pair}00${pair}${pair === 'ff' ? '' : pair}`
      expect(canonical(text)).toBe(text)
    }
    for (let percent = 0; percent <= 100; percent++) {
      const text = formatColor({ red: 1, green: 2, blue: 3, alpha: percent / 100 })
      expect(Math.round(parseColor(text)!.alpha * 100)).toBe(percent)
    }
  })
})
