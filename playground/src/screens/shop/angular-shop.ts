import { Component, computed, ElementRef, inject, input, signal } from '@angular/core'
import { UmButton } from '@umstack/angular/button'
import { UmCard, UmCardBody } from '@umstack/angular/card'
import { UmEmptyState } from '@umstack/angular/empty-state'
import { UmInput } from '@umstack/angular/input'
import { UmSearchInput } from '@umstack/angular/search-input'
import { UmSelect } from '@umstack/angular/select'
import { ScreenFrame, ScreenHeading } from '../angular-screen'
import { focusAfterUpdate, nextLevel, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import {
  addToCart, cartCount, cartLines, changeCount, changeOrder, countOptions, deliveryHint, filterShop, formatPrice, loadShop, openShopStep,
  orderFocus, placeOrder, removeFromCart, shopCount, shopSums, shopTexts, startShop, undoCart, visibleProducts,
  type Delivery, type Product, type ProductGroup, type ProductSort, type ShopState,
} from './shop'
import './shop.css'

const toOptions = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }))

@Component({
  selector: 'shop-screen',
  standalone: true,
  imports: [ScreenFrame, ScreenHeading, UmButton, UmCard, UmCardBody, UmEmptyState, UmInput, UmSearchInput, UmSelect],
  host: { style: 'display: contents' },
  template: `
    <screen-frame
      [heading]="texts().title" [subtitle]="texts().subtitle" [emptyTitle]="texts().emptyTitle" [emptyText]="texts().emptyText"
      [message]="shop().message" [locale]="locale()" [headingLevel]="headingLevel()" [load]="load()" (data)="open($event)"
    >
      <ng-template>
        <div class="screen-stack">
          @switch (shop().step) {
            @case ('catalog') {
              <div class="screen-row screen-row-end">
                <div class="screen-grow">
                  <um-search-input [label]="texts().search" [clearLabel]="texts().clearSearch" [value]="shop().query" (valueChange)="filter({ query: $event })" />
                </div>
                <um-select [label]="texts().group" [options]="groups()" [value]="shop().group" (selectionChange)="filterGroup($event.value)" />
                <um-select [label]="texts().sort" [options]="sorts()" [value]="shop().sort" (selectionChange)="sort($event.value)" />
                <um-btn color="primary" (click)="step('cart')">{{ texts().openCart(count()) }}</um-btn>
              </div>
              <p class="screen-text" tabindex="-1" data-focus>{{ found() }}</p>
              @if (products().length === 0) {
                <um-empty-state [title]="texts().noMatchTitle" [description]="texts().noMatchText" [headingLevel]="subLevel()">
                  <um-btn (click)="clear()">{{ texts().clear }}</um-btn>
                </um-empty-state>
              }
              <div class="screen-grid">
                @for (product of products(); track product.id) {
                  <um-card>
                    <um-card-body>
                      <div class="screen-stack">
                        <div class="shop-picture" aria-hidden="true">{{ product.picture }}</div>
                        <screen-heading [level]="subLevel()" [text]="product.name" />
                        <p class="screen-text">{{ product.about }}</p>
                        <p class="shop-price">{{ price(product.price) }}</p>
                        <div class="screen-row">
                          @if (product.stock > 0) {
                            <um-btn color="primary" variant="flat" [aria-label]="texts().addOf(product.name)" (click)="add(product.id)">{{ texts().add }}</um-btn>
                          } @else {
                            <um-btn [disabled]="true" [aria-label]="texts().soldOutOf(product.name)">{{ texts().soldOut }}</um-btn>
                          }
                        </div>
                      </div>
                    </um-card-body>
                  </um-card>
                }
              </div>
            }
            @case ('cart') {
              <div class="screen-row">
                <um-btn size="sm" variant="light" (click)="step('catalog')">{{ texts().back }}</um-btn>
                @if (shop().undo) { <div data-undo><um-btn size="sm" (click)="undo()">{{ texts().undo }}</um-btn></div> }
              </div>
              <screen-heading [level]="subLevel()" [text]="texts().cart" [focusTarget]="true" />
              @if (lines().length === 0) {
                <um-empty-state [title]="texts().cartEmpty" [description]="texts().cartEmptyText" [headingLevel]="partLevel()" />
              } @else {
                <ul class="screen-list">
                  @for (line of lines(); track line.product.id) {
                    <li>
                      <div>
                        <p>{{ line.product.name }}</p>
                        <p class="screen-text">{{ texts().each(price(line.product.price)) }}</p>
                      </div>
                      <div class="screen-row">
                        <um-select [aria-label]="texts().countOf(line.product.name)" [options]="line.options" [value]="line.value" (selectionChange)="setCount(line.product.id, $event.value)" />
                        <p class="shop-price">{{ price(line.product.price * line.count) }}</p>
                        <um-btn size="sm" variant="light" color="danger" [aria-label]="texts().removeOf(line.product.name)" (click)="remove(line.product.id)">{{ texts().remove }}</um-btn>
                      </div>
                    </li>
                  }
                </ul>
                <screen-heading [level]="subLevel()" [text]="texts().checkout" />
                <form class="screen-stack" novalidate (submit)="order($event)">
                  <div class="screen-grid">
                    <um-inp [label]="texts().name" name="name" autocomplete="name" [noClear]="true" [value]="shop().name" [errorMessage]="shop().errors.name" (valueChange)="change({ name: $event })" />
                    <um-inp [label]="texts().email" name="email" type="email" autocomplete="email" [noClear]="true" [value]="shop().email" [errorMessage]="shop().errors.email" (valueChange)="change({ email: $event })" />
                    <um-select [label]="texts().delivery" [options]="deliveries()" [value]="shop().delivery" (selectionChange)="setDelivery($event.value)" />
                  </div>
                  <ul class="screen-list">
                    @for (sum of sums(); track sum.label) { <li><span>{{ sum.label }}</span> <span class="shop-price">{{ sum.value }}</span></li> }
                  </ul>
                  <p class="screen-text">{{ hint() }}</p>
                  <div class="screen-row"><um-btn type="submit" color="primary">{{ texts().order }}</um-btn></div>
                </form>
              }
            }
            @case ('done') {
              @if (shop().order; as done) {
                <screen-heading [level]="subLevel()" [text]="texts().doneTitle" [focusTarget]="true" />
                <p>{{ texts().paid(price(done.total)) }} {{ texts().doneText(done.email) }}</p>
                <div class="screen-row"><um-btn color="primary" (click)="step('catalog')">{{ texts().back }}</um-btn></div>
              }
            }
          }
        </div>
      </ng-template>
    </screen-frame>
  `,
})
export class ShopScreen {
  readonly locale = input<ScreenLocale>('en')
  readonly headingLevel = input<HeadingLevel>(1)
  readonly load = input<LoadScreen<Product[]>>(loadShop)

