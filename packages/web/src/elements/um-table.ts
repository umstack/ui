import { accessibilityAttributes, syncAriaAttributes } from '@umstack/core'
import '@umstack/core/css/table'

/**
 * Custom-element wrappers sit between native table parts (`table > um-table-header > thead`).
 * As ordinary inline boxes they make the browser generate anonymous table boxes, so header
 * and body cells stop sharing columns; `display: contents` removes the wrapper box itself.
 */
function removeWrapperBox(el: HTMLElement) {
  el.style.display = 'contents'
}

export class UmTable extends HTMLElement {
  static observedAttributes = [...accessibilityAttributes, 'striped', 'compact', 'sticky-header', 'layout']

  private _root: HTMLDivElement | null = null
  private _table: HTMLTableElement | null = null

  connectedCallback() {
    // Moving an upgraded table reconnects it; its native structure already exists.
    if (this._root) return
    this._buildDom()
    syncAriaAttributes(this, this._table)
  }

  attributeChangedCallback(_name: string, oldValue: string | null, newValue: string | null) {
    if (oldValue === newValue || !this.isConnected || !this._root) return
    this._patch()
    syncAriaAttributes(this, this._table)
  }

  private _buildDom() {
    const root = document.createElement('div')
    root.className = 'table-root'

    const wrapper = document.createElement('div')
    wrapper.className = 'table-wrapper'

    const table = document.createElement('table')
    table.className = 'table'

    const childNodes = Array.from(this.childNodes).filter(
      (n) => !(n instanceof HTMLElement && n.classList.contains('table-root'))
    )
    // The footer is a sibling of the scroll wrapper, never a part of the native table.
    const footers: Node[] = []
    for (const child of childNodes) {
      if (child instanceof HTMLElement && child.localName === 'um-table-footer') footers.push(child)
      else table.appendChild(child)
    }

    wrapper.appendChild(table)
    root.append(wrapper, ...footers)

    this._root = root
    this._table = table
    this.replaceChildren(root)
    this._patch()
  }

  private _patch() {
    const root = this._root!
    const table = this._table!

    if (this.hasAttribute('striped')) { root.dataset.striped = 'true' } else { delete root.dataset.striped }
    if (this.hasAttribute('compact')) { root.dataset.compact = 'true' } else { delete root.dataset.compact }
    if (this.hasAttribute('sticky-header')) { root.dataset.stickyHeader = 'true' } else { delete root.dataset.stickyHeader }

    const layout = this.getAttribute('layout')
    if (layout) { table.dataset.layout = layout } else { delete table.dataset.layout }
  }
}

export class UmTableHeader extends HTMLElement {
  private _built = false

  connectedCallback() {
    if (this._built) return
    this._built = true
    removeWrapperBox(this)
    const el = document.createElement('thead')
    el.className = 'table-header'
    for (const child of Array.from(this.childNodes)) {
      el.appendChild(child)
    }
    this.replaceChildren(el)
  }
}

export class UmTableColumn extends HTMLElement {
  static observedAttributes = ['pinned', 'sortable', 'sort-button', 'sort-direction', 'width']

  private _el: HTMLTableCellElement | null = null
  private _sortButton: HTMLButtonElement | null = null
  private _onSortClick = () => {
    const direction: 'asc' | 'desc' = this.getAttribute('sort-direction') === 'asc' ? 'desc' : 'asc'
    this.dispatchEvent(new CustomEvent('um-sort', {
      detail: { direction },
      bubbles: true,
      composed: true,
    }))
  }

  connectedCallback() {
    if (this._el) return
    this._buildDom()
  }

  attributeChangedCallback() {
    if (!this.isConnected || !this._el) return
    this._patch()
  }

  private _buildDom() {
    removeWrapperBox(this)
    const el = document.createElement('th')
    el.className = 'table-column-header'
    el.scope = 'col'

    for (const child of Array.from(this.childNodes)) {
      el.appendChild(child)
    }

    this._el = el
    this.replaceChildren(el)
    this._patch()
  }

