import { mergeAriaIds } from './a11y.js'
import { inlineArrowStep } from './direction.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable, pageLocale } from './i18n/labels.js'
import { observeInteractOutside } from './interact-outside.js'
import { alternateSearchText, foldSearchText } from './search-text.js'
import { createStoredPreference } from './stored-preference.js'
import type { StoredPreferenceStore } from './stored-preference.js'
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
  /** English name. Screen readers read it, and search finds it. */
  name: string
  /** Names in other languages, by language code such as `uk`. Used when `locale` has that language. */
  names?: Readonly<Record<string, string>>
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
  /**
   * Remembers the recently used emojis in the browser (`localStorage`) under this key. Pickers with the same key share
   * them. When storage is blocked, they are kept until the page closes. Has no effect with `recent`.
   */
  recentStorageKey?: string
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
  /** Texts of the page's locale provider. `labels` and the text props win over it. */
  i18n?: I18nContextValue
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
  { emoji: '😀', name: 'Grinning face', names: { uk: 'Усміхнене обличчя' }, category: 'smileys', keywords: ['smile', 'happy', 'усмішка', 'радість', 'смайл'] },
  { emoji: '😄', name: 'Grinning face with smiling eyes', names: { uk: 'Широка усмішка з усміхненими очима' }, category: 'smileys', keywords: ['happy', 'joy', 'сміх', 'радісний'] },
  { emoji: '😂', name: 'Face with tears of joy', names: { uk: 'Обличчя зі слізьми радості' }, category: 'smileys', keywords: ['laugh', 'lol', 'сльози', 'сміх'] },
  { emoji: '🥹', name: 'Face holding back tears', names: { uk: 'Обличчя, що стримує сльози' }, category: 'smileys', keywords: ['touched', 'proud', 'зворушений'] },
  { emoji: '😊', name: 'Smiling face with smiling eyes', names: { uk: 'Ніжна усмішка' }, category: 'smileys', keywords: ['blush', 'warm', 'ніжний', 'усмішка'] },
  { emoji: '😉', name: 'Winking face', names: { uk: 'Підморгування' }, category: 'smileys', keywords: ['wink', 'підморгування'] },
  { emoji: '😍', name: 'Smiling face with heart-eyes', names: { uk: 'Закохане обличчя' }, category: 'smileys', keywords: ['love', 'adore', 'кохання', 'закоханий'] },
  { emoji: '🥰', name: 'Smiling face with hearts', names: { uk: 'Усмішка із серцями' }, category: 'smileys', keywords: ['love', 'hearts', 'любов', 'сердечка'] },
  { emoji: '😎', name: 'Smiling face with sunglasses', names: { uk: 'Усмішка в сонцезахисних окулярах' }, category: 'smileys', keywords: ['cool', 'крутий', 'окуляри'] },
  { emoji: '🤩', name: 'Star-struck', names: { uk: 'Захоплене обличчя' }, category: 'smileys', keywords: ['wow', 'excited', 'захват', 'зірки'] },
  { emoji: '🤔', name: 'Thinking face', names: { uk: 'Обличчя в роздумах' }, category: 'smileys', keywords: ['think', 'hmm', 'думаю', 'роздуми'] },
  { emoji: '😮', name: 'Face with open mouth', names: { uk: 'Здивоване обличчя' }, category: 'smileys', keywords: ['surprised', 'здивування'] },
  { emoji: '😢', name: 'Crying face', names: { uk: 'Плач' }, category: 'smileys', keywords: ['sad', 'tear', 'сум', 'плач'] },
  { emoji: '😡', name: 'Enraged face', names: { uk: 'Розлючене обличчя' }, category: 'smileys', keywords: ['angry', 'mad', 'злість'] },
  { emoji: '🥳', name: 'Partying face', names: { uk: 'Святкове обличчя' }, category: 'smileys', keywords: ['party', 'celebrate', 'свято', 'вечірка'] },
  { emoji: '😴', name: 'Sleeping face', names: { uk: 'Сонне обличчя' }, category: 'smileys', keywords: ['sleep', 'tired', 'сон', 'втома'] },
  // Gestures & People (skin-tone capable)
  { emoji: '👋', name: 'Waving hand', names: { uk: 'Помах рукою' }, category: 'gestures', keywords: ['hello', 'bye', 'привіт', 'бувай'], skinTone: true },
  { emoji: '👍', name: 'Thumbs up', names: { uk: 'Великий палець угору' }, category: 'gestures', keywords: ['like', 'approve', 'yes', 'добре', 'лайк', 'ок'], skinTone: true },
  { emoji: '👎', name: 'Thumbs down', names: { uk: 'Великий палець униз' }, category: 'gestures', keywords: ['dislike', 'no', 'погано'], skinTone: true },
  { emoji: '👏', name: 'Clapping hands', names: { uk: 'Оплески' }, category: 'gestures', keywords: ['applause', 'bravo', 'оплески', 'браво'], skinTone: true },
  { emoji: '🙌', name: 'Raising hands', names: { uk: 'Підняті руки' }, category: 'gestures', keywords: ['hooray', 'celebrate', 'ура'], skinTone: true },
  { emoji: '🙏', name: 'Folded hands', names: { uk: 'Складені долоні' }, category: 'gestures', keywords: ['thanks', 'please', 'дякую', 'будь ласка'], skinTone: true },
  { emoji: '🤝', name: 'Handshake', names: { uk: 'Рукостискання' }, category: 'gestures', keywords: ['deal', 'agree', 'угода', 'рукостискання'], skinTone: true },
  { emoji: '💪', name: 'Flexed biceps', names: { uk: 'Напружений біцепс' }, category: 'gestures', keywords: ['strong', 'сила', 'міць'], skinTone: true },
  { emoji: '✌️', name: 'Victory hand', names: { uk: 'Знак перемоги' }, category: 'gestures', keywords: ['peace', 'victory', 'перемога', 'мир'], skinTone: true },
  { emoji: '👌', name: 'OK hand', names: { uk: 'Знак «Окей»' }, category: 'gestures', keywords: ['ok', 'perfect', 'чудово'], skinTone: true },
  { emoji: '🤞', name: 'Crossed fingers', names: { uk: 'Схрещені пальці' }, category: 'gestures', keywords: ['luck', 'удачі', 'щасти'], skinTone: true },
  { emoji: '🫶', name: 'Heart hands', names: { uk: 'Серце з рук' }, category: 'gestures', keywords: ['love', 'support', 'підтримка', 'серце'], skinTone: true },
  { emoji: '✍️', name: 'Writing hand', names: { uk: 'Рука, що пише' }, category: 'gestures', keywords: ['write', 'sign', 'писати', 'підпис'], skinTone: true },
  { emoji: '🙋', name: 'Person raising hand', names: { uk: 'Людина з піднятою рукою' }, category: 'gestures', keywords: ['question', 'volunteer', 'питання'], skinTone: true },
  { emoji: '🤷', name: 'Person shrugging', names: { uk: 'Людина, що знизує плечима' }, category: 'gestures', keywords: ['shrug', 'dunno', 'не знаю'], skinTone: true },
  { emoji: '🧑‍💻', name: 'Technologist', names: { uk: 'Програміст або програмістка' }, category: 'gestures', keywords: ['developer', 'code', 'розробник', 'код'], skinTone: true },
  // Nature & Animals
  { emoji: '🌿', name: 'Herb', names: { uk: 'Трава' }, category: 'nature', keywords: ['leaf', 'green', 'рослина', 'зелень'] },
  { emoji: '🌻', name: 'Sunflower', names: { uk: 'Соняшник' }, category: 'nature', keywords: ['flower', 'соняшник', 'квітка'] },
  { emoji: '🌸', name: 'Cherry blossom', names: { uk: 'Цвіт вишні' }, category: 'nature', keywords: ['spring', 'flower', 'весна', 'цвіт'] },
  { emoji: '🌲', name: 'Evergreen tree', names: { uk: 'Ялинка' }, category: 'nature', keywords: ['tree', 'forest', 'дерево', 'ліс'] },
  { emoji: '☀️', name: 'Sun', names: { uk: 'Сонце' }, category: 'nature', keywords: ['sunny', 'weather', 'сонце', 'погода'] },
  { emoji: '🌙', name: 'Crescent moon', names: { uk: 'Півмісяць' }, category: 'nature', keywords: ['night', 'moon', 'ніч', 'місяць'] },
  { emoji: '⭐', name: 'Star', names: { uk: 'Зірка' }, category: 'nature', keywords: ['favorite', 'зірка', 'обране'] },
  { emoji: '⚡', name: 'High voltage', names: { uk: 'Блискавка' }, category: 'nature', keywords: ['fast', 'lightning', 'блискавка', 'швидко'] },
  { emoji: '🔥', name: 'Fire', names: { uk: 'Вогонь' }, category: 'nature', keywords: ['hot', 'lit', 'вогонь', 'гаряче'] },
  { emoji: '💧', name: 'Droplet', names: { uk: 'Крапля' }, category: 'nature', keywords: ['water', 'вода', 'крапля'] },
  { emoji: '🐶', name: 'Dog face', names: { uk: 'Морда собаки' }, category: 'nature', keywords: ['dog', 'pet', 'собака', 'пес'] },
  { emoji: '🐱', name: 'Cat face', names: { uk: 'Морда кота' }, category: 'nature', keywords: ['cat', 'pet', 'кіт', 'кішка'] },
  // Food & Drink
  { emoji: '☕', name: 'Hot beverage', names: { uk: 'Гарячий напій' }, category: 'food', keywords: ['coffee', 'tea', 'кава', 'чай'] },
  { emoji: '🍵', name: 'Teacup without handle', names: { uk: 'Чашка чаю' }, category: 'food', keywords: ['tea', 'matcha', 'чай'] },
  { emoji: '🍎', name: 'Red apple', names: { uk: 'Червоне яблуко' }, category: 'food', keywords: ['fruit', 'яблуко', 'фрукт'] },
  { emoji: '🍕', name: 'Pizza', names: { uk: 'Піца' }, category: 'food', keywords: ['food', 'піца', 'їжа'] },
  { emoji: '🥐', name: 'Croissant', names: { uk: 'Круасан' }, category: 'food', keywords: ['bakery', 'breakfast', 'круасан', 'сніданок'] },
  { emoji: '🎂', name: 'Birthday cake', names: { uk: 'Святковий торт' }, category: 'food', keywords: ['cake', 'birthday', 'торт', 'день народження'] },
  { emoji: '🥗', name: 'Green salad', names: { uk: 'Зелений салат' }, category: 'food', keywords: ['healthy', 'салат'] },
  { emoji: '🍫', name: 'Chocolate bar', names: { uk: 'Плитка шоколаду' }, category: 'food', keywords: ['sweet', 'шоколад'] },
  // Travel & Places
  { emoji: '🏠', name: 'House', names: { uk: 'Будинок' }, category: 'travel', keywords: ['home', 'дім', 'будинок'] },
  { emoji: '🏢', name: 'Office building', names: { uk: 'Офісна будівля' }, category: 'travel', keywords: ['work', 'office', 'офіс', 'робота'] },
  { emoji: '🏫', name: 'School', names: { uk: 'Школа' }, category: 'travel', keywords: ['education', 'university', 'школа', 'навчання'] },
  { emoji: '✈️', name: 'Airplane', names: { uk: 'Літак' }, category: 'travel', keywords: ['flight', 'trip', 'літак', 'подорож'] },
  { emoji: '🚆', name: 'Train', names: { uk: 'Потяг' }, category: 'travel', keywords: ['rail', 'потяг', 'поїзд'] },
  { emoji: '🚗', name: 'Automobile', names: { uk: 'Автомобіль' }, category: 'travel', keywords: ['car', 'авто', 'машина'] },
  { emoji: '🌍', name: 'Globe showing Europe-Africa', names: { uk: 'Земля: Європа й Африка' }, category: 'travel', keywords: ['world', 'earth', 'світ', 'земля'] },
  { emoji: '🧭', name: 'Compass', names: { uk: 'Компас' }, category: 'travel', keywords: ['navigate', 'компас', 'навігація'] },
  // Activities
  { emoji: '🎉', name: 'Party popper', names: { uk: 'Хлопавка з конфеті' }, category: 'activities', keywords: ['congrats', 'celebration', 'вітаю', 'свято'] },
  { emoji: '🏆', name: 'Trophy', names: { uk: 'Кубок' }, category: 'activities', keywords: ['winner', 'award', 'перемога', 'кубок'] },
  { emoji: '🎯', name: 'Bullseye', names: { uk: 'Мішень' }, category: 'activities', keywords: ['goal', 'target', 'ціль', 'мета'] },
  { emoji: '🚀', name: 'Rocket', names: { uk: 'Ракета' }, category: 'activities', keywords: ['launch', 'ship', 'ракета', 'запуск'] },
  { emoji: '🎨', name: 'Artist palette', names: { uk: 'Палітра художника' }, category: 'activities', keywords: ['design', 'art', 'дизайн', 'мистецтво'] },
  { emoji: '🎵', name: 'Musical note', names: { uk: 'Нота' }, category: 'activities', keywords: ['music', 'музика'] },
  { emoji: '⚽', name: 'Soccer ball', names: { uk: 'Футбольний мʼяч' }, category: 'activities', keywords: ['football', 'sport', 'футбол', 'спорт'] },
  { emoji: '🧩', name: 'Puzzle piece', names: { uk: 'Пазл' }, category: 'activities', keywords: ['plugin', 'puzzle', 'пазл'] },
  // Objects
  { emoji: '💡', name: 'Light bulb', names: { uk: 'Лампочка' }, category: 'objects', keywords: ['idea', 'tip', 'ідея', 'порада'] },
  { emoji: '📌', name: 'Pushpin', names: { uk: 'Канцелярська кнопка' }, category: 'objects', keywords: ['pin', 'закріпити'] },
  { emoji: '📎', name: 'Paperclip', names: { uk: 'Скріпка' }, category: 'objects', keywords: ['attach', 'файл', 'вкладення'] },
  { emoji: '📅', name: 'Calendar', names: { uk: 'Календар' }, category: 'objects', keywords: ['date', 'schedule', 'календар', 'дата'] },
  { emoji: '📝', name: 'Memo', names: { uk: 'Нотатка' }, category: 'objects', keywords: ['note', 'edit', 'нотатка', 'запис'] },
  { emoji: '📚', name: 'Books', names: { uk: 'Книги' }, category: 'objects', keywords: ['study', 'docs', 'книги', 'документація'] },
  { emoji: '💻', name: 'Laptop', names: { uk: 'Ноутбук' }, category: 'objects', keywords: ['computer', 'ноутбук', 'компʼютер'] },
  { emoji: '🔒', name: 'Locked', names: { uk: 'Закритий замок' }, category: 'objects', keywords: ['security', 'private', 'замок', 'безпека'] },
  { emoji: '🔔', name: 'Bell', names: { uk: 'Дзвінок' }, category: 'objects', keywords: ['notification', 'alert', 'сповіщення'] },
  { emoji: '📧', name: 'E-mail', names: { uk: 'Електронний лист' }, category: 'objects', keywords: ['mail', 'пошта', 'лист'] },
  { emoji: '🔍', name: 'Magnifying glass tilted left', names: { uk: 'Лупа' }, category: 'objects', keywords: ['search', 'пошук'] },
  { emoji: '⚙️', name: 'Gear', names: { uk: 'Шестерня' }, category: 'objects', keywords: ['settings', 'налаштування'] },
  // Symbols & Flags
  { emoji: '❤️', name: 'Red heart', names: { uk: 'Червоне серце' }, category: 'symbols', keywords: ['love', 'heart', 'серце', 'любов'] },
  { emoji: '💙', name: 'Blue heart', names: { uk: 'Синє серце' }, category: 'symbols', keywords: ['heart', 'blue', 'синє серце'] },
  { emoji: '💛', name: 'Yellow heart', names: { uk: 'Жовте серце' }, category: 'symbols', keywords: ['heart', 'yellow', 'жовте серце'] },
  { emoji: '✅', name: 'Check mark button', names: { uk: 'Галочка на кнопці' }, category: 'symbols', keywords: ['done', 'ok', 'готово', 'виконано'] },
  { emoji: '❌', name: 'Cross mark', names: { uk: 'Хрестик' }, category: 'symbols', keywords: ['cancel', 'no', 'скасувати', 'помилка'] },
  { emoji: '⚠️', name: 'Warning', names: { uk: 'Попередження' }, category: 'symbols', keywords: ['caution', 'увага', 'попередження'] },
  { emoji: 'ℹ️', name: 'Information', names: { uk: 'Інформація' }, category: 'symbols', keywords: ['info', 'інформація'] },
  { emoji: '✨', name: 'Sparkles', names: { uk: 'Іскри' }, category: 'symbols', keywords: ['new', 'magic', 'іскри', 'нове'] },
  { emoji: '🇺🇦', name: 'Flag: Ukraine', names: { uk: 'Прапор України' }, category: 'symbols', keywords: ['ukraine', 'ua', 'україна', 'прапор'] },
  { emoji: '🇵🇱', name: 'Flag: Poland', names: { uk: 'Прапор Польщі' }, category: 'symbols', keywords: ['poland', 'pl', 'польща', 'прапор'] },
  { emoji: '🇬🇧', name: 'Flag: United Kingdom', names: { uk: 'Прапор Великої Британії' }, category: 'symbols', keywords: ['uk', 'gb', 'британія', 'прапор'] },
  { emoji: '🇺🇸', name: 'Flag: United States', names: { uk: 'Прапор США' }, category: 'symbols', keywords: ['us', 'usa', 'сша', 'прапор'] },
]