  readonly shop = signal(startShop())
  readonly texts = computed(() => shopTexts[this.locale()])
  readonly subLevel = computed(() => nextLevel(this.headingLevel()))
  readonly partLevel = computed(() => nextLevel(this.subLevel()))
  readonly products = computed(() => visibleProducts(this.shop()))
  readonly lines = computed(() => cartLines(this.shop()).map(line => ({ ...line, value: String(line.count), options: countOptions(line) })))
  readonly found = computed(() => shopCount(this.shop(), this.locale()))
  readonly count = computed(() => cartCount(this.shop(), this.locale()))
  readonly sums = computed(() => shopSums(this.shop(), this.locale()))
  readonly hint = computed(() => deliveryHint(this.shop(), this.locale()))
  readonly groups = computed(() => toOptions(this.texts().groups))
  readonly sorts = computed(() => toOptions(this.texts().sorts))
  readonly deliveries = computed(() => toOptions(this.texts().deliveries))
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)

  open(products: Product[]) {
    this.shop.set(startShop(products))
  }

  price(kopiykas: number) {
    return formatPrice(this.locale(), kopiykas)
  }

  filter(change: Parameters<typeof filterShop>[1]) {
    this.shop.update(shop => filterShop(shop, change))
  }

  filterGroup(group: string) {
    this.filter({ group: group as ProductGroup | 'all' })
  }

  sort(sort: string) {
    this.filter({ sort: sort as ProductSort })
  }

  clear() {
    this.show(filterShop(this.shop(), { query: '', group: 'all' }), 'input')
  }

  add(id: string) {
    this.shop.update(shop => addToCart(shop, id, this.locale()))
  }

  step(step: 'catalog' | 'cart') {
    this.show(openShopStep(this.shop(), step))
  }

  setCount(id: string, count: string) {
    this.shop.update(shop => changeCount(shop, id, Number(count)))
  }

  remove(id: string) {
    this.show(removeFromCart(this.shop(), id, this.locale()), '[data-undo] button')
  }

  undo() {
    this.show(undoCart(this.shop(), this.locale()))
  }

  change(part: Parameters<typeof changeOrder>[1]) {
    this.shop.update(shop => changeOrder(shop, part))
  }

  setDelivery(delivery: string) {
    this.change({ delivery: delivery as Delivery })
  }

  order(event: Event) {
    event.preventDefault()
    const next = placeOrder(this.shop(), this.locale())
    this.show(next, orderFocus(next))
  }

  /** Changes a part of the page that held the focus, so the focus gets a new place. */
  private show(next: ShopState, focus = '[data-focus]') {
    this.shop.set(next)
    focusAfterUpdate(() => this.host.nativeElement, focus)
  }
}
