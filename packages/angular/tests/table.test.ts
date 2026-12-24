import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { afterEach, expect, it, vi } from 'vitest'
import { UmTable, UmTableColumn, UmTableHeader, UmTableRow } from '../dist/table.js'

const cleanups: Array<() => void> = []
afterEach(() => {
  for (const cleanup of cleanups.splice(0).reverse()) cleanup()
  document.body.replaceChildren()
})

async function renderHost<T>(component: new () => T) {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const host = document.createElement('div')
  document.body.append(host)
  const ref = createComponent(component, { environmentInjector: app.injector, hostElement: host })
  app.attachView(ref.hostView)
  cleanups.push(() => { ref.destroy(); app.destroy() })
  app.tick()
  return { app, host, instance: ref.instance }
}

it('renders sortable UmTableColumn headers as native buttons when sortButton is true, manages aria-sort, and emits sort', async () => {
  const onSort = vi.fn()
  const onSubmit = vi.fn((event: Event) => event.preventDefault())
  class Host {
    direction = signal<'asc' | 'desc' | undefined>(undefined)
    onSort(next: 'asc' | 'desc') {
      onSort(next)
      this.direction.set(next)
    }
    onSubmit = onSubmit
  }
  Component({
    standalone: true,
    imports: [UmTable, UmTableHeader, UmTableRow, UmTableColumn],
    template: `
      <form (submit)="onSubmit($event)">
        <um-table aria-label="Courses">
          <um-table-header>
            <um-table-row>
              <um-table-column [sortable]="true" [sortButton]="true" [sortDirection]="direction()" (sort)="onSort($event)">Title</um-table-column>
              <um-table-column>Department</um-table-column>
            </um-table-row>
          </um-table-header>
        </um-table>
      </form>
    `,
  })(Host)

  const { app, host } = await renderHost(Host)
  const [titleHeader, deptHeader] = [...host.querySelectorAll<HTMLTableCellElement>('th')]

  expect(titleHeader!.getAttribute('aria-sort')).toBe('none')
  expect(deptHeader!.getAttribute('aria-sort')).toBeNull()
  expect(deptHeader!.querySelector('button')).toBeNull()

  const button = titleHeader!.querySelector<HTMLButtonElement>('button.table-sort-button')
  expect(button).not.toBeNull()
  expect(button!.type).toBe('button')
  expect(button!.textContent?.trim()).toBe('Title')

  button!.click()
  app.tick()
  expect(onSort).toHaveBeenLastCalledWith('asc')
  expect(titleHeader!.getAttribute('aria-sort')).toBe('ascending')
  expect(onSubmit).not.toHaveBeenCalled()

  button!.click()
  app.tick()
  expect(onSort).toHaveBeenLastCalledWith('desc')
  expect(titleHeader!.getAttribute('aria-sort')).toBe('descending')

  button!.click()
  app.tick()
  expect(onSort).toHaveBeenLastCalledWith('asc')
  expect(titleHeader!.getAttribute('aria-sort')).toBe('ascending')
})

it('leaves authored header controls alone when sortable column does not opt into sortButton', async () => {
  class Host {}
  Component({
    standalone: true,
    imports: [UmTable, UmTableHeader, UmTableRow, UmTableColumn],
    template: `
      <um-table aria-label="Courses">
        <um-table-header>
          <um-table-row>
            <um-table-column [sortable]="true"><button type="button">Title</button></um-table-column>
          </um-table-row>
        </um-table-header>
      </um-table>
    `,
  })(Host)

  const { host } = await renderHost(Host)
  expect(host.querySelectorAll('th button')).toHaveLength(1)
  expect(host.querySelector('th button.table-sort-button')).toBeNull()
  expect(host.querySelector('th')!.getAttribute('aria-sort')).toBe('none')
})
