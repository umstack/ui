import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal, type Type } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { afterEach, expect, it } from 'vitest'
import { kanbanColumns, kanbanContract } from '../../core/test-support/kanban-contract.js'
import type { KanbanTestProps } from '../../core/test-support/kanban-contract.js'
import { UmKanban } from '../dist/kanban.js'

class KanbanHost {
  readonly props = signal<KanbanTestProps>({})
}
Component({
  standalone: true,
  imports: [UmKanban],
  template: `
    <um-kanban
      [label]="props().label"
      [columns]="props().columns ?? []"
      [readOnly]="props().readOnly"
      [labels]="props().labels"
      (move)="props().onMove?.($event)"
    />
  `,
})(KanbanHost)

class TemplateHost {
  readonly columns = kanbanColumns
}
Component({
  standalone: true,
  imports: [UmKanban],
  template: `
    <um-kanban label="Work" class="wide" [columns]="columns">
      <ng-template #card let-card let-view="view"><strong>{{ card.label }} {{ view.pending }}</strong></ng-template>
    </um-kanban>
  `,
})(TemplateHost)

async function mountHost<Host>(host: Type<Host>, setup?: (instance: Host) => void) {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const container = document.createElement('div')
  document.body.append(container)
  const ref = createComponent(host, { environmentInjector: app.injector, hostElement: container })
  setup?.(ref.instance)
  app.attachView(ref.hostView)
  const flush = async () => { for (let i = 0; i < 4; i++) { app.tick(); await Promise.resolve() } }
  await flush()
  return { container, flush, instance: ref.instance, destroy: () => { ref.destroy(); app.destroy() } }
}

kanbanContract('Angular', async initial => {
  const { container, flush, instance, destroy } = await mountHost(KanbanHost, host => host.props.set(initial))
  return {
    container, destroy,
    set: next => instance.props.update(current => ({ ...current, ...next })),
    act: async interaction => { interaction(); await flush() },
  }
})

afterEach(() => document.body.replaceChildren())
it('renders the card template', async () => {
  const { container, destroy } = await mountHost(TemplateHost)
  expect(container.querySelector('.kanban.wide [data-kanban-card="draw"] strong')!.textContent).toBe('Draw false')
  destroy()
})
