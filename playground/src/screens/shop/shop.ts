import { countText, formatNumber, type LoadScreen, type ScreenLocale } from '../screen'

export type ProductGroup = 'paper' | 'desk' | 'bags'
export type ProductSort = 'popular' | 'cheap' | 'expensive'
export type Delivery = 'pickup' | 'branch' | 'courier'

export interface Product {
  id: string
  name: string
  about: string
  picture: string
  group: ProductGroup
  /** In kopiykas, so sums never lose a part of a hryvnia. */
  price: number
  stock: number
}

export interface CartLine { product: Product; count: number }

export interface ShopState {
  products: Product[]
  step: 'catalog' | 'cart' | 'done'
  query: string
  group: ProductGroup | 'all'
  sort: ProductSort
  /** In the order in which the products were added. */
  cart: { id: string; count: number }[]
  /** The last removed line and its place, so Undo keeps every change made after the removal. */
  undo?: { id: string; count: number; index: number }
  name: string
  email: string
  delivery: Delivery
  errors: { name?: string; email?: string }
  message: string
  order?: { email: string; total: number }
}

export const shopTexts = {
  en: {
    title: 'Study shop',
    subtitle: 'Notebooks, desk things and bags for students.',
    emptyTitle: 'The shop is empty',
    emptyText: 'Products appear here when the shop opens.',
    search: 'Search for a product',
    clearSearch: 'Clear the search',
    group: 'Group',
    groups: { all: 'Everything', paper: 'Paper', desk: 'For the desk', bags: 'Bags' },
    sort: 'Order',
    sorts: { popular: 'Popular first', cheap: 'Cheap first', expensive: 'Expensive first' },
    noMatchTitle: 'Nothing matches',
    noMatchText: 'Try another word or choose another group.',
    clear: 'Show everything',
    openCart: (count: string) => `Cart: ${count}`,
    add: 'Add to cart',
    addOf: (name: string) => `Add to cart: ${name}`,
    soldOut: 'Sold out',
    soldOutOf: (name: string) => `Sold out: ${name}`,
    added: (name: string, count: string) => `${name} is in the cart. ${count} there now.`,
    noMore: (name: string) => `There are no more of these: ${name}.`,
    cart: 'Your cart',
    cartEmpty: 'The cart is empty',
    cartEmptyText: 'Choose something in the shop, and it appears here.',
    back: 'Back to the shop',
    countOf: (name: string) => `How many: ${name}`,
    each: (price: string) => `${price} each`,
    remove: 'Remove',
    removeOf: (name: string) => `Remove ${name}`,
    removed: (name: string) => `${name} was removed from the cart.`,
    undo: 'Undo',
    returned: 'The product is in the cart again.',
    checkout: 'Delivery and contacts',
    name: 'Full name',
    email: 'Email',
    delivery: 'Delivery',
    deliveries: { pickup: 'Pick up on campus', branch: 'Post office', courier: 'Courier' },
    goods: 'Products',
    free: 'free',
    untilFree: (sum: string) => `Add products for ${sum} more, and delivery is free.`,
    total: 'To pay',
    order: 'Place the order',
    errors: { name: 'Enter your name.', email: 'Enter an email such as name@example.com.' },
    doneTitle: 'Thank you for your order',
    doneText: (email: string) => `A real shop would now send the details to ${email}.`,
    paid: (sum: string) => `To pay: ${sum}.`,
  },
  uk: {
    title: 'Крамниця для навчання',
    subtitle: 'Зошити, речі для столу й сумки для студентів.',
    emptyTitle: 'У крамниці порожньо',
    emptyText: 'Товари з’являться тут, коли крамниця відкриється.',
    search: 'Пошук товару',
    clearSearch: 'Очистити пошук',
    group: 'Група',
    groups: { all: 'Усі товари', paper: 'Папір', desk: 'Для столу', bags: 'Сумки' },
    sort: 'Порядок',
    sorts: { popular: 'Спершу популярні', cheap: 'Спершу дешевші', expensive: 'Спершу дорожчі' },
    noMatchTitle: 'Нічого не знайдено',
    noMatchText: 'Спробуйте інше слово або виберіть іншу групу.',
    clear: 'Показати все',
    openCart: (count: string) => `Кошик: ${count}`,
    add: 'До кошика',
    addOf: (name: string) => `До кошика: ${name}`,
    soldOut: 'Немає в наявності',
    soldOutOf: (name: string) => `Немає в наявності: ${name}`,
    added: (name: string, count: string) => `Додано до кошика: ${name}. Тепер там ${count}.`,
    noMore: (name: string) => `Більше немає в наявності: ${name}.`,
    cart: 'Ваш кошик',
    cartEmpty: 'Кошик порожній',
    cartEmptyText: 'Виберіть щось у крамниці, і воно з’явиться тут.',
    back: 'Назад до крамниці',
    countOf: (name: string) => `Кількість: ${name}`,
    each: (price: string) => `${price} за одиницю`,
    remove: 'Прибрати',
    removeOf: (name: string) => `Прибрати: ${name}`,
    removed: (name: string) => `Прибрано з кошика: ${name}.`,
    undo: 'Скасувати',
    returned: 'Товар знову в кошику.',
    checkout: 'Доставка й контакти',
    name: 'Ім’я та прізвище',
    email: 'Електронна пошта',
    delivery: 'Доставка',
    deliveries: { pickup: 'Забрати в університеті', branch: 'Відділення пошти', courier: 'Кур’єр' },
    goods: 'Товари',
    free: 'безкоштовно',
    untilFree: (sum: string) => `Додайте товарів ще на ${sum}, і доставка буде безкоштовною.`,
    total: 'До сплати',
    order: 'Оформити замовлення',
    errors: { name: 'Введіть своє ім’я.', email: 'Введіть адресу на зразок name@example.com.' },
    doneTitle: 'Дякуємо за замовлення',
    doneText: (email: string) => `Справжня крамниця зараз надіслала б подробиці на ${email}.`,
    paid: (sum: string) => `До сплати: ${sum}.`,
  },
} satisfies Record<ScreenLocale, object>

