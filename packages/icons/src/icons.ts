import type { IconDefinition, IconLicense, IconNode } from './types.js'

const umstackMit: IconLicense = /* #__PURE__ */ Object.freeze({
  spdx: 'MIT',
  author: 'umstack contributors',
  source: 'umstack original 24x24 geometric stroke set',
})

const featherMit: IconLicense = /* #__PURE__ */ Object.freeze({
  spdx: 'MIT',
  author: 'Cole Bemis',
  source: 'https://github.com/feathericons/feather',
})

const lucideIsc: IconLicense = /* #__PURE__ */ Object.freeze({
  spdx: 'ISC',
  author: 'Lucide Icons and Contributors',
  source: 'https://github.com/lucide-icons/lucide',
})

function defineIcon(
  name: string,
  nodes: readonly IconNode[],
  options: { rtlMirror?: boolean; strokeWidth?: number; license?: IconLicense } = {},
): IconDefinition {
  return Object.freeze({
    name,
    viewBox: '0 0 24 24',
    nodes,
    ...(options.rtlMirror ? { rtlMirror: true } : {}),
    ...(options.strokeWidth !== undefined ? { strokeWidth: options.strokeWidth } : {}),
    license: options.license ?? umstackMit,
  })
}

const p = (d: string): IconNode => ({ tag: 'path', attrs: { d } })
const c = (cx: string, cy: string, r: string): IconNode => ({ tag: 'circle', attrs: { cx, cy, r } })
const r = (x: string, y: string, width: string, height: string, rx?: string): IconNode => ({
  tag: 'rect',
  attrs: rx ? { x, y, width, height, rx } : { x, y, width, height },
})

export const iconX = /* #__PURE__ */ defineIcon('x', [p('M18 6 6 18M6 6l12 12')], { license: featherMit })
export const iconCheck = /* #__PURE__ */ defineIcon('check', [p('m5 12 4.5 4.5L19 7')])
export const iconCopy = /* #__PURE__ */ defineIcon('copy', [
  r('9', '9', '13', '13', '2'),
  p('M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1'),
], { license: featherMit })
export const iconSearch = /* #__PURE__ */ defineIcon('search', [
  c('10.5', '10.5', '7.5'),
  p('m16 16 5 5'),
])
export const iconChevronUp = /* #__PURE__ */ defineIcon('chevron-up', [p('m6 15 6-6 6 6')], { license: featherMit })
export const iconChevronDown = /* #__PURE__ */ defineIcon('chevron-down', [p('m6 9 6 6 6-6')], { license: featherMit })
export const iconChevronLeft = /* #__PURE__ */ defineIcon('chevron-left', [p('m15 6-6 6 6 6')], { rtlMirror: true, license: featherMit })
export const iconChevronRight = /* #__PURE__ */ defineIcon('chevron-right', [p('m9 6 6 6-6 6')], { rtlMirror: true, license: featherMit })
export const iconArrowUp = /* #__PURE__ */ defineIcon('arrow-up', [p('M12 19V5M6 11l6-6 6 6')])
export const iconArrowDown = /* #__PURE__ */ defineIcon('arrow-down', [p('M12 5v14M6 13l6 6 6-6')])
export const iconExternalLink = /* #__PURE__ */ defineIcon('external-link', [
  p('M14 5h5v5M10 14 19 5M19 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4'),
], { rtlMirror: true })
export const iconPlay = /* #__PURE__ */ defineIcon('play', [p('M8 5v14l11-7Z')])
export const iconPause = /* #__PURE__ */ defineIcon('pause', [r('6', '5', '4', '14', '1'), r('14', '5', '4', '14', '1')])
export const iconDownload = /* #__PURE__ */ defineIcon('download', [p('M12 4v11m-5-5 5 5 5-5M5 20h14')])
export const iconZoomIn = /* #__PURE__ */ defineIcon('zoom-in', [
  c('11', '11', '6'),
  p('M15.5 15.5 20 20M11 8.5v5M8.5 11h5'),
])
export const iconZoomOut = /* #__PURE__ */ defineIcon('zoom-out', [
  c('11', '11', '6'),
  p('M15.5 15.5 20 20M8.5 11h5'),
])
export const iconRotateCw = /* #__PURE__ */ defineIcon('rotate-cw', [p('M19 12a7 7 0 1 1-2-4.9L19 9M19 4v5h-5')])
export const iconAlertCircle = /* #__PURE__ */ defineIcon('alert-circle', [
  c('12', '12', '10'),
  p('M12 8v5m0 3v.01'),
], { license: featherMit })
export const iconAlertTriangle = /* #__PURE__ */ defineIcon('alert-triangle', [
  p('M10.3 3.9 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9v4m0 4v.01'),
], { license: featherMit })
export const iconInfo = /* #__PURE__ */ defineIcon('info', [
  c('12', '12', '10'),
  p('M12 16v-4m0-4h.01'),
], { license: featherMit })
export const iconCheckCircle = /* #__PURE__ */ defineIcon('check-circle', [
  c('12', '12', '10'),
  p('m9 12 2 2 4-4'),
], { license: lucideIsc })
export const iconUpload = /* #__PURE__ */ defineIcon('upload', [p('M12 16V5m-5 5 5-5 5 5M5 20h14')])
export const iconCalendar = /* #__PURE__ */ defineIcon('calendar', [
  r('3', '4', '18', '18', '2'),
  p('M16 2v4M8 2v4M3 10h18'),
], { license: featherMit })
export const iconUser = /* #__PURE__ */ defineIcon('user', [
  c('12', '8', '4'),
  p('M4 20v-1a7 7 0 0 1 14 0v1'),
])
export const iconUsers = /* #__PURE__ */ defineIcon('users', [
  c('9', '8', '3'),
  p('M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5v1'),
])
export const iconFolder = /* #__PURE__ */ defineIcon('folder', [
  p('M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6Z'),
])
export const iconFile = /* #__PURE__ */ defineIcon('file', [
  p('M6 3h8l4 4v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM14 3v4h4'),
])
export const iconMenu = /* #__PURE__ */ defineIcon('menu', [p('M4 7h16M4 12h16M4 17h16')])
export const iconSun = /* #__PURE__ */ defineIcon('sun', [
  c('12', '12', '4'),
  p('M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41'),
], { license: lucideIsc })
export const iconMoon = /* #__PURE__ */ defineIcon('moon', [
  p('M20 14.5A8 8 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z'),
])
export const iconGlobe = /* #__PURE__ */ defineIcon('globe', [
  c('12', '12', '9'),
  p('M3 12h18M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18'),
])
export const iconRefresh = /* #__PURE__ */ defineIcon('refresh', [
  p('M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5'),
])
export const iconPlus = /* #__PURE__ */ defineIcon('plus', [p('M12 5v14M5 12h14')], { license: featherMit })
export const iconMinus = /* #__PURE__ */ defineIcon('minus', [p('M5 12h14')], { license: featherMit })
