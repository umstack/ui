import { mergeAriaIds } from './a11y.js'
import { inlineArrowStep } from './direction.js'
import { observeInteractOutside } from './interact-outside.js'
import { foldSearchText } from './search-text.js'
import type { ValidationBehavior } from './types.js'

export type EmojiCategoryId =
  | 'recent'
  | 'smileys'
  | 'gestures'
  | 'nature'
  | 'food'
  | 'travel'
  | 'activities'
  | 'objects'
  | 'symbols'

export type EmojiSkinTone = '' | '\u{1F3FB}' | '\u{1F3FC}' | '\u{1F3FD}' | '\u{1F3FE}' | '\u{1F3FF}'

export interface EmojiItem {
  emoji: string
  name: string
  category: Exclude<EmojiCategoryId, 'recent'>
  keywords: readonly string[]
  skinTone?: boolean
}

export interface EmojiPickerLabels {
  field: string
  placeholder: string
  search: string
  clear: string
  empty: string
  results: (count: number) => string
  selected: (name: string) => string
  skinTone: string
  skinTones: Readonly<Record<EmojiSkinTone, string>>
  categories: Readonly<Record<EmojiCategoryId, string>>
  required: string
}

export interface EmojiPickerOptions {
  value?: string
  defaultValue?: string
  /** Render the picker panel inline instead of inside a trigger popover. Defaults to `false`. */
  inline?: boolean
  /** Controlled recently-used emojis. */
  recent?: readonly string[]
  defaultRecent?: readonly string[]
  maxRecent?: number
  /** Controlled skin tone modifier. */
  skinTone?: EmojiSkinTone
  defaultSkinTone?: EmojiSkinTone
  /** Number of columns in the emoji grid. Defaults to `8`. */
  columns?: number
  /** Custom or extended emoji list. Defaults to the curated Unicode set. */
  emojis?: readonly EmojiItem[]
  locale?: string
  clearable?: boolean
  required?: boolean
  disabled?: boolean
  readOnly?: boolean
  label?: string
  placeholder?: string
  ariaLabel?: string
  ariaLabelledby?: string
  ariaDescribedby?: string
  description?: string
  errorMessage?: string
  validationBehavior?: ValidationBehavior
  labels?: Partial<Omit<EmojiPickerLabels, 'categories' | 'skinTones'>> & {
    categories?: Partial<Readonly<Record<EmojiCategoryId, string>>>
    skinTones?: Partial<Readonly<Record<EmojiSkinTone, string>>>
  }
}

export interface EmojiPickerView {
  value: string
  selectedName: string | undefined
  displayText: string
  empty: boolean
  inline: boolean
  open: boolean
  query: string
  activeCategory: EmojiCategoryId
  skinTone: EmojiSkinTone
  columns: number
  labels: EmojiPickerLabels
  triggerLabel: string | undefined
  triggerLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  customValidity: string
  behavior: ValidationBehavior
  locked: boolean
  showClear: boolean
  status: string
}

export const emojiSkinTones: readonly EmojiSkinTone[] = [
  '',
  '\u{1F3FB}',
  '\u{1F3FC}',
  '\u{1F3FD}',
  '\u{1F3FE}',
  '\u{1F3FF}',
]

const categoryOrder: readonly Exclude<EmojiCategoryId, 'recent'>[] = [
  'smileys', 'gestures', 'nature', 'food', 'travel', 'activities', 'objects', 'symbols',
]

const categoryIcons: Readonly<Record<EmojiCategoryId, string>> = {
  recent: '🕒',
  smileys: '😀',
  gestures: '👋',
  nature: '🌿',
  food: '🍎',
  travel: '✈️',
  activities: '⚽',
  objects: '💡',
  symbols: '❤️',
}

