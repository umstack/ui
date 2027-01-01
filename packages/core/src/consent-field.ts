import { mergeAriaIds } from './a11y.js'
import { connectFieldRender, fieldRendered } from './field-edit.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import type { ValidationBehavior } from './types.js'

export interface ConsentRecord {
  agreed: boolean
  version: string
  hash: string
}

export interface ConsentFieldLabels {
  versionPrefix: string
  required: string
  textUpdated: string
}

export interface ConsentFieldOptions {
  /** Exact consent text the person agrees to. Its SHA-256 hash is computed and submitted when agreed. */
  text: string
  /** Version identifier of the consent text (e.g. `"2026-09-v1"`). */
  version: string
  /** Form field name for the checkbox (defaults to `"consent"`). */
  name?: string
  /** Form field name for the version hidden input (defaults to `${name}Version`). */
  versionName?: string
  /** Form field name for the SHA-256 hash hidden input (defaults to `${name}Hash`). */
  hashName?: string
  /** Checkbox value submitted when agreed (defaults to `"agreed"`). */
  value?: string
  /** Consent is required by default. */
  required?: boolean
  disabled?: boolean
  readOnly?: boolean
  labels?: Partial<ConsentFieldLabels>
  /** Texts of the page's locale provider. `labels` and the text props win over it. */
  i18n?: I18nContextValue
  ariaLabel?: string
  ariaLabelledby?: string
  ariaDescribedby?: string
  description?: string
  errorMessage?: string
  validationBehavior?: ValidationBehavior
}

export interface ConsentFieldView {
  agreed: boolean
  text: string
  version: string
  hash: string
  versionLabel: string
  checkboxName: string
  checkboxValue: string
  versionName: string
  hashName: string
  /** Ids for the checkbox name. The text itself is always part of it: it is what the person agrees to. */
  labelledBy: string
  inputLabel: string | undefined
  describedBy: string | undefined
  required: boolean
  error: string
  customValidity: string
  behavior: ValidationBehavior
  locked: boolean
  status: string
}

const consentFieldLabels = /* @__PURE__ */ labelTable<ConsentFieldLabels>(({ t }) => ({
  versionPrefix: t('consentField.versionPrefix', 'Version'),
  required: t('consentField.required', 'Select the checkbox to agree and continue.'),
  textUpdated: t('consentField.textUpdated', 'The consent text changed. Please review and agree again.'),
}))

// Pure synchronous FIPS 180-4 SHA-256 over UTF-8 text so consent hashes work in SSR and plain HTML forms.
const K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
] as const

function rotr(value: number, bits: number): number {
  return (value >>> bits) | (value << (32 - bits))
}

/** Computes the lowercase SHA-256 hex digest of a UTF-8 string. */
export function hashConsentText(text: string): string {
  const bytes = new TextEncoder().encode(text)
  const bitLen = bytes.length * 8
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64
  const padded = new Uint8Array(paddedLen)
  padded.set(bytes)
  padded[bytes.length] = 0x80
  const view = new DataView(padded.buffer)
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false)
  view.setUint32(paddedLen - 4, bitLen >>> 0, false)

  let h0 = 0x6a09e667
  let h1 = 0xbb67ae85
  let h2 = 0x3c6ef372
  let h3 = 0xa54ff53a
  let h4 = 0x510e527f
  let h5 = 0x9b05688c
  let h6 = 0x1f83d9ab
  let h7 = 0x5be0cd19

  const w = new Uint32Array(64)
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false)
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15]!, 7) ^ rotr(w[i - 15]!, 18) ^ (w[i - 15]! >>> 3)
      const s1 = rotr(w[i - 2]!, 17) ^ rotr(w[i - 2]!, 19) ^ (w[i - 2]! >>> 10)
      w[i] = (w[i - 16]! + s0 + w[i - 7]! + s1) >>> 0
    }

    let a = h0; let b = h1; let c = h2; let d = h3
    let e = h4; let f = h5; let g = h6; let h = h7
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)
      const ch = (e & f) ^ (~e & g)
      const temp1 = (h + S1 + ch + K[i]! + w[i]!) >>> 0
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)
      const maj = (a & b) ^ (a & c) ^ (b & c)
      const temp2 = (S0 + maj) >>> 0

      h = g; g = f; f = e; e = (d + temp1) >>> 0
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7].map(n => n.toString(16).padStart(8, '0')).join('')
}

/**
 * Consent field state that records version and SHA-256 hash of the agreed text.
 * By design, consent is NEVER ticked in advance and automatically unticks if the text or version changes.
 */
export class ConsentFieldState {
  noValidate = false
  private options: ConsentFieldOptions
  private readonly id: string
  // Invariant: always starts false (never ticked in advance).
  private agreed = false
  private lastVersion: string
  private lastText: string
  private hash: string
  private withdrawn = false
  private status = ''
  private touched = false

  constructor(id: string, options: ConsentFieldOptions) {
    this.id = id
    this.options = options
    this.lastVersion = options.version
    this.lastText = options.text
    this.hash = hashConsentText(options.text)
  }

  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get labels(): ConsentFieldLabels { return consentFieldLabels(this.options.labels, this.options.i18n) }

