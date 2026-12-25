import '../register.js'
import { smallDisplayContract } from '../../../core/test-support/small-display-contract.js'
import type {
  UmCountUp,
  UmCountdown,
  UmErrorPage,
  UmMeter,
  UmReactionBar,
  UmRelativeTime,
  UmResultPage,
  UmSettingsList,
  UmStatusDot,
  UmWatermark,
} from '../index.js'

function setAttr(el: HTMLElement, name: string, value: string | number | boolean | undefined) {
  if (value === undefined || value === false) el.removeAttribute(name)
  else if (value === true) el.setAttribute(name, '')
  else el.setAttribute(name, String(value))
}

smallDisplayContract('Web', {
  relativeTime(initial) {
    const container = document.createElement('div')
    const el = document.createElement('um-relative-time') as UmRelativeTime
    let current = { ...initial }
    const apply = () => {
      el.value = current.value
      el.now = current.now
      setAttr(el, 'locale', current.locale)
      setAttr(el, 'numeric', current.numeric)
      setAttr(el, 'time-zone', current.timeZone)
      setAttr(el, 'disable-tooltip', current.disableTooltip)
      setAttr(el, 'invalid-label', current.invalidLabel)
    }
    apply()
    container.append(el)
    document.body.append(container)
    return {
      container,
      flush: async () => { await Promise.resolve() },
      update: next => { current = { ...current, ...next }; apply() },
      destroy: () => { container.remove() },
    }
  },
  countdown(initial) {
    const container = document.createElement('div')
    const el = document.createElement('um-countdown') as UmCountdown
    let current = { ...initial }
    const apply = () => {
      el.target = current.target
      el.now = current.now
      el.labels = current.labels
      el.onTick = current.onTick
      el.onComplete = current.onComplete
      setAttr(el, 'locale', current.locale)
      setAttr(el, 'variant', current.variant)
      setAttr(el, 'urgent-threshold-ms', current.urgentThresholdMs)
      setAttr(el, 'paused', current.paused)
    }
    apply()
    container.append(el)
    document.body.append(container)
    return {
      container,
      flush: async () => { await Promise.resolve() },
      update: next => { current = { ...current, ...next }; apply() },
      destroy: () => { container.remove() },
    }
  },
  countUp(initial) {
    const container = document.createElement('div')
    const el = document.createElement('um-count-up') as UmCountUp
    let current = { ...initial }
    const apply = () => {
      el.value = current.value
      el.formatOptions = current.formatOptions
      el.onComplete = current.onComplete
      setAttr(el, 'from', current.from)
      setAttr(el, 'duration', current.duration)
      setAttr(el, 'easing', current.easing)
      setAttr(el, 'locale', current.locale)
      setAttr(el, 'prefix', current.prefix)
      setAttr(el, 'suffix', current.suffix)
      setAttr(el, 'disable-animation', current.disableAnimation)
    }
    apply()
    container.append(el)
    document.body.append(container)
    return {
      container,
      flush: async () => { await Promise.resolve() },
      update: next => { current = { ...current, ...next }; apply() },
      destroy: () => { container.remove() },
    }
  },
  meter(initial) {
    const container = document.createElement('div')
    const el = document.createElement('um-meter') as UmMeter
    let current = { ...initial }
    const apply = () => {
      setAttr(el, 'value', current.value)
      setAttr(el, 'min', current.min)
      setAttr(el, 'max', current.max)
      setAttr(el, 'low', current.low)
      setAttr(el, 'high', current.high)
      setAttr(el, 'optimum', current.optimum)
      setAttr(el, 'label', current.label)
      setAttr(el, 'value-label', current.valueLabel)
      setAttr(el, 'color', current.color)
    }
    apply()
    container.append(el)
    document.body.append(container)
    return {
      container,
      flush: async () => { await Promise.resolve() },
      update: next => { current = { ...current, ...next }; apply() },
      destroy: () => { container.remove() },
    }
  },
  statusDot(initial) {
    const container = document.createElement('div')
    const el = document.createElement('um-status-dot') as UmStatusDot
    let current = { ...initial }
    const apply = () => {
      setAttr(el, 'status', current.status)
      setAttr(el, 'label', current.label)
      setAttr(el, 'size', current.size)
      setAttr(el, 'pulse', current.pulse)
      setAttr(el, 'live', current.live)
    }
    apply()
    container.append(el)
    document.body.append(container)
    return {
      container,
      flush: async () => { await Promise.resolve() },
      update: next => { current = { ...current, ...next }; apply() },
      destroy: () => { container.remove() },
    }
  },
  reactionBar(initial) {
    const container = document.createElement('div')
    const el = document.createElement('um-reaction-bar') as UmReactionBar
    let current = { ...initial }
    const apply = () => {
      el.reactions = current.reactions
      el.defaultReactions = current.defaultReactions
      el.availableReactions = current.availableReactions
      el.labels = current.labels
      el.onToggle = current.onToggle
      el.onAdd = current.onAdd
      el.onReactionsChange = current.onReactionsChange
      setAttr(el, 'disabled', current.disabled)
    }
    apply()
    container.append(el)
    document.body.append(container)
    return {
      container,
      flush: async () => { await Promise.resolve() },
      update: next => { current = { ...current, ...next }; apply() },
      destroy: () => { container.remove() },
    }
  },
  resultPage(initial) {
    const container = document.createElement('div')
    const el = document.createElement('um-result-page') as UmResultPage
    let current = { ...initial }
    const apply = () => {
      setAttr(el, 'status', current.status)
      setAttr(el, 'title', current.title)
      setAttr(el, 'description', current.description)
      setAttr(el, 'code', current.code)
      setAttr(el, 'details', current.details)
      setAttr(el, 'heading-level', current.headingLevel)
      setAttr(el, 'live', current.live)
      setAttr(el, 'focus-title', current.focusTitle)
    }
    apply()
    if (current.actionText) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.textContent = current.actionText
      el.append(btn)
    }
    container.append(el)
    document.body.append(container)
    return {
      container,
      flush: async () => { await Promise.resolve() },
      update: next => { current = { ...current, ...next }; apply() },
      destroy: () => { container.remove() },
    }
  },
  errorPage(initial) {
    const container = document.createElement('div')
    const el = document.createElement('um-error-page') as UmErrorPage
    let current = { ...initial }
    const apply = () => {
      setAttr(el, 'code', current.code)
      setAttr(el, 'title', current.title)
      setAttr(el, 'description', current.description)
      setAttr(el, 'reference-id', current.referenceId)
      setAttr(el, 'details', current.details)
      el.labels = current.labels
      el.onReconnect = current.onReconnect
      setAttr(el, 'focus-title', current.focusTitle)
    }
    apply()
    if (current.actionText) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.textContent = current.actionText
      el.append(btn)
    }
    container.append(el)
    document.body.append(container)
    return {
      container,
      flush: async () => { await Promise.resolve() },
      update: next => { current = { ...current, ...next }; apply() },
      destroy: () => { container.remove() },
    }
  },
  settingsList(initial) {
    const container = document.createElement('div')
    const el = document.createElement('um-settings-list') as UmSettingsList
    let current = { ...initial }
    const apply = () => {
      el.items = current.items
      el.values = current.values
      el.defaultValues = current.defaultValues
      el.onItemChange = current.onItemChange
      el.onValuesChange = current.onValuesChange
      setAttr(el, 'title', current.title)
      setAttr(el, 'heading-level', current.headingLevel)
      setAttr(el, 'description', current.description)
      setAttr(el, 'disabled', current.disabled)
      setAttr(el, 'read-only', current.readOnly)
    }
    apply()
    if (current.wrapInForm) {
      const form = document.createElement('form')
      form.append(el)
      container.append(form)
    } else {
      container.append(el)
    }
    document.body.append(container)
    return {
      container,
      flush: async () => { await Promise.resolve() },
      update: next => { current = { ...current, ...next }; apply() },
      destroy: () => { container.remove() },
    }
  },
  watermark(initial) {
    const container = document.createElement('div')
    const el = document.createElement('um-watermark') as UmWatermark
    let current = { ...initial }
    const apply = () => {
      el.text = current.text
      setAttr(el, 'opacity', current.opacity)
      setAttr(el, 'full-page', current.fullPage)
      setAttr(el, 'protect', current.protect)
    }
    apply()
    if (current.contentText) {
      const p = document.createElement('p')
      p.textContent = current.contentText
      el.append(p)
    }
    container.append(el)
    document.body.append(container)
    return {
      container,
      flush: async () => { await Promise.resolve() },
      update: next => { current = { ...current, ...next }; apply() },
      destroy: () => { container.remove() },
    }
  },
})