/** Curated Unicode emoji catalog with English and Ukrainian search keywords. */
export const defaultEmojiCatalog: readonly EmojiItem[] = [
  // Smileys & Emotions
  { emoji: '😀', name: 'Grinning face', category: 'smileys', keywords: ['smile', 'happy', 'усмішка', 'радість', 'смайл'] },
  { emoji: '😄', name: 'Grinning face with smiling eyes', category: 'smileys', keywords: ['happy', 'joy', 'сміх', 'радісний'] },
  { emoji: '😂', name: 'Face with tears of joy', category: 'smileys', keywords: ['laugh', 'lol', 'сльози', 'сміх'] },
  { emoji: '🥹', name: 'Face holding back tears', category: 'smileys', keywords: ['touched', 'proud', 'зворушений'] },
  { emoji: '😊', name: 'Smiling face with smiling eyes', category: 'smileys', keywords: ['blush', 'warm', 'ніжний', 'усмішка'] },
  { emoji: '😉', name: 'Winking face', category: 'smileys', keywords: ['wink', 'підморгування'] },
  { emoji: '😍', name: 'Smiling face with heart-eyes', category: 'smileys', keywords: ['love', 'adore', 'кохання', 'закоханий'] },
  { emoji: '🥰', name: 'Smiling face with hearts', category: 'smileys', keywords: ['love', 'hearts', 'любов', 'сердечка'] },
  { emoji: '😎', name: 'Smiling face with sunglasses', category: 'smileys', keywords: ['cool', 'крутий', 'окуляри'] },
  { emoji: '🤩', name: 'Star-struck', category: 'smileys', keywords: ['wow', 'excited', 'захват', 'зірки'] },
  { emoji: '🤔', name: 'Thinking face', category: 'smileys', keywords: ['think', 'hmm', 'думаю', 'роздуми'] },
  { emoji: '😮', name: 'Face with open mouth', category: 'smileys', keywords: ['surprised', 'здивування'] },
  { emoji: '😢', name: 'Crying face', category: 'smileys', keywords: ['sad', 'tear', 'сум', 'плач'] },
  { emoji: '😡', name: 'Enraged face', category: 'smileys', keywords: ['angry', 'mad', 'злість'] },
  { emoji: '🥳', name: 'Partying face', category: 'smileys', keywords: ['party', 'celebrate', 'свято', 'вечірка'] },
  { emoji: '😴', name: 'Sleeping face', category: 'smileys', keywords: ['sleep', 'tired', 'сон', 'втома'] },
  // Gestures & People (skin-tone capable)
  { emoji: '👋', name: 'Waving hand', category: 'gestures', keywords: ['hello', 'bye', 'привіт', 'бувай'], skinTone: true },
  { emoji: '👍', name: 'Thumbs up', category: 'gestures', keywords: ['like', 'approve', 'yes', 'добре', 'лайк', 'ок'], skinTone: true },
  { emoji: '👎', name: 'Thumbs down', category: 'gestures', keywords: ['dislike', 'no', 'погано'], skinTone: true },
  { emoji: '👏', name: 'Clapping hands', category: 'gestures', keywords: ['applause', 'bravo', 'оплески', 'браво'], skinTone: true },
  { emoji: '🙌', name: 'Raising hands', category: 'gestures', keywords: ['hooray', 'celebrate', 'ура'], skinTone: true },
  { emoji: '🙏', name: 'Folded hands', category: 'gestures', keywords: ['thanks', 'please', 'дякую', 'будь ласка'], skinTone: true },
  { emoji: '🤝', name: 'Handshake', category: 'gestures', keywords: ['deal', 'agree', 'угода', 'рукостискання'] },
  { emoji: '💪', name: 'Flexed biceps', category: 'gestures', keywords: ['strong', 'сила', 'міць'], skinTone: true },
  { emoji: '✌️', name: 'Victory hand', category: 'gestures', keywords: ['peace', 'victory', 'перемога', 'мир'], skinTone: true },
  { emoji: '👌', name: 'OK hand', category: 'gestures', keywords: ['ok', 'perfect', 'чудово'], skinTone: true },
  { emoji: '🤞', name: 'Crossed fingers', category: 'gestures', keywords: ['luck', 'удачі', 'щасти'], skinTone: true },
  { emoji: '🫶', name: 'Heart hands', category: 'gestures', keywords: ['love', 'support', 'підтримка', 'серце'], skinTone: true },
  { emoji: '✍️', name: 'Writing hand', category: 'gestures', keywords: ['write', 'sign', 'писати', 'підпис'], skinTone: true },
  { emoji: '🙋', name: 'Person raising hand', category: 'gestures', keywords: ['question', 'volunteer', 'питання'], skinTone: true },
  { emoji: '🤷', name: 'Person shrugging', category: 'gestures', keywords: ['shrug', 'dunno', 'не знаю'], skinTone: true },
  { emoji: '🧑‍💻', name: 'Technologist', category: 'gestures', keywords: ['developer', 'code', 'розробник', 'код'], skinTone: true },
  // Nature & Animals
  { emoji: '🌿', name: 'Herb', category: 'nature', keywords: ['leaf', 'green', 'рослина', 'зелень'] },
  { emoji: '🌻', name: 'Sunflower', category: 'nature', keywords: ['flower', 'соняшник', 'квітка'] },
  { emoji: '🌸', name: 'Cherry blossom', category: 'nature', keywords: ['spring', 'flower', 'весна', 'цвіт'] },
  { emoji: '🌲', name: 'Evergreen tree', category: 'nature', keywords: ['tree', 'forest', 'дерево', 'ліс'] },
  { emoji: '☀️', name: 'Sun', category: 'nature', keywords: ['sunny', 'weather', 'сонце', 'погода'] },
  { emoji: '🌙', name: 'Crescent moon', category: 'nature', keywords: ['night', 'moon', 'ніч', 'місяць'] },
  { emoji: '⭐', name: 'Star', category: 'nature', keywords: ['favorite', 'зірка', 'обране'] },
  { emoji: '⚡', name: 'High voltage', category: 'nature', keywords: ['fast', 'lightning', 'блискавка', 'швидко'] },
  { emoji: '🔥', name: 'Fire', category: 'nature', keywords: ['hot', 'lit', 'вогонь', 'гаряче'] },
  { emoji: '💧', name: 'Droplet', category: 'nature', keywords: ['water', 'вода', 'крапля'] },
  { emoji: '🐶', name: 'Dog face', category: 'nature', keywords: ['dog', 'pet', 'собака', 'пес'] },
  { emoji: '🐱', name: 'Cat face', category: 'nature', keywords: ['cat', 'pet', 'кіт', 'кішка'] },
  // Food & Drink
  { emoji: '☕', name: 'Hot beverage', category: 'food', keywords: ['coffee', 'tea', 'кава', 'чай'] },
  { emoji: '🍵', name: 'Teacup without handle', category: 'food', keywords: ['tea', 'matcha', 'чай'] },
  { emoji: '🍎', name: 'Red apple', category: 'food', keywords: ['fruit', 'яблуко', 'фрукт'] },
  { emoji: '🍕', name: 'Pizza', category: 'food', keywords: ['food', 'піца', 'їжа'] },
  { emoji: '🥐', name: 'Croissant', category: 'food', keywords: ['bakery', 'breakfast', 'круасан', 'сніданок'] },
  { emoji: '🎂', name: 'Birthday cake', category: 'food', keywords: ['cake', 'birthday', 'торт', 'день народження'] },
  { emoji: '🥗', name: 'Green salad', category: 'food', keywords: ['healthy', 'салат'] },
  { emoji: '🍫', name: 'Chocolate bar', category: 'food', keywords: ['sweet', 'шоколад'] },
  // Travel & Places
  { emoji: '🏠', name: 'House', category: 'travel', keywords: ['home', 'дім', 'будинок'] },
  { emoji: '🏢', name: 'Office building', category: 'travel', keywords: ['work', 'office', 'офіс', 'робота'] },
  { emoji: '🏫', name: 'School', category: 'travel', keywords: ['education', 'university', 'школа', 'навчання'] },
  { emoji: '✈️', name: 'Airplane', category: 'travel', keywords: ['flight', 'trip', 'літак', 'подорож'] },
  { emoji: '🚆', name: 'Train', category: 'travel', keywords: ['rail', 'потяг', 'поїзд'] },
  { emoji: '🚗', name: 'Automobile', category: 'travel', keywords: ['car', 'авто', 'машина'] },
  { emoji: '🌍', name: 'Globe showing Europe-Africa', category: 'travel', keywords: ['world', 'earth', 'світ', 'земля'] },
  { emoji: '🧭', name: 'Compass', category: 'travel', keywords: ['navigate', 'компас', 'навігація'] },
  // Activities
  { emoji: '🎉', name: 'Party popper', category: 'activities', keywords: ['congrats', 'celebration', 'вітаю', 'свято'] },
  { emoji: '🏆', name: 'Trophy', category: 'activities', keywords: ['winner', 'award', 'перемога', 'кубок'] },
  { emoji: '🎯', name: 'Bullseye', category: 'activities', keywords: ['goal', 'target', 'ціль', 'мета'] },
  { emoji: '🚀', name: 'Rocket', category: 'activities', keywords: ['launch', 'ship', 'ракета', 'запуск'] },
  { emoji: '🎨', name: 'Artist palette', category: 'activities', keywords: ['design', 'art', 'дизайн', 'мистецтво'] },
  { emoji: '🎵', name: 'Musical note', category: 'activities', keywords: ['music', 'музика'] },
  { emoji: '⚽', name: 'Soccer ball', category: 'activities', keywords: ['football', 'sport', 'футбол', 'спорт'] },
  { emoji: '🧩', name: 'Puzzle piece', category: 'activities', keywords: ['plugin', 'puzzle', 'пазл'] },
  // Objects
  { emoji: '💡', name: 'Light bulb', category: 'objects', keywords: ['idea', 'tip', 'ідея', 'порада'] },
  { emoji: '📌', name: 'Pushpin', category: 'objects', keywords: ['pin', 'закріпити'] },
  { emoji: '📎', name: 'Paperclip', category: 'objects', keywords: ['attach', 'файл', 'вкладення'] },
  { emoji: '📅', name: 'Calendar', category: 'objects', keywords: ['date', 'schedule', 'календар', 'дата'] },
  { emoji: '📝', name: 'Memo', category: 'objects', keywords: ['note', 'edit', 'нотатка', 'запис'] },
  { emoji: '📚', name: 'Books', category: 'objects', keywords: ['study', 'docs', 'книги', 'документація'] },
  { emoji: '💻', name: 'Laptop', category: 'objects', keywords: ['computer', 'ноутбук', 'компʼютер'] },
  { emoji: '🔒', name: 'Locked', category: 'objects', keywords: ['security', 'private', 'замок', 'безпека'] },
  { emoji: '🔔', name: 'Bell', category: 'objects', keywords: ['notification', 'alert', 'сповіщення'] },
  { emoji: '📧', name: 'E-mail', category: 'objects', keywords: ['mail', 'пошта', 'лист'] },
  { emoji: '🔍', name: 'Magnifying glass tilted left', category: 'objects', keywords: ['search', 'пошук'] },
  { emoji: '⚙️', name: 'Gear', category: 'objects', keywords: ['settings', 'налаштування'] },
  // Symbols & Flags
  { emoji: '❤️', name: 'Red heart', category: 'symbols', keywords: ['love', 'heart', 'серце', 'любов'] },
  { emoji: '💙', name: 'Blue heart', category: 'symbols', keywords: ['heart', 'blue', 'синє серце'] },
  { emoji: '💛', name: 'Yellow heart', category: 'symbols', keywords: ['heart', 'yellow', 'жовте серце'] },
  { emoji: '✅', name: 'Check mark button', category: 'symbols', keywords: ['done', 'ok', 'готово', 'виконано'] },
  { emoji: '❌', name: 'Cross mark', category: 'symbols', keywords: ['cancel', 'no', 'скасувати', 'помилка'] },
  { emoji: '⚠️', name: 'Warning', category: 'symbols', keywords: ['caution', 'увага', 'попередження'] },
  { emoji: 'ℹ️', name: 'Information', category: 'symbols', keywords: ['info', 'інформація'] },
  { emoji: '✨', name: 'Sparkles', category: 'symbols', keywords: ['new', 'magic', 'іскри', 'нове'] },
  { emoji: '🇺🇦', name: 'Flag: Ukraine', category: 'symbols', keywords: ['ukraine', 'ua', 'україна', 'прапор'] },
  { emoji: '🇵🇱', name: 'Flag: Poland', category: 'symbols', keywords: ['poland', 'pl', 'польща', 'прапор'] },
  { emoji: '🇬🇧', name: 'Flag: United Kingdom', category: 'symbols', keywords: ['uk', 'gb', 'британія', 'прапор'] },
  { emoji: '🇺🇸', name: 'Flag: United States', category: 'symbols', keywords: ['us', 'usa', 'сша', 'прапор'] },
]

