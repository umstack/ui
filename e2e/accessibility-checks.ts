import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

/** WCAG 2.2 SC 2.5.8 Target Size (Minimum) threshold in CSS pixels. */
export const MIN_TARGET_PX = 24

/** WCAG 2.1 SC 1.4.12 Text Spacing override stylesheet. */
export const TEXT_SPACING_CSS = `
  * {
    line-height: 1.5 !important;
    letter-spacing: 0.12em !important;
    word-spacing: 0.16em !important;
  }
  p {
    margin-bottom: 2em !important;
  }
`

export interface TargetBox {
  readonly id: string
  readonly tag: string
  readonly label: string
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
  /** Inline links inside a sentence/paragraph are exempt under WCAG 2.5.8. */
  readonly inlineInProse?: boolean
}

export interface TargetViolation {
  readonly id: string
  readonly tag: string
  readonly label: string
  readonly width: number
  readonly height: number
  readonly reason: string
}

export interface ReflowMetrics {
  readonly viewportWidth: number
  readonly viewportHeight: number
  readonly documentScrollWidth: number
  readonly previewScrollWidth: number
  readonly previewClientWidth: number
  readonly previewHeight: number
  readonly topbarHeight: number
  readonly has2dException?: boolean
}

export interface AccessibilityExceptions {
  readonly targetSize: readonly { readonly target: string; readonly reason: string }[]
  readonly reflow: readonly { readonly target: string; readonly reason: string }[]
  readonly textSpacing: readonly { readonly target: string; readonly reason: string }[]
  readonly labelInName: readonly { readonly target: string; readonly reason: string }[]
  readonly dragAlternatives: readonly { readonly target: string; readonly reason: string }[]
  readonly errorMessages: readonly { readonly target: string; readonly reason: string }[]
  readonly headingsAndRegions: readonly { readonly target: string; readonly reason: string }[]
}

export function loadAccessibilityExceptions(
  repoRoot = resolve(import.meta.dirname, '..'),
): AccessibilityExceptions {
  const file = resolve(repoRoot, 'docs/accessibility/exceptions.json')
  return JSON.parse(readFileSync(file, 'utf8')) as AccessibilityExceptions
}

function centerOf(box: TargetBox): { cx: number; cy: number } {
  return { cx: box.x + box.width / 2, cy: box.y + box.height / 2 }
}

/** Distance from a point (px, py) to an axis-aligned rectangle. Zero if inside. */
function distancePointToRect(px: number, py: number, box: TargetBox): number {
  const dx = Math.max(box.x - px, 0, px - (box.x + box.width))
  const dy = Math.max(box.y - py, 0, py - (box.y + box.height))
  return Math.hypot(dx, dy)
}

/**
 * Evaluate WCAG 2.2 SC 2.5.8 target size and 24px spacing rules.
 * A target passes if:
 *  - width >= 24 and height >= 24 (allowing 0.5px subpixel rounding), OR
 *  - inlineInProse is true, OR
 *  - a 24px diameter circle centered on the target intersects no other target's bounding box
 *    and no other undersized target's 24px circle.
 */
export function evaluateTargetBoxes(targets: readonly TargetBox[]): TargetViolation[] {
  const violations: TargetViolation[] = []
  const radius = MIN_TARGET_PX / 2
  const tolerance = 0.5

  for (let i = 0; i < targets.length; i++) {
    const target = targets[i]!
    if (target.inlineInProse) continue
    if (target.width >= MIN_TARGET_PX - tolerance && target.height >= MIN_TARGET_PX - tolerance) {
      continue
    }

    const { cx, cy } = centerOf(target)
    let crowdedBy: TargetBox | undefined

    for (let j = 0; j < targets.length; j++) {
      if (i === j) continue
      const other = targets[j]!
      if (other.inlineInProse) continue

      const distToOtherRect = distancePointToRect(cx, cy, other)
      if (distToOtherRect < radius - tolerance) {
        crowdedBy = other
        break
      }
      const otherSmall = other.width < MIN_TARGET_PX - tolerance || other.height < MIN_TARGET_PX - tolerance
      if (otherSmall) {
        const otherCenter = centerOf(other)
        if (Math.hypot(cx - otherCenter.cx, cy - otherCenter.cy) < MIN_TARGET_PX - tolerance) {
          crowdedBy = other
          break
        }
      }
    }

    if (crowdedBy || target.width < 1 || target.height < 1) {
      violations.push({
        id: target.id,
        tag: target.tag,
        label: target.label,
        width: Math.round(target.width * 10) / 10,
        height: Math.round(target.height * 10) / 10,
        reason: crowdedBy
          ? `Target is ${Math.round(target.width)}×${Math.round(target.height)}px (< ${MIN_TARGET_PX}px) and within ${MIN_TARGET_PX}px spacing of "${crowdedBy.label || crowdedBy.tag}".`
          : `Target has degenerate dimensions (${Math.round(target.width)}×${Math.round(target.height)}px).`,
      })
    }
  }

  return violations
}

/** Evaluate WCAG 2.1 SC 1.4.10 reflow metrics at 320px width / 400% zoom. */
export function evaluateReflowMetrics(metrics: ReflowMetrics): string[] {
  const issues: string[] = []
  if (metrics.documentScrollWidth > metrics.viewportWidth + 1) {
    issues.push(`Document overflows horizontally: scrollWidth=${metrics.documentScrollWidth}px > viewport=${metrics.viewportWidth}px.`)
  }
  if (!metrics.has2dException && metrics.previewScrollWidth > metrics.previewClientWidth + 1) {
    issues.push(`Preview overflows horizontally: scrollWidth=${metrics.previewScrollWidth}px > clientWidth=${metrics.previewClientWidth}px.`)
  }
  if (metrics.previewHeight <= 0) {
    issues.push('Preview rendered with zero height at 320px width.')
  }
  if (metrics.topbarHeight >= metrics.viewportHeight * 0.6) {
    issues.push(`Top bar consumes ${metrics.topbarHeight}px of the ${metrics.viewportHeight}px viewport height at 400% zoom.`)
  }
  return issues
}
