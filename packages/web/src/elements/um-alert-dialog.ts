import '@umstack/core/css/alert-dialog'
import { UmDialogBase } from './dialog.js'

export class UmAlertDialog extends UmDialogBase {
  protected override get kind(): 'alert-dialog' { return 'alert-dialog' }
}

export class UmAlertDialogHeader extends HTMLElement {
  connectedCallback() {
    this.classList.add('alert-dialog-header')
  }
}

export class UmAlertDialogHeading extends HTMLElement {
  connectedCallback() {
    this.classList.add('alert-dialog-heading')
    // The other adapters render an h2. An author's own heading inside needs no second one around it.
    if (!this.hasAttribute('role') && !this.querySelector('h1, h2, h3, h4, h5, h6')) {
      this.setAttribute('role', 'heading')
      this.setAttribute('aria-level', '2')
    }
    const alertDialog = this.closest('um-alert-dialog') as UmAlertDialog | null
    if (!this.id && alertDialog?.headingId) {
      this.id = alertDialog.headingId
    }
  }
}

export class UmAlertDialogBody extends HTMLElement {
  connectedCallback() {
    this.classList.add('alert-dialog-body')
    const alertDialog = this.closest('um-alert-dialog') as UmAlertDialog | null
    if (!this.id && alertDialog?.bodyId) {
      this.id = alertDialog.bodyId
    }
  }
}

export class UmAlertDialogFooter extends HTMLElement {
  connectedCallback() {
    this.classList.add('alert-dialog-footer')
  }
}

export class UmAlertDialogIcon extends HTMLElement {
  static observedAttributes = ['status']

  connectedCallback() {
    this._render()
  }

  attributeChangedCallback() {
    if (this.isConnected) this._render()
  }

  private _render() {
    this.classList.add('alert-dialog-icon')
    this.dataset.status = this.getAttribute('status') || 'default'
    this.setAttribute('aria-hidden', 'true')
  }
}