const deliveryPrices: Record<Delivery, number> = { pickup: 0, branch: 7000, courier: 12000 }
const freeFrom = 100000

export const loadShop: LoadScreen<Product[]> = async locale => {
  const uk = locale === 'uk'
  return {
    status: 'ready',
    data: [
      { id: 'notebook', name: uk ? 'Зошит у клітинку' : 'Squared notebook', about: uk ? '96 аркушів, тверда обкладинка.' : '96 sheets, hard cover.', picture: '📓', group: 'paper', price: 14500, stock: 40 },
      { id: 'backpack', name: uk ? 'Рюкзак для ноутбука' : 'Laptop backpack', about: uk ? 'Для ноутбука до 15 дюймів.' : 'Fits a laptop up to 15 inches.', picture: '🎒', group: 'bags', price: 189900, stock: 3 },
      { id: 'pens', name: uk ? 'Набір ручок' : 'Set of pens', about: uk ? 'Шість кольорів.' : 'Six colours.', picture: '🖊️', group: 'desk', price: 9950, stock: 25 },
      { id: 'planner', name: uk ? 'Планер на семестр' : 'Semester planner', about: uk ? 'Тиждень на розвороті.' : 'One week on two pages.', picture: '🗓️', group: 'paper', price: 23000, stock: 0 },
      { id: 'lamp', name: uk ? 'Настільна лампа' : 'Desk lamp', about: uk ? 'Три рівні яскравості.' : 'Three levels of brightness.', picture: '💡', group: 'desk', price: 64900, stock: 7 },
      { id: 'tote', name: uk ? 'Полотняна торба' : 'Canvas tote bag', about: uk ? 'Вміщує папку А4.' : 'Fits an A4 folder.', picture: '👜', group: 'bags', price: 32000, stock: 12 },
    ],
  }
}

export function startShop(products: Product[] = []): ShopState {
  return {
    products, step: 'catalog', query: '', group: 'all', sort: 'popular', cart: [],
    name: '', email: '', delivery: 'branch', errors: {}, message: '',
  }
}

export function filterShop(state: ShopState, change: Partial<Pick<ShopState, 'query' | 'group' | 'sort'>>): ShopState {
  return { ...state, ...change, message: '' }
}

export function visibleProducts({ products, query, group, sort }: ShopState): Product[] {
  const words = query.toLocaleLowerCase().split(/\s+/).filter(Boolean)
  const matches = products.filter(product => {
    const text = `${product.name} ${product.about}`.toLocaleLowerCase()
    return (group === 'all' || product.group === group) && words.every(word => text.includes(word))
  })
  if (sort === 'popular') return matches
  return matches.sort((a, b) => sort === 'cheap' ? a.price - b.price : b.price - a.price)
}

export function formatPrice(locale: ScreenLocale, kopiykas: number): string {
  return formatNumber(locale, kopiykas / 100, { style: 'currency', currency: 'UAH' })
}

function productCount(locale: ScreenLocale, count: number): string {
  return countText(locale, count, locale === 'uk'
    ? { one: 'товар', few: 'товари', many: 'товарів', other: 'товару' }
    : { one: 'product', other: 'products' })
}

export function shopCount(state: ShopState, locale: ScreenLocale): string {
  return productCount(locale, visibleProducts(state).length)
}

export function cartCount(state: ShopState, locale: ScreenLocale): string {
  return productCount(locale, state.cart.reduce((sum, { count }) => sum + count, 0))
}