const emojiPickerLabels = /* @__PURE__ */ labelTable<EmojiPickerLabels>(({ t }) => ({
  field: t('emojiPicker.field', 'Emoji'),
  placeholder: t('emojiPicker.placeholder', 'Choose an emoji'),
  search: t('emojiPicker.search', 'Search emoji'),
  clear: t('emojiPicker.clear', 'Clear emoji'),
  empty: t('emojiPicker.empty', 'No emoji found.'),
  results: count => t('emojiPicker.results', { one: '{count} emoji found.', other: '{count} emojis found.' }, { count }),
  selected: name => t('emojiPicker.selected', 'Selected {name}.', { name }),
  skinTone: t('emojiPicker.skinTone', 'Skin tone'),
  skinTones: {
    '': t('emojiPicker.toneDefault', 'Default skin tone'),
    '\u{1F3FB}': t('emojiPicker.toneLight', 'Light skin tone'),
    '\u{1F3FC}': t('emojiPicker.toneMediumLight', 'Medium-light skin tone'),
    '\u{1F3FD}': t('emojiPicker.toneMedium', 'Medium skin tone'),
    '\u{1F3FE}': t('emojiPicker.toneMediumDark', 'Medium-dark skin tone'),
    '\u{1F3FF}': t('emojiPicker.toneDark', 'Dark skin tone'),
  },
  categories: {
    recent: t('emojiPicker.recent', 'Recently used'),
    smileys: t('emojiPicker.smileys', 'Smileys & Emotion'),
    gestures: t('emojiPicker.gestures', 'People & Gestures'),
    nature: t('emojiPicker.nature', 'Nature & Animals'),
    food: t('emojiPicker.food', 'Food & Drink'),
    travel: t('emojiPicker.travel', 'Travel & Places'),
    activities: t('emojiPicker.activities', 'Activities'),
    objects: t('emojiPicker.objects', 'Objects'),
    symbols: t('emojiPicker.symbols', 'Symbols & Flags'),
  },
  required: t('emojiPicker.required', 'Choose an emoji.'),
}))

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

