<script lang="ts">
  import { Button } from '@umstack/svelte/button'
  import { Card, CardBody } from '@umstack/svelte/card'
  import { EmptyState } from '@umstack/svelte/empty-state'
  import { Input } from '@umstack/svelte/input'
  import { SearchInput } from '@umstack/svelte/search-input'
  import { Select } from '@umstack/svelte/select'
  import ScreenFrame from '../ScreenFrame.svelte'
  import { focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
  import {
    addToCart, cartCount, cartLines, changeCount, changeOrder, countOptions, deliveryHint, filterShop, formatPrice, loadShop, openShopStep,
    orderFocus, placeOrder, removeFromCart, shopCount, shopSums, shopTexts, startShop, undoCart, visibleProducts,
    type Delivery, type Product, type ProductGroup, type ProductSort, type ShopState,
  } from './shop'
  import './shop.css'

  let { locale = 'en', headingLevel = 1, load = loadShop }: ScreenProps<Product[]> = $props()

  let root = $state<HTMLElement>()
  let shop = $state.raw(startShop())
  const texts = $derived(shopTexts[locale])
  const level = $derived(nextLevel(headingLevel))
  const products = $derived(visibleProducts(shop))
  const lines = $derived(cartLines(shop))
  const options = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }))

  /** Changes a part of the page that held the focus, so the focus gets a new place. */
  function show(next: ShopState, focus = '[data-focus]') {
    shop = next
    focusAfterUpdate(() => root, focus)
  }
</script>

<ScreenFrame {...texts} message={shop.message} {locale} {headingLevel} {load} onData={data => { shop = startShop(data) }}>
  <div bind:this={root} class="screen-stack">
    {#if shop.step === 'catalog'}
      <div class="screen-row screen-row-end">
        <div class="screen-grow">
          <SearchInput label={texts.search} clearLabel={texts.clearSearch} value={shop.query} onValueChange={query => { shop = filterShop(shop, { query }) }} />
        </div>
        <Select label={texts.group} options={options(texts.groups)} value={shop.group} onSelectionChange={group => { shop = filterShop(shop, { group: group as ProductGroup | 'all' }) }} />
        <Select label={texts.sort} options={options(texts.sorts)} value={shop.sort} onSelectionChange={sort => { shop = filterShop(shop, { sort: sort as ProductSort }) }} />
        <Button color="primary" onclick={() => show(openShopStep(shop, 'cart'))}>{texts.openCart(cartCount(shop, locale))}</Button>
      </div>
      <p class="screen-text" tabindex="-1" data-focus>{shopCount(shop, locale)}</p>
      {#if products.length === 0}
        <EmptyState title={texts.noMatchTitle} description={texts.noMatchText} headingLevel={level}>
          {#snippet action()}<Button onclick={() => show(filterShop(shop, { query: '', group: 'all' }), 'input')}>{texts.clear}</Button>{/snippet}
        </EmptyState>
      {/if}
      <div class="screen-grid">
        {#each products as product (product.id)}
          <Card>
            <CardBody>
              <div class="screen-stack">
                <div class="shop-picture" aria-hidden="true">{product.picture}</div>
                <svelte:element this={`h${level}`} class="screen-heading">{product.name}</svelte:element>
                <p class="screen-text">{product.about}</p>
                <p class="shop-price">{formatPrice(locale, product.price)}</p>
                <div class="screen-row">
                  {#if product.stock > 0}
                    <Button color="primary" variant="flat" aria-label={texts.addOf(product.name)} onclick={() => { shop = addToCart(shop, product.id, locale) }}>{texts.add}</Button>
                  {:else}
                    <Button disabled aria-label={texts.soldOutOf(product.name)}>{texts.soldOut}</Button>
                  {/if}
                </div>
              </div>
            </CardBody>
          </Card>
        {/each}
      </div>
    {:else if shop.step === 'cart'}
      <div class="screen-row">
        <Button size="sm" variant="light" onclick={() => show(openShopStep(shop, 'catalog'))}>{texts.back}</Button>
        {#if shop.undo}<div data-undo><Button size="sm" onclick={() => show(undoCart(shop, locale))}>{texts.undo}</Button></div>{/if}
      </div>
      <svelte:element this={`h${level}`} class="screen-heading" tabindex="-1" data-focus>{texts.cart}</svelte:element>
      {#if lines.length === 0}
        <EmptyState title={texts.cartEmpty} description={texts.cartEmptyText} headingLevel={nextLevel(level)} />
      {:else}
        <ul class="screen-list">
          {#each lines as line (line.product.id)}
            <li>
              <div>
                <p>{line.product.name}</p>
                <p class="screen-text">{texts.each(formatPrice(locale, line.product.price))}</p>
              </div>
              <div class="screen-row">
                <Select aria-label={texts.countOf(line.product.name)} options={countOptions(line)} value={String(line.count)} onSelectionChange={count => { shop = changeCount(shop, line.product.id, Number(count)) }} />
                <p class="shop-price">{formatPrice(locale, line.product.price * line.count)}</p>
                <Button size="sm" variant="light" color="danger" aria-label={texts.removeOf(line.product.name)} onclick={() => show(removeFromCart(shop, line.product.id, locale), '[data-undo] button')}>{texts.remove}</Button>
              </div>
            </li>
          {/each}
        </ul>
        <svelte:element this={`h${level}`} class="screen-heading">{texts.checkout}</svelte:element>
        <form
          class="screen-stack"
          novalidate
          onsubmit={event => {
            event.preventDefault()
            const next = placeOrder(shop, locale)
            show(next, orderFocus(next))
          }}
        >
          <div class="screen-grid">
            <Input label={texts.name} name="name" autoComplete="name" clearable={false} errorMessage={shop.errors.name} bind:value={() => shop.name, (name = '') => { shop = changeOrder(shop, { name }) }} />
            <Input label={texts.email} name="email" type="email" autoComplete="email" clearable={false} errorMessage={shop.errors.email} bind:value={() => shop.email, (email = '') => { shop = changeOrder(shop, { email }) }} />
            <Select label={texts.delivery} options={options(texts.deliveries)} value={shop.delivery} onSelectionChange={delivery => { shop = changeOrder(shop, { delivery: delivery as Delivery }) }} />
          </div>
          <ul class="screen-list">
            {#each shopSums(shop, locale) as { label, value } (label)}<li><span>{label}</span> <span class="shop-price">{value}</span></li>{/each}
          </ul>
          <p class="screen-text">{deliveryHint(shop, locale)}</p>
          <div class="screen-row"><Button type="submit" color="primary">{texts.order}</Button></div>
        </form>
      {/if}
    {:else if shop.order}
      <svelte:element this={`h${level}`} class="screen-heading" tabindex="-1" data-focus>{texts.doneTitle}</svelte:element>
      <p>{texts.paid(formatPrice(locale, shop.order.total))} {texts.doneText(shop.order.email)}</p>
      <div class="screen-row"><Button color="primary" onclick={() => show(openShopStep(shop, 'catalog'))}>{texts.back}</Button></div>
    {/if}
  </div>
</ScreenFrame>
