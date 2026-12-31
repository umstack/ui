# Solid 2 composition with umstack

Configure TypeScript for Solid 2's JSX runtime:

```json
{
  "compilerOptions": {
    "jsx": "preserve",
    "jsxImportSource": "@solidjs/web"
  }
}
```

Mount the application from `@solidjs/web` (not `solid-js/web`) and import `@umstack/core/css` once at the entry:

```tsx
import { render } from '@solidjs/web'
import { createSignal } from 'solid-js'
import { Checkbox } from '@umstack/solid/checkbox'
import { Pagination } from '@umstack/solid/pagination'
import { useDebouncedValue, useDisclosure } from '@umstack/solid/hooks'
import '@umstack/core/css'

export function ResultsToolbar() {
  const [page, setPage] = createSignal(1)
  const [onlyActive, setOnlyActive] = createSignal(false)
  const [query, setQuery] = createSignal('')
  const debouncedQuery = useDebouncedValue(() => query(), 250)
  const filters = useDisclosure()

  return (
    <section aria-label="Results controls">
      <input
        type="search"
        aria-label="Filter items"
        value={query()}
        onInput={event => setQuery(event.currentTarget.value)}
      />
      <Checkbox
        checked={onlyActive()}
        onValueChange={next => setOnlyActive(next)}
      >
        Active only
      </Checkbox>
      <button type="button" onClick={filters.toggle} aria-expanded={filters.isOpen() ? 'true' : 'false'}>
        {filters.isOpen() ? 'Hide filters' : 'Show filters'}
      </button>
      <output aria-live="polite">Query: {debouncedQuery()}</output>
      <Pagination
        total={10}
        page={page()}
        onPageChange={next => setPage(next)}
        showControls
      />
    </section>
  )
}

render(() => <ResultsToolbar />, document.getElementById('app')!)
```

When passing changing values into `@umstack/solid/hooks`, wrap signal reads in a getter (`() => query()`). Read hook state through the returned accessor (`filters.isOpen()`, `debouncedQuery()`). Inspect each component's declarations or MCP `get_component` output before writing props or callbacks.
