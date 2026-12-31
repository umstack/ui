/** @jsxImportSource react */
import { useRef, useState } from 'react'
import { Button } from '@umstack/react/button'
import { Card, CardBody } from '@umstack/react/card'
import { EmptyState } from '@umstack/react/empty-state'
import { Input } from '@umstack/react/input'
import { SearchInput } from '@umstack/react/search-input'
import { Select } from '@umstack/react/select'
import { ScreenFrame, ScreenHeading } from '../react-screen'
import { focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
import {
  addToCart, cartCount, cartLines, changeCount, changeOrder, countOptions, deliveryHint, filterShop, formatPrice, loadShop, openShopStep,
  orderFocus, placeOrder, removeFromCart, shopCount, shopSums, shopTexts, startShop, undoCart, visibleProducts,
  type Delivery, type Product, type ProductGroup, type ProductSort, type ShopState,
} from './shop'
import './shop.css'

const options = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }))

export function ShopScreen({ locale = 'en', headingLevel = 1, load = loadShop }: ScreenProps<Product[]>) {
  const texts = shopTexts[locale]
  const root = useRef<HTMLDivElement>(null)
  const [shop, setShop] = useState(() => startShop())
  const level = nextLevel(headingLevel)
  const products = visibleProducts(shop)
  const lines = cartLines(shop)
  /** Changes a part of the page that held the focus, so the focus gets a new place. */
  const show = (next: ShopState, focus = '[data-focus]') => {
    setShop(next)
    focusAfterUpdate(() => root.current, focus)
  }

  return (
    <ScreenFrame {...texts} message={shop.message} locale={locale} headingLevel={headingLevel} load={load} onData={data => setShop(startShop(data))}>
      <div ref={root} className="screen-stack">
        {shop.step === 'catalog' && (
          <>
            <div className="screen-row screen-row-end">
              <div className="screen-grow">
                <SearchInput label={texts.search} clearLabel={texts.clearSearch} value={shop.query} onValueChange={query => setShop(filterShop(shop, { query }))} />
              </div>
              <Select label={texts.group} options={options(texts.groups)} value={shop.group} onSelectionChange={group => setShop(filterShop(shop, { group: group as ProductGroup | 'all' }))} />
              <Select label={texts.sort} options={options(texts.sorts)} value={shop.sort} onSelectionChange={sort => setShop(filterShop(shop, { sort: sort as ProductSort }))} />
              <Button color="primary" onClick={() => show(openShopStep(shop, 'cart'))}>{texts.openCart(cartCount(shop, locale))}</Button>
            </div>
            <p className="screen-text" tabIndex={-1} data-focus>{shopCount(shop, locale)}</p>
            {products.length === 0 && (
              <EmptyState
                title={texts.noMatchTitle}
                description={texts.noMatchText}
                headingLevel={level}
                action={<Button onClick={() => show(filterShop(shop, { query: '', group: 'all' }), 'input')}>{texts.clear}</Button>}
              />
            )}
            <div className="screen-grid">
              {products.map(product => (
                <Card key={product.id}>
                  <CardBody>
                    <div className="screen-stack">
                      <div className="shop-picture" aria-hidden="true">{product.picture}</div>
                      <ScreenHeading level={level}>{product.name}</ScreenHeading>
                      <p className="screen-text">{product.about}</p>
                      <p className="shop-price">{formatPrice(locale, product.price)}</p>
                      <div className="screen-row">
                        {product.stock > 0
                          ? <Button color="primary" variant="flat" aria-label={texts.addOf(product.name)} onClick={() => setShop(addToCart(shop, product.id, locale))}>{texts.add}</Button>
                          : <Button disabled aria-label={texts.soldOutOf(product.name)}>{texts.soldOut}</Button>}
                      </div>
                    </div>
                  </CardBody>
                </Card>
              ))}
            </div>
          </>
        )}
        {shop.step === 'cart' && (
          <>
            <div className="screen-row">
              <Button size="sm" variant="light" onClick={() => show(openShopStep(shop, 'catalog'))}>{texts.back}</Button>
              {shop.undo && <div data-undo><Button size="sm" onClick={() => show(undoCart(shop, locale))}>{texts.undo}</Button></div>}
            </div>
            <ScreenHeading level={level} focusTarget>{texts.cart}</ScreenHeading>
            {lines.length === 0 ? <EmptyState title={texts.cartEmpty} description={texts.cartEmptyText} headingLevel={nextLevel(level)} /> : (
              <>
                <ul className="screen-list">
                  {lines.map(line => (
                    <li key={line.product.id}>
                      <div>
                        <p>{line.product.name}</p>
                        <p className="screen-text">{texts.each(formatPrice(locale, line.product.price))}</p>
                      </div>
                      <div className="screen-row">
                        <Select aria-label={texts.countOf(line.product.name)} options={countOptions(line)} value={String(line.count)} onSelectionChange={count => setShop(changeCount(shop, line.product.id, Number(count)))} />
                        <p className="shop-price">{formatPrice(locale, line.product.price * line.count)}</p>
                        <Button size="sm" variant="light" color="danger" aria-label={texts.removeOf(line.product.name)} onClick={() => show(removeFromCart(shop, line.product.id, locale), '[data-undo] button')}>{texts.remove}</Button>
                      </div>
                    </li>
                  ))}
                </ul>
                <ScreenHeading level={level}>{texts.checkout}</ScreenHeading>
                <form
                  className="screen-stack"
                  noValidate
                  onSubmit={event => {
                    event.preventDefault()
                    const next = placeOrder(shop, locale)
                    show(next, orderFocus(next))
                  }}
                >
                  <div className="screen-grid">
                    <Input label={texts.name} name="name" autocomplete="name" noClear value={shop.name} errorMessage={shop.errors.name} onValueChange={name => setShop(changeOrder(shop, { name }))} />
                    <Input label={texts.email} name="email" type="email" autocomplete="email" noClear value={shop.email} errorMessage={shop.errors.email} onValueChange={email => setShop(changeOrder(shop, { email }))} />
                    <Select label={texts.delivery} options={options(texts.deliveries)} value={shop.delivery} onSelectionChange={delivery => setShop(changeOrder(shop, { delivery: delivery as Delivery }))} />
                  </div>
                  <ul className="screen-list">
                    {shopSums(shop, locale).map(({ label, value }) => <li key={label}><span>{label}</span> <span className="shop-price">{value}</span></li>)}
                  </ul>
                  <p className="screen-text">{deliveryHint(shop, locale)}</p>
                  <div className="screen-row"><Button type="submit" color="primary">{texts.order}</Button></div>
                </form>
              </>
            )}
          </>
        )}
        {shop.step === 'done' && shop.order && (
          <>
            <ScreenHeading level={level} focusTarget>{texts.doneTitle}</ScreenHeading>
            <p>{texts.paid(formatPrice(locale, shop.order.total))} {texts.doneText(shop.order.email)}</p>
            <div className="screen-row"><Button color="primary" onClick={() => show(openShopStep(shop, 'catalog'))}>{texts.back}</Button></div>
          </>
        )}
      </div>
    </ScreenFrame>
  )
}