const defaultCategories: Readonly<Record<EmojiCategoryId, string>> = {
  recent: 'Recently used',
  smileys: 'Smileys & Emotion',
  gestures: 'People & Gestures',
  nature: 'Nature & Animals',
  food: 'Food & Drink',
  travel: 'Travel & Places',
  activities: 'Activities',
  objects: 'Objects',
  symbols: 'Symbols & Flags',
}

const defaultSkinTones: Readonly<Record<EmojiSkinTone, string>> = {
  '': 'Default skin tone',
  '\u{1F3FB}': 'Light skin tone',
  '\u{1F3FC}': 'Medium-light skin tone',
  '\u{1F3FD}': 'Medium skin tone',
  '\u{1F3FE}': 'Medium-dark skin tone',
  '\u{1F3FF}': 'Dark skin tone',
}

const defaultLabels: EmojiPickerLabels = {
  field: 'Emoji',
  placeholder: 'Choose an emoji',
  search: 'Search emoji',
  clear: 'Clear emoji',
  empty: 'No emoji found.',
  results: count => `${count} ${count === 1 ? 'emoji' : 'emojis'} found.`,
  selected: name => `Selected ${name}.`,
  skinTone: 'Skin tone',
  skinTones: defaultSkinTones,
  categories: defaultCategories,
  required: 'Choose an emoji.',
}

