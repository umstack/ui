# Online shop screen in the playground

Date: 2026-12-31

## Decision

The playground has one more ready screen, `#screen-shop`, built by the rules of
[the other ready screens](2026-12-25-ready-screens.md): one file with the texts and rules, and one drawing per framework.
It shows a whole purchase: products with search, group and order, a cart, delivery, and the result.

- **Money is whole kopiykas.** Sums of fractions of a hryvnia are not exact in JavaScript. A price becomes hryvnias only
  when it is shown.
- **The stock limits the cart** in the rules, not only in the list of counts, so no framework can sell more than there is.
- **The add button stays active at the limit** and says that there are no more. A button that turns off under the finger
  loses the keyboard focus.
- **Undo returns one product to its place** and keeps every change made after the removal.
- **The cart and the order form are one step.** The sums stay next to the choice that changes them.
- **Pictures are emoji** hidden from screen readers, so the copied screen needs no image files.
- Nothing is paid, sent or stored.

## Verification limits

The Node tests run the same purchase in all seven frameworks in jsdom. Phone width, colours and right-to-left text are
covered by [e2e/ready-screens.spec.ts](../../e2e/ready-screens.spec.ts), which waits for the owner's request.
