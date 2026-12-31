/** @jsxImportSource @solidjs/web */
import { createMemo, createSignal, For, Show } from 'solid-js'
import { Button } from '@umstack/solid/button'
import { Card, CardBody } from '@umstack/solid/card'
import { EmptyState } from '@umstack/solid/empty-state'
import { Input } from '@umstack/solid/input'
import { SearchInput } from '@umstack/solid/search-input'
import { Select } from '@umstack/solid/select'
import { ScreenFrame, ScreenHeading } from '../solid-screen'
import { focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
import {
  addToCart, cartCount, cartLines, changeCount, changeOrder, countOptions, deliveryHint, filterShop, formatPrice, loadShop, openShopStep,
  orderFocus, placeOrder, removeFromCart, shopCount, shopSums, shopTexts, startShop, undoCart, visibleProducts,
  type Delivery, type Product, type ProductGroup, type ProductSort, type ShopState,
} from './shop'
import './shop.css'

const options = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }))

export function ShopScreen(props: ScreenProps<Product[]>) {
  const locale = () => props.locale ?? 'en'
  const level = () => nextLevel(props.headingLevel ?? 1)
  const texts = () => shopTexts[locale()]
  let root: HTMLDivElement | undefined
  const [shop, setShop] = createSignal(startShop())
  const products = createMemo(() => visibleProducts(shop()))
  const lines = createMemo(() => cartLines(shop()))
  /** Changes a part of the page that held the focus, so the focus gets a new place. */
  const show = (next: ShopState, focus = '[data-focus]') => {
    setShop(next)
    focusAfterUpdate(() => root, focus)
  }

  return (
    <ScreenFrame {...texts()} message={shop().message} locale={locale()} headingLevel={props.headingLevel ?? 1} load={props.load ?? loadShop} onData={data => setShop(startShop(data))}>
      <div ref={root} class="screen-stack">
        <Show when={shop().step === 'catalog'}>
          <div class="screen-row screen-row-end">
            <div class="screen-grow">
              <SearchInput label={texts().search} clearLabel={texts().clearSearch} value={shop().query} onValueChange={query => setShop(filterShop(shop(), { query }))} />
            </div>
            <Select label={texts().group} options={options(texts().groups)} value={shop().group} onSelectionChange={group => setShop(filterShop(shop(), { group: group as ProductGroup | 'all' }))} />
            <Select label={texts().sort} options={options(texts().sorts)} value={shop().sort} onSelectionChange={sort => setShop(filterShop(shop(), { sort: sort as ProductSort }))} />
            <Button color="primary" onClick={() => show(openShopStep(shop(), 'cart'))}>{texts().openCart(cartCount(shop(), locale()))}</Button>
          </div>
          <p class="screen-text" tabindex={-1} data-focus>{shopCount(shop(), locale())}</p>
          <Show when={products().length === 0}>
            <EmptyState
              title={texts().noMatchTitle}
              description={texts().noMatchText}
              headingLevel={level()}
              action={<Button onClick={() => show(filterShop(shop(), { query: '', group: 'all' }), 'input')}>{texts().clear}</Button>}
            />
          </Show>
          <div class="screen-grid">
            <For each={products()} keyed={product => product.id}>
              {product => (
                <Card>
                  <CardBody>
                    <div class="screen-stack">
                      <div class="shop-picture" aria-hidden="true">{product().picture}</div>
                      <ScreenHeading level={level()}>{product().name}</ScreenHeading>
                      <p class="screen-text">{product().about}</p>
                      <p class="shop-price">{formatPrice(locale(), product().price)}</p>
                      <div class="screen-row">
                        <Show when={product().stock > 0} fallback={<Button disabled aria-label={texts().soldOutOf(product().name)}>{texts().soldOut}</Button>}>
                          <Button color="primary" variant="flat" aria-label={texts().addOf(product().name)} onClick={() => setShop(addToCart(shop(), product().id, locale()))}>{texts().add}</Button>
                        </Show>
                      </div>
                    </div>
                  </CardBody>
                </Card>
              )}
            </For>
          </div>
        </Show>
        <Show when={shop().step === 'cart'}>
          <div class="screen-row">
            <Button size="sm" variant="light" onClick={() => show(openShopStep(shop(), 'catalog'))}>{texts().back}</Button>
            <Show when={shop().undo}><div data-undo><Button size="sm" onClick={() => show(undoCart(shop(), locale()))}>{texts().undo}</Button></div></Show>
          </div>
          <ScreenHeading level={level()} focusTarget>{texts().cart}</ScreenHeading>
          <Show when={lines().length > 0} fallback={<EmptyState title={texts().cartEmpty} description={texts().cartEmptyText} headingLevel={nextLevel(level())} />}>
            <ul class="screen-list">
              <For each={lines()} keyed={line => line.product.id}>
                {line => (
                  <li>
                    <div>
                      <p>{line().product.name}</p>
                      <p class="screen-text">{texts().each(formatPrice(locale(), line().product.price))}</p>
                    </div>
                    <div class="screen-row">
                      <Select aria-label={texts().countOf(line().product.name)} options={countOptions(line())} value={String(line().count)} onSelectionChange={count => setShop(changeCount(shop(), line().product.id, Number(count)))} />
                      <p class="shop-price">{formatPrice(locale(), line().product.price * line().count)}</p>
                      <Button size="sm" variant="light" color="danger" aria-label={texts().removeOf(line().product.name)} onClick={() => show(removeFromCart(shop(), line().product.id, locale()), '[data-undo] button')}>{texts().remove}</Button>
                    </div>
                  </li>
                )}
              </For>
            </ul>
            <ScreenHeading level={level()}>{texts().checkout}</ScreenHeading>
            <form
              class="screen-stack"
              novalidate
              onSubmit={event => {
                event.preventDefault()
                const next = placeOrder(shop(), locale())
                show(next, orderFocus(next))
              }}
            >
              <div class="screen-grid">
                <Input label={texts().name} name="name" autocomplete="name" clearable={false} value={shop().name} errorMessage={shop().errors.name} onValueChange={name => setShop(changeOrder(shop(), { name }))} />
                <Input label={texts().email} name="email" type="email" autocomplete="email" clearable={false} value={shop().email} errorMessage={shop().errors.email} onValueChange={email => setShop(changeOrder(shop(), { email }))} />
                <Select label={texts().delivery} options={options(texts().deliveries)} value={shop().delivery} onSelectionChange={delivery => setShop(changeOrder(shop(), { delivery: delivery as Delivery }))} />
              </div>
              <ul class="screen-list">
                <For each={shopSums(shop(), locale())}>{({ label, value }) => <li><span>{label}</span> <span class="shop-price">{value}</span></li>}</For>
              </ul>
              <p class="screen-text">{deliveryHint(shop(), locale())}</p>
              <div class="screen-row"><Button type="submit" color="primary">{texts().order}</Button></div>
            </form>
          </Show>
        </Show>
        <Show when={shop().step === 'done' && shop().order}>
          {order => (
            <>
              <ScreenHeading level={level()} focusTarget>{texts().doneTitle}</ScreenHeading>
              <p>{texts().paid(formatPrice(locale(), order().total))} {texts().doneText(order().email)}</p>
              <div class="screen-row"><Button color="primary" onClick={() => show(openShopStep(shop(), 'catalog'))}>{texts().back}</Button></div>
            </>
          )}
        </Show>
      </div>
    </ScreenFrame>
  )
}