const skinTonePattern = /[\u{1F3FB}-\u{1F3FF}]/gu

/** Removes any Fitzpatrick skin-tone modifier from an emoji string. */
export function stripSkinTone(emoji: string): string {
  return emoji.replace(skinTonePattern, '')
}

/** Applies a Fitzpatrick skin-tone modifier to a skin-tone-capable emoji (including ZWJ sequences). */
export function applySkinTone(item: EmojiItem, tone: EmojiSkinTone): string {
  if (!tone || !item.skinTone) return item.emoji
  const zwj = item.emoji.indexOf('\u200D')
  if (zwj > 0) {
    const base = item.emoji.slice(0, zwj).replace(/\uFE0F$/, '')
    return `${base}${tone}${item.emoji.slice(zwj)}`
  }
  return `${item.emoji.replace(/\uFE0F$/, '')}${tone}`
}

/** Filters emojis by name or English/Ukrainian keywords using `foldSearchText`. */
export function searchEmojis(
  emojis: readonly EmojiItem[],
  query: string,
  locale = 'en',
): EmojiItem[] {
  const folded = foldSearchText(query.trim(), locale)
  if (!folded) return [...emojis]
  const words = folded.split(/\s+/)
  return emojis.filter(item => {
    const haystack = foldSearchText(`${item.name} ${item.keywords.join(' ')} ${item.emoji}`, locale)
    return words.every(word => haystack.includes(word))
  })
}

export interface RenderedEmoji {
  emoji: string
  name: string
  category: EmojiCategoryId
}

/** Shared state machine for EmojiPicker across all seven adapters. */
export class EmojiPickerState {
  noValidate = false
  private readonly id: string
  private options: EmojiPickerOptions
  private internalValue: string
  private internalRecent: string[]
  private internalTone: EmojiSkinTone
  private openState = false
  private queryState = ''
  private categoryState: EmojiCategoryId = 'smileys'
  private focusedIndex = 0
  private touched = false
  private status = ''

  constructor(id: string, options: EmojiPickerOptions = {}) {
    this.id = id
    this.options = options
    this.internalValue = options.defaultValue ?? ''
    this.internalRecent = [...(options.defaultRecent ?? [])]
    this.internalTone = options.defaultSkinTone ?? ''
  }

