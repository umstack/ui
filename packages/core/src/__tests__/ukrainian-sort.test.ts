import { describe, expect, it } from 'vitest'
import { compareUkrainian, createUkrainianCollator, sortUkrainian } from '../ukrainian-sort.js'

describe('ukrainian-sort', () => {
  it('orders the full 33-letter Ukrainian alphabet including Ґ, Є, І, Ї', () => {
    const alphabet = [
      'А', 'Б', 'В', 'Г', 'Ґ', 'Д', 'Е', 'Є', 'Ж', 'З', 'И', 'І', 'Ї', 'Й',
      'К', 'Л', 'М', 'Н', 'О', 'П', 'Р', 'С', 'Т', 'У', 'Ф', 'Х', 'Ц', 'Ч',
      'Ш', 'Щ', 'Ь', 'Ю', 'Я',
    ]
    const shuffled = [...alphabet].reverse()
    expect(sortUkrainian(shuffled)).toEqual(alphabet)
  })

  it('sorts Ukrainian personal names in the right order around Ґ, Є, І, Ї', () => {
    const input = [
      'Ярослав',
      'Ґалаґан',
      'Галина',
      'Гліб',
      'Євген',
      'Едуард',
      'Іван',
      'Ирій',
      'Їжакевич',
      'Йосип',
      'Андрій',
      'Богдан',
      'Юрій',
      'Щербак',
    ]
    expect(sortUkrainian(input)).toEqual([
      'Андрій',
      'Богдан',
      'Галина',
      'Гліб',
      'Ґалаґан',
      'Едуард',
      'Євген',
      'Ирій',
      'Іван',
      'Їжакевич',
      'Йосип',
      'Щербак',
      'Юрій',
      'Ярослав',
    ])
  })

  it('does not mutate the input array and handles empty and single-item lists', () => {
    const original = ['Яна', 'Анна']
    const sorted = sortUkrainian(original)
    expect(sorted).toEqual(['Анна', 'Яна'])
    expect(original).toEqual(['Яна', 'Анна'])
    expect(sortUkrainian([])).toEqual([])
    expect(sortUkrainian(['Єва'])).toEqual(['Єва'])
  })

  it('supports object key selectors and numeric ordering', () => {
    const people = [
      { id: 1, name: 'Їжак 10' },
      { id: 2, name: 'Іван' },
      { id: 3, name: 'Їжак 2' },
      { id: 4, name: 'Ґриґорій' },
      { id: 5, name: 'Григорій' },
    ]
    expect(sortUkrainian(people, person => person.name).map(person => person.name)).toEqual([
      'Григорій',
      'Ґриґорій',
      'Іван',
      'Їжак 2',
      'Їжак 10',
    ])
  })

  it('treats all Ukrainian apostrophe variants consistently and handles decomposed Unicode', () => {
    expect(compareUkrainian("Кам'янець", 'Кам’янець')).toBe(0)
    expect(compareUkrainian('Кам’янець', 'Камʼянець')).toBe(0)
    expect(compareUkrainian('Київ', 'Киі\u0308в')).toBe(0)
    // In Ukrainian dictionary order, apostrophes do not come before letters: і < я.
    expect(sortUkrainian(['Камʼянець', 'Камінь', "Кам'янець", 'Кам’янець'])[0]).toBe('Камінь')
  })

  it('builds a reusable collator with custom options', () => {
    const nonNumeric = createUkrainianCollator({ numeric: false })
    expect(nonNumeric('Файл 10', 'Файл 2')).toBeLessThan(0)
    const numeric = createUkrainianCollator({ numeric: true })
    expect(numeric('Файл 2', 'Файл 10')).toBeLessThan(0)
  })
})

it('places Latin, digits and foreign Cyrillic consistently and keeps the order of equal names', () => {
  const words = ['ґ', 'ы', 'д', 'Я', 'z', '10', '2', 'а', 'ё', 'Zoe']
  const expected = sortUkrainian(words)
  for (let shift = 1; shift < words.length; shift++) {
    expect(sortUkrainian([...words.slice(shift), ...words.slice(0, shift)])).toEqual(expected)
  }
  const same = [{ id: 1, name: 'Дем’ян' }, { id: 2, name: "Дем'ян" }, { id: 3, name: 'Демʼян' }]
  expect(sortUkrainian(same, item => item.name).map(item => item.id)).toEqual([1, 2, 3])
})
