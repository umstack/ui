import { createIconElement, iconCheck, iconChevronDown, iconChevronLeft, iconCopy, iconDownload } from '@umstack/icons'
import propsManifestRaw from '../../../docs/props-manifest.json?raw'
import {
  frameworkIds,
  type ComponentPropsEntry,
  type FrameworkId,
  type PropInfo,
  type PropsManifest,
} from '../../../packages/mcp/src/tools.js'
import { copyTextToClipboard } from '../clipboard'
import { categoryLabel } from '../i18n'
import { docsPageTitle } from '../docs-pages'
import { clear, el } from '../ui'
import { propsManifestText as t } from './props-manifest-messages'
import './props-manifest.css'

const manifest: PropsManifest = JSON.parse(propsManifestRaw)
const allCategories = [...new Set(manifest.components.map(c => c.category))].sort()

function propMatches(prop: PropInfo, query: string): boolean {
  if (!query) return true
  if (prop.name.toLowerCase().includes(query) || prop.type.toLowerCase().includes(query)) return true
  if (prop.values?.some(v => v.toLowerCase().includes(query))) return true
  return false
}

export function renderPropsManifest(container: HTMLElement): () => void {
  clear(container)

  let selectedSlug = manifest.components.find(c => c.slug === 'button')?.slug ?? manifest.components[0]?.slug ?? ''

  const searchInput = el('input', {
    id: 'manifest-search',
    type: 'search',
    className: 'props-manifest__input',
    placeholder: t('searchPlaceholder'),
  }) as HTMLInputElement

  const fwSelect = el('select', {
    id: 'manifest-framework',
    className: 'props-manifest__select',
  }, ...frameworkIds.map(id => el('option', { value: id }, id))) as HTMLSelectElement
  fwSelect.value = 'react'

  const catSelect = el('select', {
    id: 'manifest-category',
    className: 'props-manifest__select',
  },
    el('option', { value: '' }, t('allCategories')),
    ...allCategories.map(cat => el('option', { value: cat }, categoryLabel(cat))),
  ) as HTMLSelectElement

  const unionCheck = el('input', {
    id: 'manifest-unions-only',
    type: 'checkbox',
  }) as HTMLInputElement

  const countStatus = el('p', { className: 'props-manifest__status', role: 'status' })
  const listEl = el('div', { className: 'props-manifest__list', role: 'group', 'aria-label': t('statComponents') })
  const detailEl = el('div', { className: 'props-manifest__detail' })

  const copyAllIcon = el('span', { className: 'props-manifest__btn-icon', 'aria-hidden': 'true' }, createIconElement(iconCopy, { size: 15, strokeWidth: 1.75 }))
  const copyAllText = el('span', null, t('copyAll'))
  const copyAllBtn = el('button', {
    type: 'button',
    className: 'props-manifest__btn',
    async onClick() {
      const ok = await copyTextToClipboard(propsManifestRaw)
      if (ok) {
        copyAllText.textContent = t('copied')
        copyAllIcon.replaceChildren(createIconElement(iconCheck, { size: 15, strokeWidth: 1.75 }))
        window.setTimeout(() => {
          copyAllText.textContent = t('copyAll')
          copyAllIcon.replaceChildren(createIconElement(iconCopy, { size: 15, strokeWidth: 1.75 }))
        }, 1400)
      }
    },
  }, copyAllIcon, copyAllText) as HTMLButtonElement

  const downloadBtn = el('button', {
    type: 'button',
    className: 'props-manifest__btn',
    onClick() {
      const blob = new Blob([propsManifestRaw], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'umstack-props-manifest.json'
      link.click()
      URL.revokeObjectURL(url)
    },
  }, createIconElement(iconDownload, { size: 15, strokeWidth: 1.75 }), el('span', null, t('downloadAll'))) as HTMLButtonElement

  function renderDetail(comp: ComponentPropsEntry | undefined, fw: FrameworkId, query: string, unionsOnly: boolean) {
    clear(detailEl)
    if (!comp) {
      detailEl.append(el('p', { className: 'props-manifest__empty' }, t('noMatches')))
      return
    }
    const info = comp.frameworks[fw]
    if (!info) return

    const visibleProps = info.props.filter(prop =>
      (!unionsOnly || Boolean(prop.values?.length))
      && (!query || comp.slug.includes(query) || comp.name.toLowerCase().includes(query) || propMatches(prop, query)),
    )

    const sliceJson = JSON.stringify({ slug: comp.slug, name: comp.name, framework: fw, ...info }, null, 2)
    const copySliceIcon = el('span', { className: 'props-manifest__btn-icon', 'aria-hidden': 'true' }, createIconElement(iconCopy, { size: 15, strokeWidth: 1.75 }))
    const copySliceText = el('span', null, t('copySlice'))
    const copySliceBtn = el('button', {
      type: 'button',
      className: 'props-manifest__btn',
      async onClick() {
        const ok = await copyTextToClipboard(sliceJson)
        if (ok) {
          copySliceText.textContent = t('copied')
          copySliceIcon.replaceChildren(createIconElement(iconCheck, { size: 15, strokeWidth: 1.75 }))
          window.setTimeout(() => {
            copySliceText.textContent = t('copySlice')
            copySliceIcon.replaceChildren(createIconElement(iconCopy, { size: 15, strokeWidth: 1.75 }))
          }, 1400)
        }
      },
    }, copySliceIcon, copySliceText) as HTMLButtonElement

    const metaList = el('dl', { className: 'props-manifest__meta' },
      el('div', null, el('dt', null, t('importPath')), el('dd', null, el('code', null, `import { ${info.exportName} } from '${info.importPath}'`))),
      el('div', null, el('dt', null, t('sourceFile')), el('dd', null, el('code', null, info.sourceFile))),
      info.tagName ? el('div', null, el('dt', null, t('selector')), el('dd', null, el('code', null, info.tagName))) : null,
      info.events?.length ? el('div', null, el('dt', null, t('events')), el('dd', null, el('code', null, info.events.join(', ')))) : null,
      info.native ? el('div', null, el('dt', null, t('htmlAttributes')), el('dd', null,
        el('code', null, info.native.from.join(', ')),
        info.native.without ? ` ${t('htmlWithout', { names: info.native.without.join(', ') })}` : null,
      )) : null,
      info.slots?.length ? el('div', null, el('dt', null, t('slots')), el('dd', null, el('code', null, info.slots.join(', ')))) : null,
    )

    const propsContent = visibleProps.length === 0
      ? el('p', { className: 'props-manifest__empty' }, t('noProps', { framework: fw }))
      : el('div', { className: 'props-manifest__table-wrap' },
          el('table', { className: 'props-manifest__table' },
            el('thead', null, el('tr', null,
              el('th', { scope: 'col' }, t('colProp')),
              el('th', { scope: 'col' }, t('colType')),
              el('th', { scope: 'col' }, t('colValues')),
              el('th', { scope: 'col' }, t('colDefault')),
              el('th', { scope: 'col' }, t('colFlags')),
            )),
            el('tbody', null, ...visibleProps.map(prop => {
              const flags: string[] = []
              if (prop.required) flags.push('required')
              if (prop.bindable) flags.push('bindable')
              if (prop.stage) flags.push(`stage:${prop.stage}`)
              if (prop.native) flags.push('html')
              if (prop.property) flags.push('js-property')
              return el('tr', null,
                el('th', { scope: 'row' }, el('code', null, prop.name)),
                el('td', null, el('code', { className: 'props-manifest__type' }, prop.type)),
                el('td', null, prop.values?.length
                  ? el('div', { className: 'props-manifest__pills' }, ...prop.values.map(v => el('code', { className: 'props-manifest__pill' }, v)))
                  : el('span', { className: 'props-manifest__muted' }, '—')),
                el('td', null, prop.defaultValue ? el('code', null, prop.defaultValue) : el('span', { className: 'props-manifest__muted' }, '—')),
                el('td', null, flags.length > 0
                  ? el('div', { className: 'props-manifest__pills' }, ...flags.map(f => el('span', { className: 'props-manifest__flag' }, f)))
                  : el('span', { className: 'props-manifest__muted' }, '—')),
              )
            })),
          ),
        )

    detailEl.append(
      el('div', { className: 'props-manifest__detail-head' },
        el('div', null,
          el('h2', null, comp.name),
          el('p', { className: 'props-manifest__desc' }, comp.description),
        ),
        el('div', { className: 'props-manifest__detail-actions' },
          el('a', { href: `#${comp.slug}`, className: 'getting-started-link' }, t('openComponentPage')),
          copySliceBtn,
        ),
      ),
      metaList,
      propsContent,
      el('details', { className: 'props-manifest__raw' },
        el('summary', null, t('rawJsonSummary', { name: comp.name, framework: fw })),
        el('pre', { tabindex: '0' }, el('code', null, sliceJson)),
      ),
    )
  }

  function update() {
    const fw = fwSelect.value as FrameworkId
    const query = searchInput.value.trim().toLowerCase()
    const cat = catSelect.value
    const unionsOnly = unionCheck.checked

    const filtered = manifest.components.filter(comp => {
      const info = comp.frameworks[fw]
      if (!info) return false
      if (cat && comp.category !== cat) return false
      if (unionsOnly && !info.props.some(p => p.values?.length)) return false
      if (!query) return true
      return comp.slug.includes(query)
        || comp.name.toLowerCase().includes(query)
        || (info.tagName?.toLowerCase().includes(query) ?? false)
        || info.props.some(p => propMatches(p, query))
    })

    countStatus.textContent = t('showingCount', { shown: filtered.length, total: manifest.components.length })

    if (!filtered.some(c => c.slug === selectedSlug)) {
      selectedSlug = filtered[0]?.slug ?? ''
    }

    clear(listEl)
    if (filtered.length === 0) {
      listEl.append(el('p', { className: 'props-manifest__empty' }, t('noMatches')))
    } else {
      for (const comp of filtered) {
        const info = comp.frameworks[fw]!
        const active = comp.slug === selectedSlug
        const item: HTMLElement = el('button', {
          type: 'button',
          className: `props-manifest__item${active ? ' is-active' : ''}`,
          'aria-pressed': String(active),
          onClick() {
            // Keep the list as it is: building it again would drop keyboard focus.
            selectedSlug = comp.slug
            for (const other of listEl.querySelectorAll('button')) {
              const pressed = other === item
              other.classList.toggle('is-active', pressed)
              other.setAttribute('aria-pressed', String(pressed))
            }
            renderDetail(comp, fw, query, unionsOnly)
          },
        },
          el('span', { className: 'props-manifest__item-name' }, comp.name),
          el('span', { className: 'props-manifest__item-meta' },
            info.tagName ? `<${info.tagName}> · ${info.props.length}` : String(info.props.length)),
        )
        listEl.append(item)
      }
    }

    const activeComp = filtered.find(c => c.slug === selectedSlug)
    renderDetail(activeComp, fw, query, unionsOnly)
  }

  searchInput.addEventListener('input', update)
  fwSelect.addEventListener('change', update)
  catSelect.addEventListener('change', update)
  unionCheck.addEventListener('change', update)

  const statsRow = el('div', { className: 'props-manifest__stats' },
    statCard(String(manifest.stats.componentCount), t('statComponents')),
    statCard(String(manifest.stats.frameworkCount), t('statFrameworks')),
    statCard(String(manifest.stats.propCount), t('statProps')),
    statCard(String(manifest.stats.sharedTypeCount), t('statTypes')),
  )

  const sharedTypeEntries = Object.entries(manifest.types)
  const sharedTypesTable = el('section', { className: 'props-manifest__types' },
    el('details', { className: 'props-manifest__types-details' },
      el('summary', { className: 'props-manifest__types-summary' },
        el('h2', null, `${t('sharedTypesTitle')} (${sharedTypeEntries.length})`),
        createIconElement(iconChevronDown, { size: 16, strokeWidth: 1.75, className: 'props-manifest__types-chevron' }),
      ),
      el('p', { className: 'props-manifest__lead' }, t('sharedTypesLead')),
      el('div', { className: 'props-manifest__table-wrap' },
        el('table', { className: 'props-manifest__table' },
          el('thead', null, el('tr', null,
            el('th', { scope: 'col' }, t('colTypeName')),
            el('th', { scope: 'col' }, t('colTypeValues')),
          )),
          el('tbody', null, ...sharedTypeEntries.map(([typeName, values]) => el('tr', null,
            el('th', { scope: 'row' }, el('code', null, typeName)),
            el('td', null, el('div', { className: 'props-manifest__pills' }, ...values.map(v => el('code', { className: 'props-manifest__pill' }, v)))),
          ))),
        ),
      ),
    ),
  )

  container.append(el('article', { className: 'props-manifest' },
    el('header', { className: 'props-manifest__header' },
      el('div', { className: 'props-manifest__top-links' },
        el('a', { href: '#', className: 'getting-started-link' },
          createIconElement(iconChevronLeft, { size: 15, strokeWidth: 1.75 }),
          el('span', null, t('back'))),
        el('a', { href: '#agent-tools', className: 'getting-started-link' }, t('openTools')),
      ),
      el('p', { className: 'home__eyebrow' }, t('eyebrow')),
      el('h1', null, docsPageTitle('props-manifest')),
      el('p', { className: 'props-manifest__lead' }, t('intro')),
      el('div', { className: 'props-manifest__actions' }, copyAllBtn, downloadBtn),
    ),
    statsRow,
    el('div', { className: 'props-manifest__filters' },
      el('label', { className: 'props-manifest__field', for: searchInput.id },
        el('span', null, t('searchLabel')), searchInput),
      el('label', { className: 'props-manifest__field props-manifest__field--compact', for: fwSelect.id },
        el('span', null, t('frameworkLabel')), fwSelect),
      el('label', { className: 'props-manifest__field props-manifest__field--compact', for: catSelect.id },
        el('span', null, t('categoryLabel')), catSelect),
      el('label', { className: 'props-manifest__checkbox', for: unionCheck.id },
        unionCheck, el('span', null, t('onlyUnionsLabel'))),
    ),
    countStatus,
    el('div', { className: 'props-manifest__workspace' }, listEl, detailEl),
    sharedTypesTable,
  ))

  update()

  return () => {
    searchInput.removeEventListener('input', update)
    fwSelect.removeEventListener('change', update)
    catSelect.removeEventListener('change', update)
    unionCheck.removeEventListener('change', update)
  }
}

function statCard(value: string, label: string): HTMLElement {
  return el('div', { className: 'props-manifest__stat' },
    el('span', { className: 'props-manifest__stat-val' }, value),
    el('span', { className: 'props-manifest__stat-lbl' }, label),
  )
}