  private get catalog(): readonly EmojiItem[] { return this.options.emojis ?? defaultEmojiCatalog }
  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get locale(): string { return this.options.locale ?? 'en' }
  private get maxRecent(): number { return Math.max(1, this.options.maxRecent ?? 12) }

  get inline(): boolean { return !!this.options.inline }
  get columns(): number { return Math.max(4, this.options.columns ?? 8) }
  get open(): boolean { return this.inline || this.openState }
  get value(): string { return this.options.value !== undefined ? this.options.value : this.internalValue }
  get recent(): readonly string[] { return this.options.recent ?? this.internalRecent }
  get skinTone(): EmojiSkinTone { return this.options.skinTone !== undefined ? this.options.skinTone : this.internalTone }
  get query(): string { return this.queryState }
  get activeCategory(): EmojiCategoryId {
    if (this.categoryState === 'recent' && !this.recent.length) return 'smileys'
    return this.categoryState
  }
  get activeIndex(): number { return this.focusedIndex }

  get labels(): EmojiPickerLabels {
    const custom = this.options.labels
    return {
      ...defaultLabels,
      ...custom,
      categories: { ...defaultCategories, ...custom?.categories },
      skinTones: { ...defaultSkinTones, ...custom?.skinTones },
    }
  }

  get availableCategories(): EmojiCategoryId[] {
    const categories: EmojiCategoryId[] = []
    if (this.recent.length > 0) categories.push('recent')
    const present = new Set(this.catalog.map(item => item.category))
    for (const cat of categoryOrder) {
      if (present.has(cat)) categories.push(cat)
    }
    return categories
  }

  findName(emoji: string): string | undefined {
    if (!emoji) return undefined
    const stripped = stripSkinTone(emoji).replace(/\uFE0F/g, '')
    const match = this.catalog.find(item => item.emoji === emoji || item.emoji.replace(/\uFE0F/g, '') === stripped)
    return match?.name
  }

  visibleEmojis(): RenderedEmoji[] {
    const tone = this.skinTone
    if (this.queryState.trim()) {
      return searchEmojis(this.catalog, this.queryState, this.locale).map(item => ({
        emoji: applySkinTone(item, tone),
        name: item.name,
        category: item.category,
      }))
    }
    if (this.activeCategory === 'recent') {
      return this.recent.map(emoji => ({
        emoji,
        name: this.findName(emoji) ?? emoji,
        category: 'recent',
      }))
    }
    return this.catalog
      .filter(item => item.category === this.activeCategory)
      .map(item => ({
        emoji: applySkinTone(item, tone),
        name: item.name,
        category: item.category,
      }))
  }

  sync(options: EmojiPickerOptions): void {
    this.options = options
    if (this.locked && this.openState) this.close()
  }

  show(): boolean {
    if (this.locked || this.inline) return false
    this.openState = true
    this.queryState = ''
    this.focusedIndex = 0
    return true
  }

  close(): void {
    if (!this.openState) return
    this.openState = false
    this.queryState = ''
  }

  search(query: string): void {
    this.queryState = query
    this.focusedIndex = 0
    const matches = this.visibleEmojis()
    this.status = matches.length ? this.labels.results(matches.length) : this.labels.empty
  }

  setCategory(category: EmojiCategoryId): void {
    this.queryState = ''
    this.categoryState = category
    this.focusedIndex = 0
  }

  setSkinTone(tone: EmojiSkinTone): boolean {
    if (this.locked || this.skinTone === tone) return false
    if (this.options.skinTone === undefined) this.internalTone = tone
    this.status = this.labels.skinTones[tone]
    return true
  }

  setFocusedIndex(index: number): void {
    const count = this.visibleEmojis().length
    if (!count) {
      this.focusedIndex = 0
      return
    }
    this.focusedIndex = Math.max(0, Math.min(count - 1, index))
  }

  select(emoji: string, name?: string): { changed: boolean; value: string; recent: string[] } {
    if (this.locked || !emoji) return { changed: false, value: this.value, recent: [...this.recent] }
    const previous = this.value
    if (this.options.value === undefined) this.internalValue = emoji
    const nextRecent = [emoji, ...this.recent.filter(item => item !== emoji)].slice(0, this.maxRecent)
    if (this.options.recent === undefined) this.internalRecent = nextRecent
    this.touched = true
    this.status = this.labels.selected(name ?? this.findName(emoji) ?? emoji)
    if (!this.inline) this.close()
    return { changed: previous !== emoji, value: emoji, recent: nextRecent }
  }

  clear(): { changed: boolean; value: string } {
    if (this.locked || !this.value) return { changed: false, value: this.value }
    if (this.options.value === undefined) this.internalValue = ''
    this.touched = true
    this.status = ''
    return { changed: true, value: '' }
  }

  reset(): void {
    this.internalValue = this.options.defaultValue ?? ''
    this.touched = false
    this.status = ''
    this.close()
  }

  showValidation(): void {
    this.touched = true
  }