export function cartLines({ cart, products }: ShopState): CartLine[] {
  return cart.flatMap(({ id, count }) => {
    const product = products.find(item => item.id === id)
    return product ? [{ product, count }] : []
  })
}

/** Counts that a person can choose: never more than the shop has. */
export function countOptions({ product, count }: CartLine): { value: string; label: string }[] {
  const most = Math.min(product.stock, Math.max(10, count))
  return Array.from({ length: most }, (_, index) => ({ value: String(index + 1), label: String(index + 1) }))
}

export function shopTotals(state: ShopState) {
  const goods = cartLines(state).reduce((sum, { product, count }) => sum + product.price * count, 0)
  const delivery = goods >= freeFrom ? 0 : deliveryPrices[state.delivery]
  return { goods, delivery, total: goods + delivery, untilFree: delivery > 0 ? freeFrom - goods : 0 }
}

/** Names and values of the sums under the cart. */
export function shopSums(state: ShopState, locale: ScreenLocale): { label: string; value: string }[] {
  const texts = shopTexts[locale]
  const { goods, delivery, total } = shopTotals(state)
  return [
    { label: texts.goods, value: formatPrice(locale, goods) },
    { label: texts.delivery, value: delivery > 0 ? formatPrice(locale, delivery) : texts.free },
    { label: texts.total, value: formatPrice(locale, total) },
  ]
}

export function deliveryHint(state: ShopState, locale: ScreenLocale): string {
  const { untilFree } = shopTotals(state)
  return untilFree > 0 ? shopTexts[locale].untilFree(formatPrice(locale, untilFree)) : ''
}

export function addToCart(state: ShopState, id: string, locale: ScreenLocale): ShopState {
  const texts = shopTexts[locale]
  const product = state.products.find(item => item.id === id)
  if (!product) return state
  const count = state.cart.find(line => line.id === id)?.count ?? 0
  if (count >= product.stock) return { ...state, message: texts.noMore(product.name) }
  const next = { ...changeCount(state, id, count + 1), undo: undefined }
  return { ...next, message: texts.added(product.name, cartCount(next, locale)) }
}

/** Sets how many of a product are in the cart. A count outside the stock is moved to the nearest one. */
export function changeCount(state: ShopState, id: string, wanted: number): ShopState {
  const stock = state.products.find(item => item.id === id)?.stock ?? 0
  if (stock < 1) return state
  const count = Math.min(stock, Math.max(1, Math.trunc(wanted) || 1))
  const cart = state.cart.some(line => line.id === id)
    ? state.cart.map(line => line.id === id ? { id, count } : line)
    : [...state.cart, { id, count }]
  return { ...state, cart, message: '' }
}

export function removeFromCart(state: ShopState, id: string, locale: ScreenLocale): ShopState {
  const product = state.products.find(item => item.id === id)
  const index = state.cart.findIndex(line => line.id === id)
  if (!product || index < 0) return state
  return { ...state, cart: state.cart.filter(line => line.id !== id), undo: { ...state.cart[index]!, index }, message: shopTexts[locale].removed(product.name) }
}

export function undoCart(state: ShopState, locale: ScreenLocale): ShopState {
  if (!state.undo) return state
  const { index, ...line } = state.undo
  return { ...state, cart: [...state.cart.slice(0, index), line, ...state.cart.slice(index)], undo: undefined, message: shopTexts[locale].returned }
}

export function openShopStep(state: ShopState, step: 'catalog' | 'cart'): ShopState {
  return { ...state, step, undo: undefined, message: '' }
}

/** An error disappears as soon as the person corrects its field. */
export function changeOrder(state: ShopState, change: Partial<Pick<ShopState, 'name' | 'email' | 'delivery'>>): ShopState {
  const errors = { ...state.errors }
  if (change.name !== undefined && change.name !== state.name) delete errors.name
  if (change.email !== undefined && change.email !== state.email) delete errors.email
  return { ...state, ...change, errors }
}

export function placeOrder(state: ShopState, locale: ScreenLocale): ShopState {
  if (state.cart.length === 0) return state
  const texts = shopTexts[locale]
  const email = state.email.trim()
  const errors: ShopState['errors'] = {}
  if (!state.name.trim()) errors.name = texts.errors.name
  if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = texts.errors.email
  if (errors.name || errors.email) return { ...state, errors, message: '' }
  return {
    ...state,
    // What was bought is no longer in the shop.
    products: state.products.map(product => ({ ...product, stock: product.stock - (state.cart.find(({ id }) => id === product.id)?.count ?? 0) })),
    order: { email, total: shopTotals(state).total },
    step: 'done', cart: [], undo: undefined, errors, message: '',
  }
}

/** Where the focus goes after an order is sent: to the first wrong field, or to the title of the result. */
export function orderFocus(state: ShopState): string {
  return state.step === 'done' ? '[data-focus]' : 'input[aria-invalid="true"]'
}
