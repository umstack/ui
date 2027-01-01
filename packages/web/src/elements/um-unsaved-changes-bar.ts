import { UnsavedChangesBarController } from '@umstack/core'
import type { UnsavedChangesBarOptions } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/unsaved-changes-bar'

export type { UnsavedChangesBarOptions } from '@umstack/core'

export class UmUnsavedChangesBar extends HTMLElement {
  static observedAttributes = [
    'dirty', 'saving', 'disabled', 'error', 'placement', 'label',
    'message', 'save-label', 'saving-label', 'discard-label', 'hide-discard', 'saved-label', 'failed-label', 'disable-animation',
  ]

  private root: HTMLDivElement | undefined
  private controller: UnsavedChangesBarController | undefined
  private stopI18n: (() => void) | undefined
  private saveHandler: UnsavedChangesBarOptions['onSave']
  private discardHandler: UnsavedChangesBarOptions['onDiscard']

  get dirty() { return this.hasAttribute('dirty') }
  set dirty(value: boolean) { this.toggleAttribute('dirty', value) }
  get onSave() { return this.saveHandler }
  set onSave(fn: UnsavedChangesBarOptions['onSave']) { this.saveHandler = fn; this.controller?.sync() }
  get onDiscard() { return this.discardHandler }
  set onDiscard(fn: UnsavedChangesBarOptions['onDiscard']) { this.discardHandler = fn; this.controller?.sync() }

  connectedCallback() {
    if (!this.root) {
      this.root = document.createElement('div')
      this.root.className = 'unsaved-changes-bar'
      this.append(this.root)
      this.controller = new UnsavedChangesBarController(this.root, () => this.options())
    }
    this.controller!.connect()
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.controller?.sync())
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.controller?.disconnect()
  }
  connectedMoveCallback() {
    // A state-preserving move keeps the open parts and focus.
  }
  attributeChangedCallback() { this.controller?.sync() }

  private options(): UnsavedChangesBarOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    const placement = attr('placement')
    return {
      i18n: getElementI18n(this),
      dirty: this.hasAttribute('dirty'),
      saving: this.hasAttribute('saving'),
      disabled: this.hasAttribute('disabled'),
      error: attr('error'),
      placement: placement === 'top' || placement === 'inline' ? placement : 'bottom',
      label: attr('label'),
      message: attr('message'),
      saveLabel: attr('save-label'),
      savingLabel: attr('saving-label'),
      discardLabel: attr('discard-label'),
      hideDiscard: this.hasAttribute('hide-discard'),
      savedLabel: attr('saved-label'),
      failedLabel: attr('failed-label'),
      disableAnimation: this.hasAttribute('disable-animation'),
      onSave: () => {
        this.dispatchEvent(new CustomEvent('um-save', { bubbles: true, composed: true }))
        return this.saveHandler?.()
      },
      onDiscard: () => {
        this.dispatchEvent(new CustomEvent('um-discard', { bubbles: true, composed: true }))
        this.discardHandler?.()
      },
    }
  }
}
