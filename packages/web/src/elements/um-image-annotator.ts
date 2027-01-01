import '@umstack/core/css/image-annotator'
import {
  accessibilityAttributes,
  arrowHeadPoints,
  connectImageAnnotator,
  ImageAnnotatorState,
  normalizeImageAnnotations,
  syncImageAnnotator,
} from '@umstack/core'
import type {
  AnnotationColorSwatch,
  AnnotationTool,
  ImageAnnotationDocument,
  ImageAnnotatorLabels,
  ImageAnnotatorOptions,
  ImageAnnotatorView,
  ValidationBehavior,
} from '@umstack/core'
import { keepKeyed, parseJson, setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export { annotationsToFile, normalizeImageAnnotations } from '@umstack/core'
export type {
  AnnotationColorSwatch,
  AnnotationTool,
  ImageAnnotationDocument,
  ImageAnnotationItem,
  ImageAnnotatorLabels,
  ImageAnnotatorVariant,
  MediaExportOptions,
  MediaExportResult,
} from '@umstack/core'

function el<Name extends keyof HTMLElementTagNameMap>(name: Name, className: string) {
  const node = document.createElement(name)
  node.className = className
  return node
}

function svgEl<Name extends keyof SVGElementTagNameMap>(name: Name, attrs: Record<string, string> = {}) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name)
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value)
  return node
}

function actionBtn(action: string, tool?: AnnotationTool) {
  const button = el('button', 'image-annotator-button')
  button.type = 'button'
  button.dataset.action = action
  if (tool) button.dataset.tool = tool
  return button
}

function createListItem() {
  const row = el('li', 'image-annotator-list-item')
  const move = el('button', 'image-annotator-item')
  const remove = el('button', 'image-annotator-remove-item')
  move.type = remove.type = 'button'
  remove.textContent = '×'
  row.append(move, remove)
  return row
}