  get record(): ConsentRecord {
    return {
      agreed: this.agreed,
      version: this.options.version,
      hash: this.hash,
    }
  }

  sync(options: ConsentFieldOptions): void {
    this.options = options
    const { text, version } = options
    if (text === this.lastText && version === this.lastVersion) return
    if (text !== this.lastText) this.hash = hashConsentText(text)
    this.lastText = text
    this.lastVersion = version
    if (!this.agreed) return
    this.agreed = false
    this.withdrawn = true
    this.status = this.labels.textUpdated
  }

  /** The record to report after a changed text took the consent back. Returned once. */
  takeWithdrawal(): ConsentRecord | undefined {
    if (!this.withdrawn) return
    this.withdrawn = false
    return this.record
  }

  toggle(checked: boolean): { changed: boolean; record: ConsentRecord } {
    if (this.locked || this.agreed === checked) {
      return { changed: false, record: this.record }
    }
    this.agreed = checked
    this.withdrawn = false
    this.status = ''
    return { changed: true, record: this.record }
  }

  showValidation(): void {
    this.touched = true
  }

  reset(): void {
    this.agreed = this.withdrawn = false
    this.status = ''
    this.touched = false
  }

  get view(): ConsentFieldView {
    const {
      text, version, name = 'consent', versionName, hashName, value = 'agreed',
      required = true, ariaLabel, ariaLabelledby, ariaDescribedby, description, errorMessage,
    } = this.options
    const labels = this.labels
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const missing = required && !this.locked && !this.agreed ? labels.required : ''
    const error = errorMessage || (this.touched || behavior === 'aria' ? missing : '')
    const customValidity = behavior === 'native' ? missing : ''

    return {
      agreed: this.agreed,
      text,
      version,
      hash: this.hash,
      versionLabel: `${labels.versionPrefix} ${version}`,
      checkboxName: name,
      checkboxValue: value,
      versionName: versionName || `${name}Version`,
      hashName: hashName || `${name}Hash`,
      labelledBy: mergeAriaIds(
        ariaLabelledby ?? (ariaLabel ? `${this.id}-input` : undefined),
        `${this.id}-text`,
      )!,
      inputLabel: ariaLabel,
      required: required && !this.locked,
      describedBy: mergeAriaIds(
        ariaDescribedby,
        `${this.id}-meta`,
        description ? `${this.id}-description` : undefined,
        error ? `${this.id}-error` : undefined,
      ),
      error,
      customValidity,
      behavior,
      locked: this.locked,
      status: this.status,
    }
  }
}

let pendingClicks: WeakSet<HTMLElement> | undefined

export function syncConsentField(root: HTMLElement, view: ConsentFieldView): void {
  const input = root.querySelector<HTMLInputElement>('.consent-field-input')
  if (input) {
    if (!pendingClicks?.has(root) && input.checked !== view.agreed) input.checked = view.agreed
    input.setCustomValidity(view.customValidity)
  }
  fieldRendered(root)
}

export interface ConsentFieldBinding {
  onConsentChange(record: ConsentRecord): void
  render(): void
}

export function connectConsentField(
  root: HTMLElement,
  state: ConsentFieldState,
  binding: ConsentFieldBinding,
): () => void {
  const events = new AbortController()
  const { signal } = events

  const finish = (change?: { changed: boolean; record: ConsentRecord }) => {
    syncConsentField(root, state.view)
    if (change?.changed) binding.onConsentChange(change.record)
    binding.render()
  }

  let reporting = false
  // The text changes while a framework renders, so the owner is told right after that.
  connectFieldRender(root, signal, () => {
    if (reporting) return
    reporting = true
    queueMicrotask(() => {
      reporting = false
      if (signal.aborted) return
      const record = state.takeWithdrawal()
      if (record) finish({ changed: true, record })
    })
  })

  root.addEventListener('click', event => {
    const input = event.target instanceof HTMLInputElement && event.target.classList.contains('consent-field-input')
      ? event.target
      : null
    if (!input) return
    if (state.view.locked) {
      event.preventDefault()
      return
    }
    ;(pendingClicks ??= new WeakSet()).add(root)
    queueMicrotask(() => pendingClicks?.delete(root))
  }, { signal })

  root.addEventListener('change', event => {
    const target = event.target
    if (!(target instanceof HTMLInputElement) || !target.classList.contains('consent-field-input')) return
    pendingClicks?.delete(root)
    finish(state.toggle(target.checked))
  }, { signal })

  connectFieldLifecycle(root, signal, {
    leave: () => {
      state.showValidation()
      finish()
    },
    invalid: () => {
      state.showValidation()
      finish()
    },
    reset: () => {
      state.reset()
      finish()
    },
    noValidateChange: noValidate => {
      if (state.noValidate === noValidate) return
      state.noValidate = noValidate
      finish()
    },
  })

  syncConsentField(root, state.view)
  return () => events.abort()
}
