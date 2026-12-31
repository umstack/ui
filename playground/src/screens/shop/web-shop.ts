import { focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
import { button, heading, mountScreenFrame, node, onDetail, setAttributes } from '../web-screen'
import {
  addToCart, cartCount, cartLines, changeCount, changeOrder, countOptions, deliveryHint, filterShop, formatPrice, loadShop, openShopStep,
  orderFocus, placeOrder, removeFromCart, shopCount, shopSums, shopTexts, startShop, undoCart, visibleProducts,
  type CartLine, type Delivery, type Product, type ProductGroup, type ProductSort, type ShopState,
} from './shop'
import './shop.css'

const toOptions = (labels: Record<string, string>) => JSON.stringify(Object.entries(labels).map(([value, label]) => ({ value, label })))

/** Draws the screen into `host`. Returns a function that removes it. */
export function mountShopScreen(host: HTMLElement, { locale = 'en', headingLevel = 1, load = loadShop }: ScreenProps<Product[]> = {}): () => void {
  const texts = shopTexts[locale]
  const level = nextLevel(headingLevel)
  const focusHeading = (text: string) => heading(level, text, { class: 'screen-heading', tabindex: '-1', 'data-focus': true })
  const frame = mountScreenFrame(host, {
    ...texts,
    locale,
    headingLevel,
    load,
    content: data => {
      let shop = startShop(data)
      const root = node('div', { class: 'screen-stack' })
      const set = (next: ShopState) => {
        shop = next
        frame.setMessage(shop.message)
      }
      /** Draws another step, and gives the focus a new place. */
      const show = (next: ShopState, focus = '[data-focus]') => {
        set(next)
        root.replaceChildren(...{ catalog, cart, done }[shop.step]())
        focusAfterUpdate(() => root, focus)
      }

      const catalog = (): Node[] => {
        const search = node<HTMLElement & { value: string }>('um-search-input', { label: texts.search, 'clear-label': texts.clearSearch, value: shop.query })
        const group = node('um-select', { label: texts.group, options: toOptions(texts.groups), value: shop.group })
        const sort = node('um-select', { label: texts.sort, options: toOptions(texts.sorts), value: shop.sort })
        const cartLabel = node('span')
        const found = node('p', { class: 'screen-text', tabindex: '-1', 'data-focus': true })
        const results = node('div', { class: 'screen-stack' })

        const add = (id: string) => {
          set(addToCart(shop, id, locale))
          cartLabel.textContent = texts.openCart(cartCount(shop, locale))
        }
        const card = (product: Product) => node('um-card', {}, node('um-card-body', {}, node('div', { class: 'screen-stack' },
          node('div', { class: 'shop-picture', 'aria-hidden': 'true' }, product.picture),
          heading(level, product.name),
          node('p', { class: 'screen-text' }, product.about),
          node('p', { class: 'shop-price' }, formatPrice(locale, product.price)),
          node('div', { class: 'screen-row' }, product.stock > 0
            ? button(texts.add, { color: 'primary', variant: 'flat', 'aria-label': texts.addOf(product.name) }, () => add(product.id))
            : button(texts.soldOut, { disabled: true, 'aria-label': texts.soldOutOf(product.name) })))))
        const filter = (change: Parameters<typeof filterShop>[1]) => {
          set(filterShop(shop, change))
          const products = visibleProducts(shop)
          found.textContent = shopCount(shop, locale)
          results.replaceChildren(products.length > 0
            ? node('div', { class: 'screen-grid' }, ...products.map(card))
            : node('um-empty-state', { title: texts.noMatchTitle, description: texts.noMatchText, 'heading-level': String(level) },
                button(texts.clear, {}, () => show(filterShop(shop, { query: '', group: 'all' }), 'input'))))
        }
        onDetail<{ value: string }>(search, 'um-value-change', ({ value }) => filter({ query: value }))
        onDetail<{ value: string }>(group, 'um-selection-change', ({ value }) => filter({ group: value as ProductGroup | 'all' }))
        onDetail<{ value: string }>(sort, 'um-selection-change', ({ value }) => filter({ sort: value as ProductSort }))
        cartLabel.textContent = texts.openCart(cartCount(shop, locale))
        filter({})
        return [
          node('div', { class: 'screen-row screen-row-end' }, node('div', { class: 'screen-grow' }, search), group, sort,
            button(cartLabel, { color: 'primary' }, () => show(openShopStep(shop, 'cart')))),
          found, results,
        ]
      }

      const cart = (): Node[] => {
        const top = node('div', { class: 'screen-row' },
          button(texts.back, { size: 'sm', variant: 'light' }, () => show(openShopStep(shop, 'catalog'))),
          ...(shop.undo ? [node('div', { 'data-undo': true }, button(texts.undo, { size: 'sm' }, () => show(undoCart(shop, locale))))] : []))
        const lines = cartLines(shop)
        if (lines.length === 0) {
          return [top, focusHeading(texts.cart), node('um-empty-state', { title: texts.cartEmpty, description: texts.cartEmptyText, 'heading-level': String(nextLevel(level)) })]
        }
        const sums = node('ul', { class: 'screen-list' })
        const hint = node('p', { class: 'screen-text' })
        const showSums = () => {
          sums.replaceChildren(...shopSums(shop, locale).map(({ label, value }) => node('li', {}, node('span', {}, label), ' ', node('span', { class: 'shop-price' }, value))))
          hint.textContent = deliveryHint(shop, locale)
        }
        const row = (line: CartLine) => {
          const { product } = line
          const price = node('p', { class: 'shop-price' }, formatPrice(locale, product.price * line.count))
          const count = node('um-select', { 'aria-label': texts.countOf(product.name), options: JSON.stringify(countOptions(line)), value: String(line.count) })
          onDetail<{ value: string }>(count, 'um-selection-change', ({ value }) => {
            set(changeCount(shop, product.id, Number(value)))
            price.textContent = formatPrice(locale, product.price * Number(value))
            showSums()
          })
          return node('li', {},
            node('div', {}, node('p', {}, product.name), node('p', { class: 'screen-text' }, texts.each(formatPrice(locale, product.price)))),
            node('div', { class: 'screen-row' }, count, price,
              button(texts.remove, { size: 'sm', variant: 'light', color: 'danger', 'aria-label': texts.removeOf(product.name) },
                () => show(removeFromCart(shop, product.id, locale), '[data-undo] button'))))
        }

        const name = node('um-input', { label: texts.name, name: 'name', autocomplete: 'name', clearable: 'false', value: shop.name })
        const email = node('um-input', { label: texts.email, name: 'email', type: 'email', autocomplete: 'email', clearable: 'false', value: shop.email })
        const delivery = node('um-select', { label: texts.delivery, options: toOptions(texts.deliveries), value: shop.delivery })
        const showErrors = () => {
          setAttributes(name, { 'error-message': shop.errors.name })
          setAttributes(email, { 'error-message': shop.errors.email })
        }
        const change = (part: Parameters<typeof changeOrder>[1]) => {
          set(changeOrder(shop, part))
          showErrors()
          showSums()
        }
        onDetail<{ value: string }>(name, 'um-value-change', ({ value }) => change({ name: value }))
        onDetail<{ value: string }>(email, 'um-value-change', ({ value }) => change({ email: value }))
        onDetail<{ value: string }>(delivery, 'um-selection-change', ({ value }) => change({ delivery: value as Delivery }))

        const form = node('form', { class: 'screen-stack', novalidate: true },
          node('div', { class: 'screen-grid' }, name, email, delivery), sums, hint,
          node('div', { class: 'screen-row' }, button(texts.order, { type: 'submit', color: 'primary' })))
        form.addEventListener('submit', event => {
          event.preventDefault()
          const next = placeOrder(shop, locale)
          if (next.step === 'done') return show(next, orderFocus(next))
          set(next)
          showErrors()
          focusAfterUpdate(() => form, orderFocus(next))
        })
        showErrors()
        showSums()
        return [top, focusHeading(texts.cart), node('ul', { class: 'screen-list' }, ...lines.map(row)), heading(level, texts.checkout), form]
      }

      const done = (): Node[] => shop.order ? [
        focusHeading(texts.doneTitle),
        node('p', {}, `${texts.paid(formatPrice(locale, shop.order.total))} ${texts.doneText(shop.order.email)}`),
        node('div', { class: 'screen-row' }, button(texts.back, { color: 'primary' }, () => show(openShopStep(shop, 'catalog')))),
      ] : []

      root.append(...catalog())
      return [root]
    },
  })
  return frame.remove
}
