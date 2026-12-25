import '@umstack/core/css/typography'
import {
  normalizeHeadingLevel,
  normalizeTextElement,
  resolveHeadingSize,
  typographySizes,
  typographyStyle,
  type TypographySize,
} from '@umstack/core'

export type {
  HeadingLevel,
  HeadingOptions,
  TextElement,
  TextOptions,
  TypographyAlign,
  TypographySize,
  TypographyTone,
  TypographyWeight,
  TypographyWrap,
} from '@umstack/core'

const SIZES = new Set<string>(typographySizes)
const WEIGHTS = new Set(['regular', 'medium', 'semibold', 'bold'])
const TONES = new Set(['default', 'muted', 'primary', 'secondary', 'success', 'warning', 'danger'])
const ALIGNS = new Set(['start', 'center', 'end'])
const WRAPS = new Set(['normal', 'balance', 'pretty', 'nowrap'])

function applyTypographyAttrs(host: HTMLElement, target: HTMLElement, resolvedSize: TypographySize) {
  target.dataset.size = resolvedSize
  const weight = host.getAttribute('weight')
  if (weight && WEIGHTS.has(weight)) target.dataset.weight = weight
  else delete target.dataset.weight

  const tone = host.getAttribute('tone')
  if (tone && TONES.has(tone) && tone !== 'default') target.dataset.tone = tone
  else delete target.dataset.tone

  const align = host.getAttribute('align')
  if (align && ALIGNS.has(align)) target.dataset.align = align
  else delete target.dataset.align

  const wrap = host.getAttribute('wrap')
  if (wrap && WRAPS.has(wrap)) target.dataset.wrap = wrap
  else delete target.dataset.wrap

  if (host.hasAttribute('truncate')) target.dataset.truncate = ''
  else delete target.dataset.truncate

  const clampRaw = host.getAttribute('clamp')
  const clamp = clampRaw !== null && clampRaw.trim() !== '' ? Number(clampRaw) : undefined
  const styles = typographyStyle({ clamp })
  if (styles['--typography-clamp'] !== undefined) {
    target.dataset.clamp = ''
    target.style.setProperty('--typography-clamp', styles['--typography-clamp'])
  } else {
    delete target.dataset.clamp
    target.style.removeProperty('--typography-clamp')
  }
}

abstract class UmTypographyBase extends HTMLElement {
  protected root: HTMLElement | undefined
  private mutationObserver: MutationObserver | undefined
  protected abstract desiredTag(): string
  protected abstract readonly rootClassName: string
  protected abstract resolvedSize(): TypographySize

  connectedCallback() {
    this.ensureRoot()
    this.mutationObserver?.disconnect()
    this.mutationObserver = new MutationObserver(() => this.adopt())
    this.mutationObserver.observe(this, { childList: true })
    this.adopt()
    this.patch()
  }

  disconnectedCallback() {
    this.mutationObserver?.disconnect()
  }

  attributeChangedCallback() {
    if (!this.isConnected) return
    this.ensureRoot()
    this.adopt()
    this.patch()
  }

  private ensureRoot() {
    const tag = this.desiredTag()
    if (this.root && this.root.tagName.toLowerCase() === tag) {
      if (this.root.parentNode !== this) this.append(this.root)
      return
    }
    const next = document.createElement(tag)
    next.className = this.rootClassName
    if (this.root) {
      next.append(...this.root.childNodes)
      this.root.replaceWith(next)
    } else {
      this.append(next)
    }
    this.root = next
  }

  private adopt() {
    if (!this.root) return
    for (const node of [...this.childNodes]) {
      if (node !== this.root) this.root.append(node)
    }
  }

  private patch() {
    if (!this.root) return
    applyTypographyAttrs(this, this.root, this.resolvedSize())
    const field = this.getAttribute('for')
    if (field && this.root.tagName === 'LABEL') this.root.setAttribute('for', field)
    else this.root.removeAttribute('for')
  }
}

export class UmText extends UmTypographyBase {
  static observedAttributes = ['as', 'for', 'size', 'weight', 'tone', 'align', 'truncate', 'clamp', 'wrap']
  protected readonly rootClassName = 'typography-text'

  protected desiredTag(): string {
    return normalizeTextElement(this.getAttribute('as'))
  }

  protected resolvedSize(): TypographySize {
    const size = this.getAttribute('size')
    return size && SIZES.has(size) ? (size as TypographySize) : 'md'
  }
}

export class UmHeading extends UmTypographyBase {
  static observedAttributes = ['level', 'size', 'weight', 'tone', 'align', 'truncate', 'clamp', 'wrap']
  protected readonly rootClassName = 'typography-heading'

  protected desiredTag(): string {
    return `h${normalizeHeadingLevel(this.getAttribute('level'))}`
  }

  protected resolvedSize(): TypographySize {
    const level = normalizeHeadingLevel(this.getAttribute('level'))
    const size = this.getAttribute('size')
    return resolveHeadingSize(level, size && SIZES.has(size) ? (size as TypographySize) : undefined)
  }
}