  get view(): EmojiPickerView {
    const labels = this.labels
    const value = this.value
    const selectedName = this.findName(value)
    const placeholder = this.options.placeholder ?? labels.placeholder
    const behavior: ValidationBehavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const validationError = this.options.required && !value ? labels.required : ''
    const externalError = this.options.errorMessage ?? ''
    const error = externalError || (this.touched ? validationError : '')
    const customValidity = behavior === 'native' ? (externalError || validationError) : ''

    const labelId = this.options.label ? `${this.id}-label` : undefined
    const triggerLabelledby = mergeAriaIds(this.options.ariaLabelledby, labelId)
    const triggerLabel = triggerLabelledby ? undefined : (this.options.ariaLabel ?? labels.field)
    const describedBy = mergeAriaIds(
      this.options.ariaDescribedby,
      this.options.description ? `${this.id}-description` : undefined,
      error ? `${this.id}-error` : undefined,
    )

    return {
      value,
      selectedName,
      displayText: value ? (selectedName ? `${value} ${selectedName}` : value) : placeholder,
      empty: !value,
      inline: this.inline,
      open: this.open,
      query: this.queryState,
      activeCategory: this.activeCategory,
      skinTone: this.skinTone,
      columns: this.columns,
      labels,
      triggerLabel,
      triggerLabelledby,
      describedBy,
      error,
      customValidity,
      behavior,
      locked: this.locked,
      showClear: !!(this.options.clearable && value && !this.locked),
      status: this.status,
    }
  }
}

export interface EmojiPickerBinding {
  onValueChange(value: string): void
  onRecentChange?(recent: string[]): void
  onSkinToneChange?(tone: EmojiSkinTone): void
  render(): void
}

function syncPopover(popup: HTMLElement | null, open: boolean): void {
  if (!popup?.isConnected) return
  if (typeof popup.showPopover === 'function') {
    try {
      if (popup.matches(':popover-open') === open) return
      if (open) popup.showPopover()
      else popup.hidePopover()
      return
    } catch {
      // Fall back to hidden attribute.
    }
  }
  popup.hidden = !open
}

/**
 * Renders the emoji picker panel inside `.emoji-picker-panel` and wires keyboard grid navigation,
 * skin tone selection, category tabs, search, popover positioning, and form lifecycle.
 */
export class EmojiPickerController {
  private readonly root: HTMLElement
  private readonly state: EmojiPickerState
  private readonly binding: EmojiPickerBinding
  private events: AbortController | undefined
  private resets = new Set<ReturnType<typeof setTimeout>>()
  private lastPanelKey = ''
  private lastGridKey = ''

  constructor(root: HTMLElement, state: EmojiPickerState, binding: EmojiPickerBinding) {
    this.root = root
    this.state = state
    this.binding = binding
  }

  private trigger(): HTMLButtonElement | null { return this.root.querySelector('.emoji-picker-trigger') }
  private clearBtn(): HTMLButtonElement | null { return this.root.querySelector('.emoji-picker-clear') }
  private panel(): HTMLElement | null { return this.root.querySelector('.emoji-picker-panel') }
  private searchInput(): HTMLInputElement | null { return this.root.querySelector('.emoji-picker-search') }

