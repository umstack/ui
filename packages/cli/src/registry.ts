import type { Adapter } from './adapters'

export interface RegistryFile {
  framework: Adapter
  name: string
  content: string
}

export interface RegistryEntry {
  name: string
  description: string
  /** One file for each framework. All of them behave the same and use the same labels. */
  files: RegistryFile[]
}

/** What the files of a framework need to run. */
export const templateDependencies: Record<Adapter, string[]> = {
  web: ['@umstack/web'],
  react: ['react'],
  remix: ['@remix-run/component'],
  vue: ['vue'],
  svelte: ['svelte'],
  solid: ['solid-js', '@solidjs/web'],
  angular: ['@angular/core'],
}

export const registry: RegistryEntry[] = [
  {
    name: 'counter',
    description: 'An increment/decrement counter component',
    files: [
      {
        framework: 'web',
        name: 'counter.ts',
        content: `import '@umstack/web'

/** \`<app-counter initial="0" step="1"></app-counter>\` */
export class Counter extends HTMLElement {
  #count = 0
  readonly #output = document.createElement('output')

  connectedCallback() {
    // An element that moves in the page connects again and keeps its count.
    if (this.contains(this.#output)) return
    this.#output.setAttribute('aria-live', 'polite')
    this.#output.setAttribute('aria-atomic', 'true')
    this.replaceChildren(this.#output, this.#button('Increase count', '+', 1), this.#button('Decrease count', '-', -1))
    this.#change(this.#number('initial', 0))
  }

  #button(label: string, text: string, direction: number) {
    const button = document.createElement('um-button')
    button.setAttribute('type', 'button')
    button.setAttribute('aria-label', label)
    button.textContent = text
    button.addEventListener('click', () => this.#change(direction * this.#number('step', 1)))
    return button
  }

  #number(name: string, fallback: number) {
    const value = this.getAttribute(name)
    return value === null ? fallback : Number(value)
  }

  #change(difference: number) {
    this.#count += difference
    this.#output.textContent = String(this.#count)
  }
}

customElements.define('app-counter', Counter)
`,
      },
      {
        framework: 'react',
        name: 'counter.tsx',
        content: `'use client'

import { useState } from 'react'

export interface CounterProps {
  initial?: number
  step?: number
}

export function Counter({ initial = 0, step = 1 }: CounterProps) {
  const [count, setCount] = useState(initial)

  return (
    <div>
      <output aria-live="polite" aria-atomic="true">{count}</output>
      <button type="button" aria-label="Increase count" onClick={() => setCount(value => value + step)}>
        +
      </button>
      <button type="button" aria-label="Decrease count" onClick={() => setCount(value => value - step)}>
        -
      </button>
    </div>
  )
}
`,
      },
      {
        framework: 'remix',
        name: 'counter.tsx',
        content: `import { on } from '@remix-run/component'
import type { Handle } from '@remix-run/component'

export interface CounterProps {
  initial?: number
  step?: number
}

export function Counter(handle: Handle<CounterProps>) {
  let count = handle.props.initial ?? 0

  return () => (
    <div>
      <output aria-live="polite" aria-atomic="true">{count}</output>
      <button type="button" aria-label="Increase count"
        mix={[
          on('click', () => {
            count += handle.props.step ?? 1
            handle.update()
          }),
        ]}
      >
        +
      </button>
      <button type="button" aria-label="Decrease count"
        mix={[
          on('click', () => {
            count -= handle.props.step ?? 1
            handle.update()
          }),
        ]}
      >
        -
      </button>
    </div>
  )
}
`,
      },
      {
        framework: 'vue',
        name: 'Counter.vue',
        content: `<script setup lang="ts">
import { ref } from 'vue'

const props = withDefaults(defineProps<{ initial?: number; step?: number }>(), { initial: 0, step: 1 })
const count = ref(props.initial)
</script>

<template>
  <div>
    <output aria-live="polite" aria-atomic="true">{{ count }}</output>
    <button type="button" aria-label="Increase count" @click="count += step">+</button>
    <button type="button" aria-label="Decrease count" @click="count -= step">-</button>
  </div>
</template>
`,
      },
      {
        framework: 'svelte',
        name: 'Counter.svelte',
        content: `<script lang="ts">
  import { untrack } from 'svelte'

  interface Props {
    initial?: number
    step?: number
  }

  let { initial = 0, step = 1 }: Props = $props()
  let count = $state(untrack(() => initial))
</script>

<div>
  <output aria-live="polite" aria-atomic="true">{count}</output>
  <button type="button" aria-label="Increase count" onclick={() => { count += step }}>+</button>
  <button type="button" aria-label="Decrease count" onclick={() => { count -= step }}>-</button>
</div>
`,
      },
      {
        framework: 'solid',
        name: 'counter.tsx',
        content: `import { createSignal, untrack } from 'solid-js'

export interface CounterProps {
  initial?: number
  step?: number
}

export function Counter(props: CounterProps) {
  const [count, setCount] = createSignal(untrack(() => props.initial ?? 0))

  return (
    <div>
      <output aria-live="polite" aria-atomic="true">{count()}</output>
      <button type="button" aria-label="Increase count" onClick={() => setCount(value => value + (props.step ?? 1))}>
        +
      </button>
      <button type="button" aria-label="Decrease count" onClick={() => setCount(value => value - (props.step ?? 1))}>
        -
      </button>
    </div>
  )
}
`,
      },
      {
        framework: 'angular',
        name: 'counter.ts',
        content: `import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core'
import type { OnInit } from '@angular/core'

@Component({
  selector: 'app-counter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: \`
    <div>
      <output aria-live="polite" aria-atomic="true">{{ count() }}</output>
      <button type="button" aria-label="Increase count" (click)="change(step())">+</button>
      <button type="button" aria-label="Decrease count" (click)="change(-step())">-</button>
    </div>
  \`,
})
export class Counter implements OnInit {
  readonly initial = input(0)
  readonly step = input(1)
  protected readonly count = signal(0)

  ngOnInit() {
    this.count.set(this.initial())
  }

  protected change(difference: number) {
    this.count.update(count => count + difference)
  }
}
`,
      },
    ],
  },
  {
    name: 'toggle',
    description: 'A boolean toggle button component',
    files: [
      {
        framework: 'web',
        name: 'toggle.ts',
        content: `import '@umstack/web'

/** \`<app-toggle default-active></app-toggle>\`. Sends a \`toggled\` event with the new state in \`detail\`. */
export class Toggle extends HTMLElement {
  #active = false
  readonly #button = document.createElement('um-toggle-button')
  readonly #label = document.createTextNode('')

  connectedCallback() {
    // An element that moves in the page connects again and keeps its state.
    if (this.contains(this.#button)) return
    this.#active = this.hasAttribute('default-active')
    this.#button.append(this.#label)
    this.#button.addEventListener('click', () => {
      this.#active = !this.#active
      this.#update()
      this.dispatchEvent(new CustomEvent('toggled', { detail: this.#active, bubbles: true }))
    })
    this.#update()
    this.replaceChildren(this.#button)
  }

  #update() {
    this.#button.toggleAttribute('selected', this.#active)
    this.#label.data = this.#active ? 'On' : 'Off'
  }
}

customElements.define('app-toggle', Toggle)
`,
      },
      {
        framework: 'react',
        name: 'toggle.tsx',
        content: `'use client'

import { useState } from 'react'

export interface ToggleProps {
  defaultActive?: boolean
  onToggle?: (active: boolean) => void
}

export function Toggle({ defaultActive = false, onToggle }: ToggleProps) {
  const [active, setActive] = useState(defaultActive)

  function toggle() {
    setActive(!active)
    if (onToggle) onToggle(!active)
  }

  return (
    <button type="button" aria-pressed={active} onClick={toggle}>
      {active ? 'On' : 'Off'}
    </button>
  )
}
`,
      },
      {
        framework: 'remix',
        name: 'toggle.tsx',
        content: `import { on } from '@remix-run/component'
import type { Handle } from '@remix-run/component'

export interface ToggleProps {
  defaultActive?: boolean
  onToggle?: (active: boolean) => void
}

export function Toggle(handle: Handle<ToggleProps>) {
  let active = handle.props.defaultActive ?? false

  return () => (
    <button type="button" aria-pressed={active}
      mix={[
        on('click', () => {
          active = !active
          handle.props.onToggle?.(active)
          handle.update()
        }),
      ]}
    >
      {active ? 'On' : 'Off'}
    </button>
  )
}
`,
      },
      {
        framework: 'vue',
        name: 'Toggle.vue',
        content: `<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{ defaultActive?: boolean }>()
const emit = defineEmits<{ toggle: [active: boolean] }>()
const active = ref(props.defaultActive)

function toggle() {
  active.value = !active.value
  emit('toggle', active.value)
}
</script>

<template>
  <button type="button" :aria-pressed="active" @click="toggle">{{ active ? 'On' : 'Off' }}</button>
</template>
`,
      },
      {
        framework: 'svelte',
        name: 'Toggle.svelte',
        content: `<script lang="ts">
  import { untrack } from 'svelte'

  interface Props {
    defaultActive?: boolean
    onToggle?: (active: boolean) => void
  }

  let { defaultActive = false, onToggle }: Props = $props()
  let active = $state(untrack(() => defaultActive))

  function toggle() {
    active = !active
    if (onToggle) onToggle(active)
  }
</script>

<button type="button" aria-pressed={active} onclick={toggle}>{active ? 'On' : 'Off'}</button>
`,
      },
      {
        framework: 'solid',
        name: 'toggle.tsx',
        content: `import { createSignal, untrack } from 'solid-js'

export interface ToggleProps {
  defaultActive?: boolean
  onToggle?: (active: boolean) => void
}

export function Toggle(props: ToggleProps) {
  const [active, setActive] = createSignal(untrack(() => props.defaultActive ?? false))

  function toggle() {
    const next = !active()
    setActive(next)
    if (props.onToggle) props.onToggle(next)
  }

  return (
    <button type="button" aria-pressed={active() ? 'true' : 'false'} onClick={toggle}>
      {active() ? 'On' : 'Off'}
    </button>
  )
}
`,
      },
      {
        framework: 'angular',
        name: 'toggle.ts',
        content: `import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core'
import type { OnInit } from '@angular/core'

@Component({
  selector: 'app-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: \`
    <button type="button" [attr.aria-pressed]="active()" (click)="toggle()">{{ active() ? 'On' : 'Off' }}</button>
  \`,
})
export class Toggle implements OnInit {
  readonly defaultActive = input(false)
  readonly toggled = output<boolean>()
  protected readonly active = signal(false)

  ngOnInit() {
    this.active.set(this.defaultActive())
  }

  protected toggle() {
    this.active.update(active => !active)
    this.toggled.emit(this.active())
  }
}
`,
      },
    ],
  },
]
