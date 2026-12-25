import { supportsViewTransitionTypes, type BrowserFeatureEnv } from './browser-features.js'

export type ViewTransitionDirection = 'forward' | 'back' | 'replace'

export interface ViewTransitionOptions {
  /** Navigation direction mapped to view transition types and fallback attributes. */
  direction?: ViewTransitionDirection
  /** Extra transition type names appended to the direction type. */
  types?: readonly string[]
  /** Element receiving `data-um-transition` in fallback mode (default: document.documentElement). */
  root?: HTMLElement | null
  /** Force the non-types fallback even when View Transition Types are supported. */
  forceFallback?: boolean
  env?: BrowserFeatureEnv
}

export interface ViewTransitionResult {
  readonly mode: 'native' | 'fallback-basic' | 'fallback-instant' | 'reduced-motion'
  readonly direction: ViewTransitionDirection
  readonly types: readonly string[]
}

interface ViewTransitionLike {
  readonly finished?: Promise<unknown>
  readonly updateCallbackDone?: Promise<unknown>
}

interface DocumentWithViewTransition {
  readonly documentElement?: HTMLElement | null
  startViewTransition?: (
    callbackOrOptions: (() => void | Promise<void>) | { update: () => void | Promise<void>; types?: string[] },
  ) => ViewTransitionLike
}

function prefersReducedMotion(env?: BrowserFeatureEnv): boolean {
  try {
    const matcher = env?.matchMedia ?? (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia.bind(window) : undefined)
    return Boolean(matcher?.('(prefers-reduced-motion: reduce)').matches)
  } catch {
    return false
  }
}

export function transitionTypesForDirection(
  direction: ViewTransitionDirection,
  extraTypes: readonly string[] = [],
): string[] {
  const base = direction === 'forward'
    ? 'um-nav-forward'
    : direction === 'back'
      ? 'um-nav-back'
      : 'um-nav-replace'
  return [...new Set([base, ...extraTypes])]
}

/**
 * Runs a DOM update with direction-aware View Transition Types (`um-nav-forward`,
 * `um-nav-back`, `um-nav-replace`). Falls back cleanly when View Transition Types
 * are unavailable and skips animation when `prefers-reduced-motion: reduce` matches.
 */
export async function runViewTransition(
  update: () => void | Promise<void>,
  options: ViewTransitionOptions = {},
): Promise<ViewTransitionResult> {
  const direction = options.direction ?? 'forward'
  const types = transitionTypesForDirection(direction, options.types)
  const doc = (options.env && 'document' in options.env
    ? options.env.document
    : (typeof document !== 'undefined' ? document : null)) as DocumentWithViewTransition | null
  const root = options.root ?? doc?.documentElement ?? null

  if (prefersReducedMotion(options.env)) {
    await update()
    return { mode: 'reduced-motion', direction, types }
  }

  if (!options.forceFallback && doc && supportsViewTransitionTypes(options.env)) {
    const transition = doc.startViewTransition!({ update, types })
    try {
      await transition.updateCallbackDone
    } catch {
      // Ignore AbortError when a newer navigation supersedes an in-flight transition.
    }
    return { mode: 'native', direction, types }
  }

  if (doc && typeof doc.startViewTransition === 'function') {
    root?.setAttribute('data-um-transition', direction)
    try {
      const transition = doc.startViewTransition(update)
      try {
        await (transition.finished ?? transition.updateCallbackDone)
      } catch {
        // Ignore skipped/aborted transitions.
      }
    } finally {
      root?.removeAttribute('data-um-transition')
    }
    return { mode: 'fallback-basic', direction, types }
  }

  root?.setAttribute('data-um-transition', direction)
  try {
    await update()
  } finally {
    root?.removeAttribute('data-um-transition')
  }
  return { mode: 'fallback-instant', direction, types }
}

/**
 * Tracks a session's visited keys to classify navigations as `forward`, `back`,
 * or `replace` without requiring the Navigation API.
 */
export class HistoryDirectionTracker {
  private stack: string[]
  private index: number

  constructor(initialKey = '') {
    this.stack = [initialKey]
    this.index = 0
  }

  get currentKey(): string {
    return this.stack[this.index] ?? ''
  }

  get depth(): number {
    return this.stack.length
  }

  get position(): number {
    return this.index
  }

  /** Record a new navigation or history traversal and return its resolved direction. */
  navigate(nextKey: string, options: { replace?: boolean } = {}): ViewTransitionDirection {
    if (options.replace) {
      this.stack[this.index] = nextKey
      return 'replace'
    }
    if (nextKey === this.stack[this.index]) return 'replace'
    if (this.index > 0 && this.stack[this.index - 1] === nextKey) {
      this.index--
      return 'back'
    }
    if (this.index + 1 < this.stack.length && this.stack[this.index + 1] === nextKey) {
      this.index++
      return 'forward'
    }
    // Truncate forward stack on new branch navigation.
    this.stack = this.stack.slice(0, this.index + 1)
    this.stack.push(nextKey)
    this.index = this.stack.length - 1
    return 'forward'
  }

  /** Classify an explicit step delta (e.g. from history.state index comparison). */
  stepTo(targetIndex: number, key: string): ViewTransitionDirection {
    if (targetIndex < this.index) {
      this.index = Math.max(0, targetIndex)
      this.stack[this.index] = key
      return 'back'
    }
    if (targetIndex > this.index) {
      this.index = targetIndex
      this.stack[this.index] = key
      return 'forward'
    }
    this.stack[this.index] = key
    return 'replace'
  }
}