/** Name of an emoji in the language of `locale`, or in English. */
export function emojiName(item: EmojiItem, locale = 'en'): string {
  return item.names?.[locale.split('-')[0]!.toLowerCase()] ?? item.name
}

const foldedEmojis = new WeakMap<EmojiItem, string>()

/**
 * Filters emojis by their names and keywords in every language. When nothing matches, tries the query as typed on the
 * other keyboard layout.
 */
export function searchEmojis(
  emojis: readonly EmojiItem[],
  query: string,
  locale = 'en',
): EmojiItem[] {
  const find = (text: string) => {
    const words = text.split(/\s+/)
    return emojis.filter(item => {
      let all = foldedEmojis.get(item)
      if (all === undefined) {
        all = foldSearchText([item.name, ...Object.values(item.names ?? {}), ...item.keywords, item.emoji].join(' '), locale)
        foldedEmojis.set(item, all)
      }
      return words.every(word => all.includes(word))
    })
  }
  const typed = query.trim()
  const folded = foldSearchText(typed, locale)
  if (!folded) return [...emojis]
  const matches = find(folded)
  const alternate = matches.length ? undefined : alternateSearchText(typed, locale)
  return alternate === undefined ? matches : find(alternate)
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
  private get locale(): string { return pageLocale(this.options.locale, this.options.i18n) ?? 'en' }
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
    const texts = emojiPickerLabels(undefined, this.options.i18n)
    const custom = this.options.labels
    if (!custom) return texts
    return {
      ...texts,
      ...custom,
      categories: { ...texts.categories, ...custom.categories },
      skinTones: { ...texts.skinTones, ...custom.skinTones },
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

  get recentStorageKey(): string | undefined { return this.options.recent ? undefined : this.options.recentStorageKey }

  /** Replaces what the user chose, without a request to the owner. Has no effect on controlled options. */
  assign(next: { value?: string; recent?: readonly string[]; skinTone?: EmojiSkinTone }): void {
    if (next.value !== undefined) this.internalValue = next.value
    if (next.recent) this.internalRecent = next.recent.slice(0, this.maxRecent)
    if (next.skinTone !== undefined) this.internalTone = next.skinTone
  }

  findName(emoji: string): string | undefined {
    if (!emoji) return undefined
    const stripped = stripSkinTone(emoji).replace(/\uFE0F/g, '')
    const match = this.catalog.find(item => item.emoji === emoji || item.emoji.replace(/\uFE0F/g, '') === stripped)
    return match && emojiName(match, this.locale)
  }

  visibleEmojis(): RenderedEmoji[] {
    const tone = this.skinTone
    if (this.queryState.trim()) {
      return searchEmojis(this.catalog, this.queryState, this.locale).map(item => ({
        emoji: applySkinTone(item, tone),
        name: emojiName(item, this.locale),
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
        name: emojiName(item, this.locale),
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

  /** Picking the chosen emoji once more clears it where there is no clear button. */
  isCleared(emoji: string): boolean {
    return this.inline && !!this.options.clearable && emoji === this.value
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
    const validationError = this.options.required && !this.options.readOnly && !value ? labels.required : ''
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
  // The adapter sets it with its next render, but a hidden popup cannot take focus before that.
  popup.hidden = !open
  if (typeof popup.showPopover === 'function') {
    try {
      if (popup.matches(':popover-open') === open) return
      if (open) popup.showPopover()
      else popup.hidePopover()
    } catch {
      // The hidden attribute alone is enough when the popover API is blocked.
    }
  }
}

const parts = ['emojiCategory', 'emojiTone', 'emojiValue'] as const

/** Rebuilds a part of the panel and gives focus back to the same button, if that button was replaced. */
function keepFocus(panel: HTMLElement, rebuild: () => void): void {
  const focused = panel.ownerDocument.activeElement
  rebuild()
  if (!(focused instanceof HTMLElement) || focused.isConnected) return
  const part = parts.find(name => focused.dataset[name] !== undefined)
  if (!part) return
  const buttons = [...panel.querySelectorAll<HTMLButtonElement>('button')]
  const same = buttons.find(button => button.dataset[part] === focused.dataset[part])
  ;(same ?? buttons.find(button => button.dataset.emojiValue !== undefined && button.tabIndex === 0))?.focus()
}

function readRecent(raw: string | null): string[] {
  try {
    const parsed: unknown = JSON.parse(raw ?? '[]')
    return Array.isArray(parsed) ? parsed.filter(item => typeof item === 'string') : []
  } catch {
    return []
  }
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
  private store: StoredPreferenceStore | undefined
  private storeKey: string | undefined
  private stopStore: (() => void) | undefined
  private shellKey = ''
  private tabsKey = ''
  private gridKey = ''

  constructor(root: HTMLElement, state: EmojiPickerState, binding: EmojiPickerBinding) {
    this.root = root
    this.state = state
    this.binding = binding
  }

  private trigger(): HTMLButtonElement | null { return this.root.querySelector('.emoji-picker-trigger') }
  private clearBtn(): HTMLButtonElement | null { return this.root.querySelector('.emoji-picker-clear') }
  private panel(): HTMLElement | null { return this.root.querySelector('.emoji-picker-panel') }
  private searchInput(): HTMLInputElement | null { return this.root.querySelector('.emoji-picker-search') }

  private refresh(): void {
    this.sync()
    this.binding.render()
  }

  private open(): void {
    if (!this.state.show()) return
    this.refresh()
    this.searchInput()?.focus()
  }

  private close(restoreFocus: boolean): void {
    this.state.close()
    this.refresh()
    if (restoreFocus) this.trigger()?.focus()
  }

  private clear(): void {
    const { changed, value } = this.state.clear()
    this.sync()
    if (changed) this.binding.onValueChange(value)
    this.binding.render()
  }

  private pick(button: HTMLButtonElement): void {
    const { emojiValue = '', emojiName: name, emojiIndex } = button.dataset
    this.state.setFocusedIndex(Number(emojiIndex))
    if (this.state.isCleared(emojiValue)) {
      this.clear()
      return
    }
    const result = this.state.select(emojiValue, name)
    this.store?.set(JSON.stringify(result.recent))
    this.sync()
    if (result.changed) this.binding.onValueChange(result.value)
    this.binding.onRecentChange?.(result.recent)
    this.binding.render()
    if (!this.state.inline) this.trigger()?.focus()
  }

  private showCategory(category: EmojiCategoryId): void {
    this.state.setCategory(category)
    this.refresh()
  }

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
        this.clear()
        this.trigger()?.focus()
        return
      }
      if (this.trigger()?.contains(event.target)) {
        if (this.state.open) this.close(true)
        else this.open()
        return
      }
      const button = event.target.closest('button')
      if (!button || !this.panel()?.contains(button)) return
      const { emojiCategory, emojiTone, emojiValue } = button.dataset
      if (emojiCategory !== undefined) this.showCategory(emojiCategory as EmojiCategoryId)
      else if (emojiTone !== undefined) {
        const tone = emojiTone as EmojiSkinTone
        if (!this.state.setSkinTone(tone)) return
        this.sync()
        this.binding.onSkinToneChange?.(tone)
        this.binding.render()
      } else if (emojiValue !== undefined) this.pick(button)
    }, { signal })

    // The search field is not part of the form value, so its edits stay inside.
    this.root.addEventListener('change', event => { if (event.target === this.searchInput()) event.stopPropagation() }, { signal })
    this.root.addEventListener('input', event => {
      if (event.target !== this.searchInput()) return
      event.stopPropagation()
      this.state.search((event.target as HTMLInputElement).value)
      this.refresh()
    }, { signal })

    this.root.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return
      const { key, target } = event
      if (target === this.trigger() && !this.state.open && (key === 'ArrowDown' || key === 'ArrowUp')) {
        event.preventDefault()
        this.open()
        return
      }
      if (!this.state.open) return
      if (key === 'Escape' && !this.state.inline) {
        event.preventDefault()
        this.close(true)
        return
      }
      if (target === this.searchInput()) this.searchKey(event)
      else if (target instanceof HTMLButtonElement && target.dataset.emojiCategory !== undefined) this.tabKey(event, target)
      else if (target instanceof HTMLButtonElement && target.dataset.emojiIndex !== undefined) this.gridKeydown(event, target)
    }, { signal })

    // The browser focuses the form input when it rejects it. The trigger, or the search, is the part to use.
    this.root.addEventListener('focusin', event => {
      if (event.target !== this.root.querySelector('.emoji-picker-value')) return
      ;(this.state.inline ? this.searchInput() : this.trigger())?.focus()
    }, { signal })

    const validate = () => {
      this.state.showValidation()
      this.refresh()
    }
    this.root.closest('form')?.addEventListener('submit', validate, { signal })
    connectFieldLifecycle(this.root, signal, {
      leave: () => {
        this.state.close()
        validate()
      },
      invalid: validate,
      reset: () => {
        this.state.reset()
        this.refresh()
      },
      noValidateChange: noValidate => {
        if (this.state.noValidate === noValidate) return
        this.state.noValidate = noValidate
        this.refresh()
      },
    })

    if (!this.state.inline) {
      const stopOutside = observeInteractOutside(() => [this.panel(), this.trigger()], () => {
        if (this.state.open) this.close(false)
      })
      signal.addEventListener('abort', stopOutside, { once: true })
    }

    this.sync()
  }

  disconnect(): void {
    this.events?.abort()
    this.events = undefined
    this.stopStore?.()
    this.store = this.storeKey = this.stopStore = undefined
    if (!this.state.inline) this.state.close()
  }

  private cells(): HTMLButtonElement[] {
    return [...this.root.querySelectorAll<HTMLButtonElement>('.emoji-picker-cell')]
  }

  private searchKey(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      // Without this, Enter in a text field sends the form.
      event.preventDefault()
      const first = this.cells()[0]
      if (first && this.state.query.trim() && !event.repeat) this.pick(first)
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      this.cells().find(cell => cell.tabIndex === 0)?.focus()
    }
  }

  private tabKey(event: KeyboardEvent, tab: HTMLButtonElement): void {
    const categories = this.state.availableCategories
    const current = categories.indexOf(tab.dataset.emojiCategory as EmojiCategoryId)
    const step = inlineArrowStep(event.key, this.root)
    const next = step !== undefined ? (current + step + categories.length) % categories.length
      : event.key === 'Home' ? 0
      : event.key === 'End' ? categories.length - 1
      : undefined
    if (next === undefined) return
    event.preventDefault()
    this.showCategory(categories[next]!)
    this.root.querySelector<HTMLElement>(`[data-emoji-category="${categories[next]}"]`)?.focus()
  }

  private gridKeydown(event: KeyboardEvent, cell: HTMLButtonElement): void {
    const cells = this.cells()
    const current = Number(cell.dataset.emojiIndex)
    const last = cells.length - 1
    const { columns } = this.state
    const row = Math.floor(current / columns)
    const inlineStep = inlineArrowStep(event.key, this.root)
    let next: number
    if (inlineStep !== undefined) next = current + inlineStep
    // A shorter last row has no emoji below. Its own last one is the closest.
    else if (event.key === 'ArrowDown') next = row === Math.floor(last / columns) ? current : Math.min(last, current + columns)
    else if (event.key === 'ArrowUp') next = row === 0 ? current : current - columns
    else if (event.key === 'Home') next = event.ctrlKey ? 0 : row * columns
    else if (event.key === 'End') next = event.ctrlKey ? last : row * columns + columns - 1
    else return
    event.preventDefault()
    next = Math.max(0, Math.min(last, next))
    this.state.setFocusedIndex(next)
    cells.forEach((button, index) => { button.tabIndex = index === next ? 0 : -1 })
    cells[next]!.focus()
  }

  /** Reads the recently used emojis of the browser, and follows other pickers and tabs that change them. */
  private syncStore(): void {
    const key = this.state.recentStorageKey
    if (!this.events || key === this.storeKey) return
    this.stopStore?.()
    this.storeKey = key
    const store = this.store = key ? createStoredPreference(key) : undefined
    const load = () => {
      const raw = store!.getSnapshot()
      if (raw !== null) this.state.assign({ recent: readRecent(raw) })
    }
    this.stopStore = store?.subscribe(() => {
      load()
      this.refresh()
    })
    if (store) load()
  }

  sync(): void {
    this.syncStore()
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

    if (!panel.firstChild) this.shellKey = this.tabsKey = this.gridKey = ''
    const { labels, locked } = view
    const categories = this.state.availableCategories
    const items = this.state.visibleEmojis()
    const shellKey = JSON.stringify([labels.field, labels.search, labels.skinTone, labels.skinTones])
    const tabsKey = JSON.stringify([shellKey, labels.categories, categories])
    const gridKey = JSON.stringify([shellKey, labels.empty, view.columns, items])
    keepFocus(panel, () => {
      if (shellKey !== this.shellKey) this.buildShell(panel)
      if (tabsKey !== this.tabsKey) this.buildTabs(panel, categories)
      if (gridKey !== this.gridKey) this.buildGrid(panel, items)
      this.shellKey = shellKey
      this.tabsKey = tabsKey
      this.gridKey = gridKey
    })

    const search = this.searchInput()!
    if (search.value !== view.query) search.value = view.query
    search.disabled = locked
    const searching = !!view.query.trim()
    const host = panel.querySelector<HTMLElement>('.emoji-picker-grid-host')!
    for (const tab of panel.querySelectorAll<HTMLButtonElement>('.emoji-picker-tab')) {
      const active = tab.dataset.emojiCategory === view.activeCategory
      tab.setAttribute('aria-selected', String(active && !searching))
      tab.tabIndex = active ? 0 : -1
      tab.disabled = locked
      if (active && !searching) host.setAttribute('aria-labelledby', tab.id)
    }
    if (searching) host.removeAttribute('aria-labelledby')
    host.setAttribute('aria-label', labels.search)
    host.querySelector('.emoji-picker-grid')?.setAttribute('aria-label', searching ? labels.search : labels.categories[view.activeCategory])
    for (const tone of panel.querySelectorAll<HTMLButtonElement>('.emoji-picker-tone')) {
      tone.setAttribute('aria-pressed', String(tone.dataset.emojiTone === view.skinTone))
      tone.disabled = locked
    }
    const active = Math.min(this.state.activeIndex, items.length - 1)
    this.cells().forEach((cell, index) => {
      cell.setAttribute('aria-pressed', String(cell.dataset.emojiValue === view.value))
      cell.tabIndex = index === active ? 0 : -1
      cell.disabled = locked
    })
  }

  private button(className: string, label: string, text: string): HTMLButtonElement {
    const button = this.root.ownerDocument.createElement('button')
    button.type = 'button'
    button.className = className
    button.setAttribute('aria-label', label)
    button.title = label
    button.textContent = text
    return button
  }

  private div(className: string, role: string): HTMLDivElement {
    const div = this.root.ownerDocument.createElement('div')
    div.className = className
    div.setAttribute('role', role)
    return div
  }

  private buildShell(panel: HTMLElement): void {
    const { labels } = this.state
    const search = this.root.ownerDocument.createElement('input')
    search.type = 'search'
    search.className = 'emoji-picker-search'
    search.autocomplete = 'off'
    search.spellcheck = false
    search.placeholder = labels.search
    search.setAttribute('aria-label', labels.search)

    const tones = this.div('emoji-picker-tones', 'group')
    tones.setAttribute('aria-label', labels.skinTone)
    for (const tone of emojiSkinTones) {
      const button = this.button('emoji-picker-tone', labels.skinTones[tone], `✋${tone}`)
      button.dataset.emojiTone = tone
      tones.append(button)
    }

    const tabs = this.div('emoji-picker-tabs', 'tablist')
    tabs.setAttribute('aria-label', labels.field)
    const host = this.div('emoji-picker-grid-host', 'tabpanel')
    host.id = `${panel.id}-grid`
    const focused = panel.ownerDocument.activeElement === this.searchInput()
    panel.replaceChildren(search, tones, tabs, host)
    if (focused) search.focus()
  }

  private buildTabs(panel: HTMLElement, categories: readonly EmojiCategoryId[]): void {
    const { labels } = this.state
    panel.querySelector('.emoji-picker-tabs')!.replaceChildren(...categories.map(category => {
      const tab = this.button('emoji-picker-tab', labels.categories[category], categoryIcons[category])
      tab.setAttribute('role', 'tab')
      tab.id = `${panel.id}-tab-${category}`
      tab.setAttribute('aria-controls', `${panel.id}-grid`)
      tab.dataset.emojiCategory = category
      return tab
    }))
  }

  private buildGrid(panel: HTMLElement, items: readonly RenderedEmoji[]): void {
    const host = panel.querySelector<HTMLElement>('.emoji-picker-grid-host')!
    const { labels, columns } = this.state
    if (!items.length) {
      const empty = this.root.ownerDocument.createElement('p')
      empty.className = 'emoji-picker-empty'
      empty.textContent = labels.empty
      host.replaceChildren(empty)
      return
    }
    const grid = this.div('emoji-picker-grid', 'grid')
    grid.style.setProperty('--emoji-picker-columns', String(columns))
    for (let start = 0; start < items.length; start += columns) {
      const row = this.div('emoji-picker-row', 'row')
      items.slice(start, start + columns).forEach((item, offset) => {
        const cell = this.root.ownerDocument.createElement('span')
        cell.setAttribute('role', 'gridcell')
        const button = this.button('emoji-picker-cell', item.name, item.emoji)
        button.dataset.emojiValue = item.emoji
        button.dataset.emojiName = item.name
        button.dataset.emojiIndex = String(start + offset)
        cell.append(button)
        row.append(cell)
      })
      grid.append(row)
    }
    host.replaceChildren(grid)
  }
}