  connect(): void {
    if (this.events) return
    this.events = new AbortController()
    const { signal } = this.events

    const control = this.root.querySelector<HTMLElement>('.emoji-picker-control')
    const panelEl = this.panel()
    const triggerEl = this.trigger()
    if (!this.state.inline && control && panelEl && triggerEl?.id) {
      const anchor = `--um-${triggerEl.id.replace(/[^\w-]/g, '-')}`
      control.style.setProperty('anchor-name', anchor)
      panelEl.style.setProperty('position-anchor', anchor)
    }

    this.root.addEventListener('click', event => {
      if (!(event.target instanceof Element)) return
      if (this.clearBtn()?.contains(event.target)) {
        event.stopPropagation()
        const { changed, value } = this.state.clear()
        this.sync()
        if (changed) this.binding.onValueChange(value)
        this.binding.render()
        this.trigger()?.focus()
        return
      }
      if (this.trigger()?.contains(event.target)) {
        if (this.state.open) {
          this.state.close()
          this.sync()
          this.binding.render()
          this.trigger()?.focus()
        } else if (this.state.show()) {
          this.sync()
          this.binding.render()
          this.searchInput()?.focus()
        }
        return
      }
      const catBtn = event.target.closest<HTMLButtonElement>('[data-emoji-category]')
      if (catBtn && this.root.contains(catBtn)) {
        this.state.setCategory(catBtn.dataset.emojiCategory as EmojiCategoryId)
        this.sync()
        this.binding.render()
        return
      }
      const toneBtn = event.target.closest<HTMLButtonElement>('[data-emoji-tone]')
      if (toneBtn && this.root.contains(toneBtn)) {
        const tone = (toneBtn.dataset.emojiTone ?? '') as EmojiSkinTone
        if (this.state.setSkinTone(tone)) {
          this.sync()
          this.binding.onSkinToneChange?.(tone)
          this.binding.render()
        }
        return
      }
      const emojiBtn = event.target.closest<HTMLButtonElement>('[data-emoji-value]')
      if (emojiBtn && this.root.contains(emojiBtn)) {
        const value = emojiBtn.dataset.emojiValue ?? ''
        const name = emojiBtn.dataset.emojiName
        const result = this.state.select(value, name)
        this.sync()
        if (result.changed) this.binding.onValueChange(result.value)
        this.binding.onRecentChange?.(result.recent)
        this.binding.render()
        if (!this.state.inline) this.trigger()?.focus()
      }
    }, { signal })

    this.root.addEventListener('input', event => {
      if (event.target === this.searchInput()) {
        this.state.search((event.target as HTMLInputElement).value)
        this.sync()
        this.binding.render()
      }
    }, { signal })

    this.root.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return
      if (event.target === this.trigger() && !this.state.open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
        event.preventDefault()
        if (this.state.show()) {
          this.sync()
          this.binding.render()
          this.searchInput()?.focus()
        }
        return
      }
      if (!this.state.open) return
      if (event.key === 'Escape' && !this.state.inline) {
        event.preventDefault()
        this.state.close()
        this.sync()
        this.binding.render()
        this.trigger()?.focus()
        return
      }
      const target = event.target
      if (target instanceof HTMLButtonElement && target.dataset.emojiIndex !== undefined) {
        const current = Number(target.dataset.emojiIndex)
        const count = this.state.visibleEmojis().length
        const cols = this.state.columns
        let next: number | undefined
        const inlineStep = inlineArrowStep(event.key, this.root)
        if (inlineStep !== undefined) next = current + inlineStep
        else if (event.key === 'ArrowDown') next = current + cols
        else if (event.key === 'ArrowUp') next = current - cols
        else if (event.key === 'Home') next = event.ctrlKey ? 0 : Math.floor(current / cols) * cols
        else if (event.key === 'End') next = event.ctrlKey ? count - 1 : Math.min(count - 1, Math.floor(current / cols) * cols + cols - 1)
        if (next !== undefined) {
          event.preventDefault()
          const clamped = Math.max(0, Math.min(count - 1, next))
          this.state.setFocusedIndex(clamped)
          this.syncGridFocus(clamped)
        }
      }
    }, { signal })

    this.root.addEventListener('focusout', event => {
      if (event.relatedTarget instanceof Node && this.root.contains(event.relatedTarget)) return
      queueMicrotask(() => {
        if (signal.aborted || this.root.contains(this.root.ownerDocument.activeElement)) return
        if (!this.state.inline && this.state.open) this.state.close()
        this.state.showValidation()
        this.sync()
        this.binding.render()
      })
    }, { signal })

    this.root.addEventListener('invalid', () => {
      this.state.showValidation()
      this.sync()
      this.binding.render()
      ;(this.trigger() ?? this.searchInput())?.focus()
    }, { capture: true, signal })

    if (!this.state.inline) {
      const stopOutside = observeInteractOutside(() => [this.panel(), this.trigger()], () => {
        if (this.state.open) {
          this.state.close()
          this.sync()
          this.binding.render()
        }
      })
      signal.addEventListener('abort', stopOutside, { once: true })
    }

    const form = this.root.closest('form')
    if (form) {
      form.addEventListener('submit', () => {
        this.state.showValidation()
        this.sync()
        this.binding.render()
      }, { signal })
      form.addEventListener('reset', event => {
        const task = setTimeout(() => {
          this.resets.delete(task)
          if (event.defaultPrevented) return
          this.state.reset()
          this.sync()
          this.binding.render()
        }, 0)
        this.resets.add(task)
      }, { signal })
      const readNoValidate = () => {
        if (this.state.noValidate === form.noValidate) return
        this.state.noValidate = form.noValidate
        this.sync()
        this.binding.render()
      }
      const observer = new MutationObserver(readNoValidate)
      observer.observe(form, { attributes: true, attributeFilter: ['novalidate'] })
      signal.addEventListener('abort', () => observer.disconnect(), { once: true })
      readNoValidate()
    }

    this.sync()
  }

  disconnect(): void {
    this.events?.abort()
    this.events = undefined
    for (const task of this.resets) clearTimeout(task)
    this.resets.clear()
    this.lastPanelKey = ''
    this.lastGridKey = ''
    if (!this.state.inline) this.state.close()
  }

  private syncGridFocus(index: number): void {
    const buttons = this.root.querySelectorAll<HTMLButtonElement>('[data-emoji-index]')
    buttons.forEach((btn, i) => {
      btn.tabIndex = i === index ? 0 : -1
      if (i === index) btn.focus()
    })
  }

  sync(): void {
    const { view } = this.state
    const hidden = this.root.querySelector<HTMLInputElement>('.emoji-picker-value')
    if (hidden) {
      if (hidden.value !== view.value) hidden.value = view.value
      hidden.setCustomValidity(view.customValidity)
    }
    const panel = this.panel()
    if (!panel) return

    if (!view.inline) syncPopover(panel, view.open)
    if (!view.open) return

    const doc = this.root.ownerDocument
    const categories = this.state.availableCategories
    const panelKey = `${view.locked}|${view.labels.search}|${view.labels.skinTone}|${categories.join(',')}`
    if (panelKey !== this.lastPanelKey) {
      this.lastPanelKey = panelKey
      this.buildPanelShell(doc, panel, categories)
    }

    const search = this.searchInput()
    if (search && search.value !== view.query) search.value = view.query

    for (const btn of panel.querySelectorAll<HTMLButtonElement>('[data-emoji-category]')) {
      const selected = !view.query.trim() && btn.dataset.emojiCategory === view.activeCategory
      btn.setAttribute('aria-selected', String(selected))
      btn.disabled = view.locked
    }
    for (const btn of panel.querySelectorAll<HTMLButtonElement>('[data-emoji-tone]')) {
      const pressed = btn.dataset.emojiTone === view.skinTone
      btn.setAttribute('aria-pressed', String(pressed))
      btn.disabled = view.locked
    }

    const visible = this.state.visibleEmojis()
    const gridKey = `${view.activeCategory}|${view.skinTone}|${view.query}|${view.value}|${view.columns}|${view.locked}|${visible.map(item => item.emoji).join('')}`
    if (gridKey !== this.lastGridKey) {
      this.lastGridKey = gridKey
      this.renderGrid(doc, panel, visible)
    }
  }

  private buildPanelShell(doc: Document, panel: HTMLElement, categories: readonly EmojiCategoryId[]): void {
    const { labels, locked } = this.state.view
    const searchWrap = doc.createElement('div')
    searchWrap.className = 'emoji-picker-search-row'

    const search = doc.createElement('input')
    search.type = 'search'
    search.className = 'emoji-picker-search'
    search.autocomplete = 'off'
    search.spellcheck = false
    search.placeholder = labels.search
    search.setAttribute('aria-label', labels.search)
    search.disabled = locked
    searchWrap.append(search)

    const toneBar = doc.createElement('div')
    toneBar.className = 'emoji-picker-tones'
    toneBar.setAttribute('role', 'group')
    toneBar.setAttribute('aria-label', labels.skinTone)
    for (const tone of emojiSkinTones) {
      const btn = doc.createElement('button')
      btn.type = 'button'
      btn.className = 'emoji-picker-tone'
      btn.dataset.emojiTone = tone
      btn.setAttribute('aria-label', labels.skinTones[tone])
      btn.setAttribute('aria-pressed', String(tone === this.state.skinTone))
      btn.disabled = locked
      btn.textContent = tone ? `✋${tone}` : '✋'
      toneBar.append(btn)
    }

    const tabs = doc.createElement('div')
    tabs.className = 'emoji-picker-tabs'
    tabs.setAttribute('role', 'tablist')
    tabs.setAttribute('aria-label', labels.field)
    for (const cat of categories) {
      const tab = doc.createElement('button')
      tab.type = 'button'
      tab.className = 'emoji-picker-tab'
      tab.setAttribute('role', 'tab')
      tab.dataset.emojiCategory = cat
      tab.setAttribute('aria-label', labels.categories[cat])
      tab.title = labels.categories[cat]
      tab.setAttribute('aria-selected', String(cat === this.state.activeCategory))
      tab.disabled = locked
      tab.textContent = categoryIcons[cat]
      tabs.append(tab)
    }

    const gridHost = doc.createElement('div')
    gridHost.className = 'emoji-picker-grid-host'

    panel.replaceChildren(searchWrap, toneBar, tabs, gridHost)
  }

  private renderGrid(doc: Document, panel: HTMLElement, items: readonly RenderedEmoji[]): void {
    const host = panel.querySelector<HTMLElement>('.emoji-picker-grid-host')
    if (!host) return
    const { labels, columns, value, locked } = this.state.view
    if (!items.length) {
      const empty = doc.createElement('p')
      empty.className = 'emoji-picker-empty'
      empty.textContent = labels.empty
      host.replaceChildren(empty)
      return
    }

    const grid = doc.createElement('div')
    grid.className = 'emoji-picker-grid'
    grid.setAttribute('role', 'grid')
    grid.setAttribute('aria-label', this.state.query.trim() ? labels.search : labels.categories[this.state.activeCategory])
    grid.style.setProperty('--emoji-picker-columns', String(columns))

    const activeIdx = Math.min(this.state.activeIndex, items.length - 1)
    for (let rowStart = 0; rowStart < items.length; rowStart += columns) {
      const row = doc.createElement('div')
      row.className = 'emoji-picker-row'
      row.setAttribute('role', 'row')
      const slice = items.slice(rowStart, rowStart + columns)
      slice.forEach((item, offset) => {
        const index = rowStart + offset
        const cell = doc.createElement('span')
        cell.setAttribute('role', 'gridcell')
        const btn = doc.createElement('button')
        btn.type = 'button'
        btn.className = 'emoji-picker-cell'
        btn.dataset.emojiValue = item.emoji
        btn.dataset.emojiName = item.name
        btn.dataset.emojiIndex = String(index)
        btn.setAttribute('aria-label', item.name)
        btn.setAttribute('aria-pressed', String(item.emoji === value))
        btn.title = item.name
        btn.tabIndex = index === activeIdx ? 0 : -1
        btn.disabled = locked
        btn.textContent = item.emoji
        cell.append(btn)
        row.append(cell)
      })
      grid.append(row)
    }

    host.replaceChildren(grid)
  }
}
