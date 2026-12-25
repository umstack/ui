/** Milliseconds between two texts of one live region, long enough to hear a short one. */
export const liveStatusInterval = 1000

/**
 * Text of a rendered `role="status"` element that can change faster than it can be spoken, such as a result count
 * while typing. The first text appears at once. Texts that follow within the interval wait, and only the newest
 * of them is shown at its end, so the last one is always spoken.
 */
export class LiveStatus {
  /** What the live region shows now. */
  current = ''
  /** Renders the owner again to show a text that waited. */
  release: (() => void) | undefined
  private waiting: string | undefined
  private timer: ReturnType<typeof setTimeout> | undefined

  /** What to render for the newest text. Changes nothing, so it is safe while rendering. */
  text(newest: string): string {
    return newest && this.timer !== undefined ? this.current : newest
  }

  /** Records the newest text, just before or after it is rendered. An empty one takes effect at once and drops a text that waits. */
  say(newest: string): void {
    if (newest === this.current || !newest) {
      this.current = newest
      this.waiting = undefined
    } else if (this.timer !== undefined) this.waiting = newest
    else this.show(newest)
  }

  /** Forgets everything, for example after the owner was disconnected. */
  clear(): void {
    clearTimeout(this.timer)
    this.timer = this.waiting = undefined
    this.current = ''
  }

  private show(text: string): void {
    this.current = text
    this.timer = setTimeout(() => {
      this.timer = undefined
      const next = this.waiting
      this.waiting = undefined
      if (next !== undefined) this.show(next)
      // Also without a waiting text: the owner may have rendered a newer one that was never reported.
      this.release?.()
    }, liveStatusInterval)
  }
}
