/** @jsxImportSource @remix-run/component */
import { on, ref, type Handle } from '@remix-run/component'
import { Button } from '@umstack/remix/button'
import { Card, CardBody } from '@umstack/remix/card'
import { EmptyState } from '@umstack/remix/empty-state'
import { Input } from '@umstack/remix/input'
import { SearchInput } from '@umstack/remix/search-input'
import { Select } from '@umstack/remix/select'
import { ScreenFrame, ScreenHeading } from '../remix-screen'
import { focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
import {
  addToCart, cartCount, cartLines, changeCount, changeOrder, countOptions, deliveryHint, filterShop, formatPrice, loadShop, openShopStep,
  orderFocus, placeOrder, removeFromCart, shopCount, shopSums, shopTexts, startShop, undoCart, visibleProducts,
  type Delivery, type Product, type ProductGroup, type ProductSort, type ShopState,
} from './shop'
import './shop.css'

const options = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }))

export function ShopScreen(handle: Handle<ScreenProps<Product[]>>) {
  let root: HTMLElement | undefined
  let shop = startShop()
  const setShop = (next: ShopState) => {
    shop = next
    void handle.update()
  }
  /** Changes a part of the page that held the focus, so the focus gets a new place. */
  const show = (next: ShopState, focus = '[data-focus]') => {
    setShop(next)
    focusAfterUpdate(() => root, focus)
  }

  return () => {
    const { locale = 'en', headingLevel = 1, load = loadShop } = handle.props
    const texts = shopTexts[locale]
    const level = nextLevel(headingLevel)
    const products = visibleProducts(shop)
    const lines = cartLines(shop)
    return (
      <ScreenFrame {...texts} message={shop.message} locale={locale} headingLevel={headingLevel} load={load} onData={(data: Product[]) => setShop(startShop(data))}>
        <div class="screen-stack" mix={ref((node: HTMLElement) => { root = node })}>
          {shop.step === 'catalog' ? (
            <div key="catalog" class="screen-stack">
              <div class="screen-row screen-row-end">
                <div class="screen-grow">
                  <SearchInput setup={{ labelPlacement: 'outside' }} label={texts.search} clearLabel={texts.clearSearch} value={shop.query} onValueChange={(query: string) => setShop(filterShop(shop, { query }))} />
                </div>
                <Select setup={{ labelPlacement: 'outside' }} label={texts.group} options={options(texts.groups)} value={shop.group} onSelectionChange={(group: string) => setShop(filterShop(shop, { group: group as ProductGroup | 'all' }))} />
                <Select setup={{ labelPlacement: 'outside' }} label={texts.sort} options={options(texts.sorts)} value={shop.sort} onSelectionChange={(sort: string) => setShop(filterShop(shop, { sort: sort as ProductSort }))} />
                <Button setup={{ color: 'primary' }} mix={on('click', () => show(openShopStep(shop, 'cart')))}>{texts.openCart(cartCount(shop, locale))}</Button>
              </div>
              <p class="screen-text" tabIndex={-1} data-focus>{shopCount(shop, locale)}</p>
              {products.length === 0 ? (
                <EmptyState
                  setup={{ headingLevel: level }}
                  title={texts.noMatchTitle}
                  description={texts.noMatchText}
                  action={<Button mix={on('click', () => show(filterShop(shop, { query: '', group: 'all' }), 'input'))}>{texts.clear}</Button>}
                />
              ) : null}
              <div class="screen-grid">
                {products.map(product => (
                  <Card key={product.id}>
                    <CardBody>
                      <div class="screen-stack">
                        <div class="shop-picture" aria-hidden="true">{product.picture}</div>
                        <ScreenHeading level={level}>{product.name}</ScreenHeading>
                        <p class="screen-text">{product.about}</p>
                        <p class="shop-price">{formatPrice(locale, product.price)}</p>
                        <div class="screen-row">
                          {product.stock > 0
                            ? <Button key="add" setup={{ color: 'primary', variant: 'flat' }} aria-label={texts.addOf(product.name)} mix={on('click', () => setShop(addToCart(shop, product.id, locale)))}>{texts.add}</Button>
                            : <Button key="sold-out" disabled aria-label={texts.soldOutOf(product.name)}>{texts.soldOut}</Button>}
                        </div>
                      </div>
                    </CardBody>
                  </Card>
                ))}
              </div>
            </div>
          ) : null}
          {shop.step === 'cart' ? (
            <div key="cart" class="screen-stack">
              <div class="screen-row">
                <Button setup={{ size: 'sm', variant: 'light' }} mix={on('click', () => show(openShopStep(shop, 'catalog')))}>{texts.back}</Button>
                {shop.undo ? <div data-undo><Button setup={{ size: 'sm' }} mix={on('click', () => show(undoCart(shop, locale)))}>{texts.undo}</Button></div> : null}
              </div>
              <ScreenHeading level={level} focusTarget>{texts.cart}</ScreenHeading>
              {lines.length === 0 ? <EmptyState setup={{ headingLevel: nextLevel(level) }} title={texts.cartEmpty} description={texts.cartEmptyText} /> : (
                <div class="screen-stack">
                  <ul class="screen-list">
                    {lines.map(line => (
                      <li key={line.product.id}>
                        <div>
                          <p>{line.product.name}</p>
                          <p class="screen-text">{texts.each(formatPrice(locale, line.product.price))}</p>
                        </div>
                        <div class="screen-row">
                          <Select aria-label={texts.countOf(line.product.name)} options={countOptions(line)} value={String(line.count)} onSelectionChange={(count: string) => setShop(changeCount(shop, line.product.id, Number(count)))} />
                          <p class="shop-price">{formatPrice(locale, line.product.price * line.count)}</p>
                          <Button setup={{ size: 'sm', variant: 'light', color: 'danger' }} aria-label={texts.removeOf(line.product.name)} mix={on('click', () => show(removeFromCart(shop, line.product.id, locale), '[data-undo] button'))}>{texts.remove}</Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <ScreenHeading level={level}>{texts.checkout}</ScreenHeading>
                  <form
                    class="screen-stack"
                    noValidate
                    mix={on('submit', event => {
                      event.preventDefault()
                      const next = placeOrder(shop, locale)
                      show(next, orderFocus(next))
                    })}
                  >
                    <div class="screen-grid">
                      <Input setup={{ autoComplete: 'name', labelPlacement: 'outside', clearable: false }} label={texts.name} name="name" value={shop.name} errorMessage={shop.errors.name} onValueChange={(name: string) => setShop(changeOrder(shop, { name }))} />
                      <Input setup={{ type: 'email', autoComplete: 'email', labelPlacement: 'outside', clearable: false }} label={texts.email} name="email" value={shop.email} errorMessage={shop.errors.email} onValueChange={(email: string) => setShop(changeOrder(shop, { email }))} />
                      <Select setup={{ labelPlacement: 'outside' }} label={texts.delivery} options={options(texts.deliveries)} value={shop.delivery} onSelectionChange={(delivery: string) => setShop(changeOrder(shop, { delivery: delivery as Delivery }))} />
                    </div>
                    <ul class="screen-list">
                      {shopSums(shop, locale).map(({ label, value }) => <li key={label}><span>{label}</span> <span class="shop-price">{value}</span></li>)}
                    </ul>
                    <p class="screen-text">{deliveryHint(shop, locale)}</p>
                    <div class="screen-row"><Button setup={{ type: 'submit', color: 'primary' }}>{texts.order}</Button></div>
                  </form>
                </div>
              )}
            </div>
          ) : null}
          {shop.step === 'done' && shop.order ? (
            <div key="done" class="screen-stack">
              <ScreenHeading level={level} focusTarget>{texts.doneTitle}</ScreenHeading>
              <p>{texts.paid(formatPrice(locale, shop.order.total))} {texts.doneText(shop.order.email)}</p>
              <div class="screen-row"><Button setup={{ color: 'primary' }} mix={on('click', () => show(openShopStep(shop, 'catalog')))}>{texts.back}</Button></div>
            </div>
          ) : null}
        </div>
      </ScreenFrame>
    )
  }
}