/** Form field for drawing and writing notes on a picture. Emits `um-value-change` with `{ value }`. */
export class UmImageAnnotator extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'default-value', 'src', 'alt', 'accept', 'stroke-width',
    'max-dimension', 'max-size', 'output-type',
    'name', 'label', 'description', 'error-message', 'required', 'disabled', 'readonly',
    'variant', 'radius', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-image-annotator-${++UmImageAnnotator._counter}`
  private _state: ImageAnnotatorState | undefined
  /** Set before the element was connected. */
  private _earlyValue: ImageAnnotationDocument | null | undefined
  private _defaultValue: ImageAnnotationDocument | null | undefined
  private _disconnect: (() => void) | undefined
  private _storedJson: { json: string | null; value: ImageAnnotationDocument | null } | undefined
  private _labelOverrides: Partial<ImageAnnotatorLabels> | undefined
  private _colors: readonly AnnotationColorSwatch[] | undefined
  private _stopI18n: (() => void) | undefined

  private readonly _root = el('div', 'image-annotator')
  private readonly _label = el('label', 'image-annotator-label')
  private readonly _toolbar = el('div', 'image-annotator-toolbar')
  private readonly _choose = actionBtn('choose')
  private readonly _pen = actionBtn('tool', 'pen')
  private readonly _arrow = actionBtn('tool', 'arrow')
  private readonly _rect = actionBtn('tool', 'rect')
  private readonly _text = actionBtn('tool', 'text')
  private readonly _colorsBox = el('div', 'image-annotator-colors')
  private readonly _addShape = actionBtn('add-shape')
  private readonly _undo = actionBtn('undo')
  private readonly _redo = actionBtn('redo')
  private readonly _clear = actionBtn('clear')
  private readonly _stage = el('div', 'image-annotator-stage')
  private readonly _picture = el('img', 'image-annotator-picture')
  private readonly _svg = svgEl('svg', {
    class: 'image-annotator-svg',
    role: 'img',
  })
  private readonly _itemsGroup = svgEl('g', { class: 'image-annotator-items' })
  private readonly _liveGroup = svgEl('g', { class: 'image-annotator-live-group' })
  private readonly _livePath = svgEl('path', {
    class: 'image-annotator-live',
    fill: 'none',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  })
  private readonly _empty = el('p', 'image-annotator-empty')
  private readonly _noteLabel = el('label', 'image-annotator-note-label')
  private readonly _noteInput = el('input', 'image-annotator-note-input')
  private readonly _addNote = actionBtn('add-note')
  private readonly _list = el('ul', 'image-annotator-list')
  private readonly _file = el('input', 'image-annotator-file')
  private readonly _help = el('p', 'image-annotator-description')
  private readonly _error = el('p', 'image-annotator-error')
  private readonly _status = el('p', 'image-annotator-status')

  connectedCallback() {
    if (!this._state) {
      this._state = new ImageAnnotatorState(this._baseId, this._options())
      if (this._earlyValue !== undefined) this._state.setValue(this._earlyValue)
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectImageAnnotator(this._root, this._state, {
      onValueChange: value => {
        this.dispatchEvent(new CustomEvent('um-value-change', { detail: { value }, bubbles: true, composed: true }))
      },
      render: () => this._render(),
    })
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._render())
  }

  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    this._disconnect?.()
    this._disconnect = undefined
  }

  attributeChangedCallback(_name: string, previous: string | null, next: string | null) {
    if (!this._state || previous === next) return
    this._render()
  }

  get value(): ImageAnnotationDocument | null { return this._state ? this._state.value : this._earlyValue ?? this._defaultValue ?? this._storedDefault() ?? null }
  set value(value: ImageAnnotationDocument | null) {
    if (this._state) this._state.setValue(value)
    else this._earlyValue = value
    this._render()
  }

  /** Value of an untouched field and after a form reset. Set it before the element is connected. */
  get defaultValue(): ImageAnnotationDocument | null { return this._defaultValue ?? this._storedDefault() ?? null }
  set defaultValue(value: ImageAnnotationDocument | null) {
    this._defaultValue = value
    this._render()
  }

  get labels(): Partial<ImageAnnotatorLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<ImageAnnotatorLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  get colors(): readonly AnnotationColorSwatch[] | undefined { return this._colors }
  set colors(colors: readonly AnnotationColorSwatch[] | undefined) {
    this._colors = colors
    this._render()
  }

  checkValidity() { return this._file.checkValidity() }
  reportValidity() { return this._file.reportValidity() }
  override focus(options?: FocusOptions) { this._noteInput.focus(options) }

  /** A stored value as JSON in the `default-value` attribute. */
  private _storedDefault(): ImageAnnotationDocument | null {
    const json = this.getAttribute('default-value')
    if (json !== this._storedJson?.json) this._storedJson = { json, value: normalizeImageAnnotations(parseJson(json)) }
    return this._storedJson?.value ?? null
  }

  private _num(name: string): number | undefined {
    const raw = this.getAttribute(name)
    if (raw === null || raw === '') return undefined
    const parsed = Number(raw)
    return Number.isFinite(parsed) ? parsed : undefined
  }

  private _options(): ImageAnnotatorOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    return {
      defaultValue: this._defaultValue ?? this._storedDefault(),
      src: text('src'),
      alt: text('alt'),
      accept: text('accept'),
      colors: this._colors,
      strokeWidth: this._num('stroke-width'),
      maxDimension: this._num('max-dimension'),
      maxSize: this._num('max-size'),
      outputType: text('output-type') as ImageAnnotatorOptions['outputType'],
      labels: this._labelOverrides,
      i18n: getElementI18n(this),
      required: this.hasAttribute('required'),
      disabled: this.hasAttribute('disabled'),
      readOnly: this.hasAttribute('readonly'),
      label: text('label'),
      ariaLabel: text('aria-label'),
      ariaLabelledby: text('aria-labelledby'),
      ariaDescribedby: text('aria-describedby'),
      description: text('description'),
      errorMessage: text('error-message'),
      validationBehavior: text('validation-behavior') as ValidationBehavior | undefined,
    }
  }

  private _build() {
    const { _baseId: id, _root: root, _label: label, _noteLabel: noteLabel, _noteInput: noteInput } = this
    root.setAttribute('role', 'group')
    label.id = `${id}-label`
    label.htmlFor = this._file.id = `${id}-file`
    noteLabel.htmlFor = noteInput.id = `${id}-note`

    const tools = el('div', 'image-annotator-tools')
    tools.append(this._choose, this._pen, this._arrow, this._rect, this._text, this._addShape)
    this._colorsBox.setAttribute('role', 'group')
    const history = el('div', 'image-annotator-history')
    history.append(this._undo, this._redo, this._clear)
    this._toolbar.append(tools, this._colorsBox, history)

    this._picture.draggable = false
    this._svg.append(this._itemsGroup, this._livePath, this._liveGroup)
    this._stage.append(this._picture, this._svg, this._empty)

    noteInput.type = 'text'
    noteInput.maxLength = 140
    const noteRow = el('div', 'image-annotator-note-row')
    noteRow.append(noteInput, this._addNote)

    this._file.type = 'file'
    this._help.id = `${id}-description`
    this._error.id = `${id}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._status.setAttribute('role', 'status')

    root.append(
      label,
      this._toolbar,
      this._stage,
      noteLabel,
      noteRow,
      this._list,
      this._file,
      this._help,
      this._error,
      this._status,
    )
    this.replaceChildren(root)
  }

  private _render() {
    if (!this._state) return
    const options = this._options()
    this._state.sync(options)
    const view = this._state.view
    const { _root: root, _noteInput: noteInput } = this

    setData(root, 'variant', this.getAttribute('variant') || 'flat')
    setData(root, 'radius', this.getAttribute('radius'))
    setData(root, 'disabled', options.disabled ? 'true' : null)
    setData(root, 'readonly', options.readOnly ? 'true' : null)
    setData(root, 'required', options.required ? 'true' : null)
    setData(root, 'invalid', view.error ? 'true' : null)
    setAttr(root, 'aria-label', view.groupLabel ?? null)
    setAttr(root, 'aria-labelledby', view.groupLabelledby ?? null)

    this._fill(this._label, options.label)
    this._choose.textContent = view.labels.chooseImage
    this._choose.disabled = view.locked

    for (const [btn, text, tool] of [
      [this._pen, view.labels.toolPen, 'pen'],
      [this._arrow, view.labels.toolArrow, 'arrow'],
      [this._rect, view.labels.toolRect, 'rect'],
      [this._text, view.labels.toolText, 'text'],
    ] as const) {
      btn.textContent = text
      btn.disabled = view.locked
      btn.setAttribute('aria-pressed', view.tool === tool ? 'true' : 'false')
    }

    this._colorsBox.setAttribute('aria-label', view.labels.colorGroup)
    // Kept by key: a new button would lose the focus of the pressed one.
    keepKeyed(this._colorsBox, view.colors, swatch => swatch.value, () => {
      const btn = el('button', 'image-annotator-color')
      btn.type = 'button'
      return btn
    }, (btn, swatch) => {
      btn.dataset.color = swatch.value
      btn.setAttribute('aria-label', swatch.label)
      btn.setAttribute('aria-pressed', view.color === swatch.value ? 'true' : 'false')
      btn.disabled = view.locked
    })
    this._addShape.textContent = view.labels.addShape
    this._addShape.hidden = !view.canAddShape

    for (const [btn, text, enabled] of [
      [this._undo, view.labels.undo, view.canUndo],
      [this._redo, view.labels.redo, view.canRedo],
      [this._clear, view.labels.clear, view.canClear],
    ] as const) {
      btn.textContent = text
      btn.disabled = view.locked
      setAttr(btn, 'aria-disabled', enabled ? null : 'true')
    }

    this._picture.hidden = !view.hasImage
    this._picture.alt = view.alt
    // Before `src`, which starts the request.
    setAttr(this._picture, 'crossorigin', view.crossOrigin ?? null)
    setAttr(this._picture, 'src', view.src || null)
    this._empty.hidden = view.hasImage
    this._empty.textContent = view.labels.emptyImage
    this._svg.setAttribute('viewBox', view.viewBox)
    this._svg.setAttribute('aria-label', view.drawingLabel)
    this._livePath.setAttribute('stroke', view.color)
    this._livePath.setAttribute('stroke-width', String(view.strokeWidth))
    this._renderSvg(view)

    this._noteLabel.textContent = view.labels.noteLabel
    noteInput.placeholder = view.labels.notePlaceholder
    noteInput.disabled = !!options.disabled
    noteInput.readOnly = !!options.readOnly
    this._addNote.textContent = view.labels.addNote
    this._addNote.disabled = view.locked
    setAttr(this._addNote, 'aria-disabled', view.canDraw ? null : 'true')

    this._list.hidden = view.items.length === 0
    keepKeyed(this._list, view.items, item => item.id, createListItem, (li, item) => {
      const [move, remove] = li.children as unknown as [HTMLButtonElement, HTMLButtonElement]
      move.dataset.itemId = remove.dataset.itemId = item.id
      move.disabled = remove.disabled = view.locked
      move.textContent = item.label
      move.setAttribute('aria-label', view.labels.moveItem(item.label))
      remove.setAttribute('aria-label', view.labels.removeItem(item.label))
    })

    setData(this._file, 'name', this.getAttribute('name'))
    setAttr(this._file, 'aria-label', view.groupLabel ?? null)
    setAttr(this._file, 'aria-labelledby', view.groupLabelledby ?? null)
    setAttr(this._file, 'aria-required', view.behavior === 'aria' && view.inputRequired ? 'true' : null)
    setAttr(this._file, 'aria-describedby', view.describedBy ?? null)
    setAttr(this._file, 'aria-invalid', view.error ? 'true' : null)
    this._file.accept = view.accept
    this._file.disabled = !!options.disabled

    this._fill(this._help, options.description)
    this._fill(this._error, view.error)
    if (this._status.textContent !== view.status) this._status.textContent = view.status
    syncImageAnnotator(root, view)
  }

  private _renderSvg(view: ImageAnnotatorView) {
    const nodes: SVGElement[] = []
    for (const item of view.items) {
      if (item.kind === 'path') {
        nodes.push(svgEl('path', {
          d: item.path,
          fill: 'none',
          stroke: item.color,
          'stroke-width': String(item.strokeWidth),
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        }))
      } else if (item.kind === 'arrow') {
        nodes.push(
          svgEl('line', {
            x1: String(item.x1),
            y1: String(item.y1),
            x2: String(item.x2),
            y2: String(item.y2),
            stroke: item.color,
            'stroke-width': String(item.strokeWidth),
            'stroke-linecap': 'round',
          }),
          svgEl('polygon', {
            points: arrowHeadPoints(item.x1, item.y1, item.x2, item.y2),
            fill: item.color,
          }),
        )
      } else if (item.kind === 'rect') {
        nodes.push(svgEl('rect', {
          x: String(item.x),
          y: String(item.y),
          width: String(item.width),
          height: String(item.height),
          fill: 'none',
          stroke: item.color,
          'stroke-width': String(item.strokeWidth),
        }))
      } else if (item.kind === 'text') {
        const text = svgEl('text', {
          fill: item.color,
          'font-size': String(item.fontSize),
          'font-weight': '600',
        })
        text.append(...item.lines.map(line => {
          const span = svgEl('tspan', { x: String(line.x), y: String(line.y) })
          span.textContent = line.text
          return span
        }))
        nodes.push(text)
      }
    }
    this._itemsGroup.replaceChildren(...nodes)

    const liveNodes: SVGElement[] = []
    if (view.liveShape?.kind === 'arrow') {
      liveNodes.push(
        svgEl('line', {
          x1: String(view.liveShape.x1),
          y1: String(view.liveShape.y1),
          x2: String(view.liveShape.x2),
          y2: String(view.liveShape.y2),
          stroke: view.color,
          'stroke-width': String(view.strokeWidth),
          'stroke-dasharray': '6 4',
        }),
      )
    } else if (view.liveShape?.kind === 'rect') {
      liveNodes.push(
        svgEl('rect', {
          x: String(view.liveShape.x),
          y: String(view.liveShape.y),
          width: String(view.liveShape.width),
          height: String(view.liveShape.height),
          fill: 'none',
          stroke: view.color,
          'stroke-width': String(view.strokeWidth),
          'stroke-dasharray': '6 4',
        }),
      )
    }
    this._liveGroup.replaceChildren(...liveNodes)
  }

  private _fill(node: HTMLElement, text = '') {
    if (node.textContent !== text) node.textContent = text
    node.hidden = !text
  }
}
