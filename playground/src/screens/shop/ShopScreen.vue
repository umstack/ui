<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'
import { Button } from '@umstack/vue/button'
import { Card, CardBody } from '@umstack/vue/card'
import { EmptyState } from '@umstack/vue/empty-state'
import { Input } from '@umstack/vue/input'
import { SearchInput } from '@umstack/vue/search-input'
import { Select } from '@umstack/vue/select'
import ScreenFrame from '../ScreenFrame.vue'
import { focusAfterUpdate, nextLevel, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import {
  addToCart, cartCount, cartLines, changeCount, changeOrder, countOptions, deliveryHint, filterShop, formatPrice, loadShop, openShopStep,
  orderFocus, placeOrder, removeFromCart, shopCount, shopSums, shopTexts, startShop, undoCart, visibleProducts,
  type Delivery, type Product, type ProductGroup, type ProductSort, type ShopState,
} from './shop'
import './shop.css'

const { locale = 'en', headingLevel = 1, load = loadShop } = defineProps<{
  locale?: ScreenLocale
  headingLevel?: HeadingLevel
  load?: LoadScreen<Product[]>
}>()

const root = useTemplateRef<HTMLElement>('root')
const shop = shallowRef(startShop())
const texts = computed(() => shopTexts[locale])
const level = computed(() => nextLevel(headingLevel))
const products = computed(() => visibleProducts(shop.value))
const lines = computed(() => cartLines(shop.value))
const options = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }))

/** Changes a part of the page that held the focus, so the focus gets a new place. */
function show(next: ShopState, focus = '[data-focus]') {
  shop.value = next
  focusAfterUpdate(() => root.value, focus)
}
function order() {
  const next = placeOrder(shop.value, locale)
  show(next, orderFocus(next))
}
</script>

<template>
  <ScreenFrame
    :title="texts.title" :subtitle="texts.subtitle" :empty-title="texts.emptyTitle" :empty-text="texts.emptyText"
    :message="shop.message" :locale="locale" :heading-level="headingLevel" :load="load" @data="shop = startShop($event)"
  >
    <div ref="root" class="screen-stack">
      <template v-if="shop.step === 'catalog'">
        <div class="screen-row screen-row-end">
          <div class="screen-grow">
            <SearchInput :label="texts.search" :clear-label="texts.clearSearch" :value="shop.query" :on-value-change="(query: string) => { shop = filterShop(shop, { query }) }" />
          </div>
          <Select :label="texts.group" :options="options(texts.groups)" :value="shop.group" @selection-change="shop = filterShop(shop, { group: $event as ProductGroup | 'all' })" />
          <Select :label="texts.sort" :options="options(texts.sorts)" :value="shop.sort" @selection-change="shop = filterShop(shop, { sort: $event as ProductSort })" />
          <Button color="primary" @click="show(openShopStep(shop, 'cart'))">{{ texts.openCart(cartCount(shop, locale)) }}</Button>
        </div>
        <p class="screen-text" tabindex="-1" data-focus>{{ shopCount(shop, locale) }}</p>
        <EmptyState v-if="products.length === 0" :title="texts.noMatchTitle" :description="texts.noMatchText" :heading-level="level">
          <template #action><Button @click="show(filterShop(shop, { query: '', group: 'all' }), 'input')">{{ texts.clear }}</Button></template>
        </EmptyState>
        <div class="screen-grid">
          <Card v-for="product in products" :key="product.id">
            <CardBody>
              <div class="screen-stack">
                <div class="shop-picture" aria-hidden="true">{{ product.picture }}</div>
                <component :is="`h${level}`" class="screen-heading">{{ product.name }}</component>
                <p class="screen-text">{{ product.about }}</p>
                <p class="shop-price">{{ formatPrice(locale, product.price) }}</p>
                <div class="screen-row">
                  <Button v-if="product.stock > 0" color="primary" variant="flat" :aria-label="texts.addOf(product.name)" @click="shop = addToCart(shop, product.id, locale)">{{ texts.add }}</Button>
                  <Button v-else disabled :aria-label="texts.soldOutOf(product.name)">{{ texts.soldOut }}</Button>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>
      </template>
      <template v-else-if="shop.step === 'cart'">
        <div class="screen-row">
          <Button size="sm" variant="light" @click="show(openShopStep(shop, 'catalog'))">{{ texts.back }}</Button>
          <div v-if="shop.undo" data-undo><Button size="sm" @click="show(undoCart(shop, locale))">{{ texts.undo }}</Button></div>
        </div>
        <component :is="`h${level}`" class="screen-heading" tabindex="-1" data-focus>{{ texts.cart }}</component>
        <EmptyState v-if="lines.length === 0" :title="texts.cartEmpty" :description="texts.cartEmptyText" :heading-level="nextLevel(level)" />
        <template v-else>
          <ul class="screen-list">
            <li v-for="line in lines" :key="line.product.id">
              <div>
                <p>{{ line.product.name }}</p>
                <p class="screen-text">{{ texts.each(formatPrice(locale, line.product.price)) }}</p>
              </div>
              <div class="screen-row">
                <Select :aria-label="texts.countOf(line.product.name)" :options="countOptions(line)" :value="String(line.count)" @selection-change="shop = changeCount(shop, line.product.id, Number($event))" />
                <p class="shop-price">{{ formatPrice(locale, line.product.price * line.count) }}</p>
                <Button size="sm" variant="light" color="danger" :aria-label="texts.removeOf(line.product.name)" @click="show(removeFromCart(shop, line.product.id, locale), '[data-undo] button')">{{ texts.remove }}</Button>
              </div>
            </li>
          </ul>
          <component :is="`h${level}`" class="screen-heading">{{ texts.checkout }}</component>
          <form class="screen-stack" novalidate @submit.prevent="order">
            <div class="screen-grid">
              <Input :label="texts.name" name="name" auto-complete="name" :clearable="false" :model-value="shop.name" :error-message="shop.errors.name" @update:model-value="shop = changeOrder(shop, { name: $event ?? '' })" />
              <Input :label="texts.email" name="email" type="email" auto-complete="email" :clearable="false" :model-value="shop.email" :error-message="shop.errors.email" @update:model-value="shop = changeOrder(shop, { email: $event ?? '' })" />
              <Select :label="texts.delivery" :options="options(texts.deliveries)" :value="shop.delivery" @selection-change="shop = changeOrder(shop, { delivery: $event as Delivery })" />
            </div>
            <ul class="screen-list">
              <li v-for="sum in shopSums(shop, locale)" :key="sum.label"><span>{{ sum.label }}</span> <span class="shop-price">{{ sum.value }}</span></li>
            </ul>
            <p class="screen-text">{{ deliveryHint(shop, locale) }}</p>
            <div class="screen-row"><Button type="submit" color="primary">{{ texts.order }}</Button></div>
          </form>
        </template>
      </template>
      <template v-else-if="shop.order">
        <component :is="`h${level}`" class="screen-heading" tabindex="-1" data-focus>{{ texts.doneTitle }}</component>
        <p>{{ texts.paid(formatPrice(locale, shop.order.total)) }} {{ texts.doneText(shop.order.email) }}</p>
        <div class="screen-row"><Button color="primary" @click="show(openShopStep(shop, 'catalog'))">{{ texts.back }}</Button></div>
      </template>
    </div>
  </ScreenFrame>
</template>