  private _patch() {
    const el = this._el!

    const pinned = this.getAttribute('pinned')
    if (pinned) { el.dataset.pinned = pinned } else { delete el.dataset.pinned }

    const sortable = this.hasAttribute('sortable')
    if (sortable) { el.dataset.sortable = '' } else { delete el.dataset.sortable }

    const sortDirection = this.getAttribute('sort-direction')
    if (sortDirection) { el.dataset.sortDirection = sortDirection } else { delete el.dataset.sortDirection }

    // Matches React Aria column headers: sorted columns announce their direction, other sortable columns "none".
    const ariaSort = sortDirection === 'asc' ? 'ascending' : sortDirection === 'desc' ? 'descending'
      : sortable ? 'none' : null
    if (ariaSort) { el.setAttribute('aria-sort', ariaSort) } else { el.removeAttribute('aria-sort') }

    const wantSortButton = sortable && this.hasAttribute('sort-button')
    if (wantSortButton) {
      if (!this._sortButton && !el.querySelector('button')) {
        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'table-sort-button'
        button.addEventListener('click', this._onSortClick)
        while (el.firstChild) button.appendChild(el.firstChild)
        el.appendChild(button)
        this._sortButton = button
      }
    } else if (this._sortButton) {
      const button = this._sortButton
      this._sortButton = null
      while (button.firstChild) el.insertBefore(button.firstChild, button)
      button.remove()
    }

    const width = this.getAttribute('width')
    if (width) { el.style.width = width } else { el.style.removeProperty('width') }
  }
}

export class UmTableBody extends HTMLElement {
  private _built = false

  connectedCallback() {
    if (this._built) return
    this._built = true
    removeWrapperBox(this)
    const el = document.createElement('tbody')
    el.className = 'table-body'

    const children = Array.from(this.childNodes)
    const hasContent = children.some(
      (n) => n.nodeType === Node.ELEMENT_NODE || (n.nodeType === Node.TEXT_NODE && n.textContent?.trim())
    )

    if (hasContent) {
      for (const child of children) {
        el.appendChild(child)
      }
    } else {
      const emptyContent = this.getAttribute('empty-content')
      if (emptyContent) {
        const tr = document.createElement('tr')
        tr.className = 'table-row table-empty-row'
        const td = document.createElement('td')
        td.className = 'table-cell table-empty'
        const colSpan = this.getAttribute('col-span')
        if (colSpan) td.colSpan = parseInt(colSpan, 10)
        td.textContent = emptyContent
        tr.appendChild(td)
        el.appendChild(tr)
      }
    }

    this.replaceChildren(el)
  }
}

export class UmTableRow extends HTMLElement {
  static observedAttributes = ['selected', 'disabled']

  private _el: HTMLTableRowElement | null = null

  connectedCallback() {
    if (this._el) return
    this._buildDom()
  }

  attributeChangedCallback() {
    if (!this.isConnected || !this._el) return
    this._patch()
  }

  private _buildDom() {
    removeWrapperBox(this)
    const el = document.createElement('tr')
    el.className = 'table-row'

    while (this.firstChild) el.appendChild(this.firstChild)

    this._el = el
    this.appendChild(el)
    if (this.hasAttribute('selected') || this.hasAttribute('disabled')) this._patch()
  }

  private _patch() {
    const el = this._el!

    if (this.hasAttribute('selected')) { el.dataset.selected = 'true' } else { delete el.dataset.selected }
    if (this.hasAttribute('disabled')) { el.dataset.disabled = 'true' } else { delete el.dataset.disabled }
  }
}

export class UmTableCell extends HTMLElement {
  static observedAttributes = ['pinned', 'col-span']

  private _el: HTMLTableCellElement | null = null

  connectedCallback() {
    if (this._el) return
    this._buildDom()
  }

  attributeChangedCallback() {
    if (!this.isConnected || !this._el) return
    this._patch()
  }

  private _buildDom() {
    removeWrapperBox(this)
    const el = document.createElement('td')
    el.className = 'table-cell'

    while (this.firstChild) el.appendChild(this.firstChild)

    this._el = el
    this.appendChild(el)
    if (this.hasAttribute('pinned') || this.hasAttribute('col-span')) this._patch()
  }

  private _patch() {
    const el = this._el!

    const pinned = this.getAttribute('pinned')
    if (pinned) { el.dataset.pinned = pinned } else { delete el.dataset.pinned }

    const colSpan = this.getAttribute('col-span')
    if (colSpan) { el.colSpan = parseInt(colSpan, 10) } else { el.removeAttribute('colspan') }
  }
}

export class UmTableFooter extends HTMLElement {
  private _built = false

  connectedCallback() {
    if (this._built) return
    this._built = true
    const el = document.createElement('div')
    el.className = 'table-footer'
    for (const child of Array.from(this.childNodes)) {
      el.appendChild(child)
    }
    this.replaceChildren(el)
  }
}
