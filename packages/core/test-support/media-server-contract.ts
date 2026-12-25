import { expect } from 'vitest'
import type { AudioPlayerOptions } from '../src/audio-player.js'
import type { ImageCompareOptions } from '../src/image-compare.js'
import type { ImageGalleryOptions } from '../src/image-gallery.js'
import type { QrCodeOptions } from '../src/qr-code.js'
import type { VideoPlayerOptions } from '../src/video-player.js'

/** One page with every media viewer, rendered on the server. */
export const serverViewers = {
  qrCode: { value: 'https://umstack.dev', label: 'Course page', caption: 'Scan to open', size: 160 } satisfies QrCodeOptions,
  imageGallery: {
    label: 'Campus',
    columns: 2,
    items: [{ src: '/hall.svg', fullSrc: '/hall-full.svg', alt: 'Main hall', caption: 'Kyiv' }, { src: 'javascript:alert(1)', alt: 'Broken' }],
  } satisfies ImageGalleryOptions,
  imageCompare: {
    beforeSrc: '/old.svg', beforeAlt: 'Old room', afterSrc: '/new.svg', afterAlt: 'New room', defaultPosition: 30, name: 'split',
  } satisfies ImageCompareOptions,
  audioPlayer: { src: '/lecture.wav', title: 'Lecture 1', subtitle: 'Olena Koval' } satisfies AudioPlayerOptions,
  videoPlayer: {
    src: '/intro.mp4',
    title: 'Intro',
    poster: '/poster.svg',
    tracks: [{ srcLang: 'uk', label: 'Українська', src: '/uk.vtt', default: true }],
  } satisfies VideoPlayerOptions,
}

/** The page is useful before, or without, its script: pictures, a readable code, and native players. */
export function expectServerViewers(page: ParentNode): void {
  const get = (selector: string, name: string) => page.querySelector(selector)?.getAttribute(name)

  expect(get('svg.qr-code-svg', 'aria-label')).toBe('Course page')
  expect(get('path.qr-code-modules', 'd')).toMatch(/^M4 4h7/)
  expect(get('.qr-code', 'data-status')).toBe('ready')
  expect(get('.qr-code', 'style')?.replaceAll(' ', '')).toContain('--qr-code-size:160px')
  expect(page.querySelector('.qr-code-caption')?.textContent).toBe('Scan to open')

  expect(page.querySelectorAll('.image-gallery-thumb')).toHaveLength(2)
  expect(get('.image-gallery-thumb', 'aria-label')).toBe('Open Kyiv. Main hall (1 of 2)')
  expect(get('.image-gallery-thumb img', 'src')).toBe('/hall.svg')
  expect(get('li:last-child .image-gallery-thumb img', 'src') ?? null).toBeNull()

  expect(get('.image-compare-before', 'src')).toBe('/old.svg')
  expect(get('.image-compare-after', 'alt')).toBe('New room')
  expect(get('.image-compare-stage', 'style')?.replaceAll(' ', '')).toContain('--image-compare-position:30%')
  expect(get('.image-compare-range', 'value')).toBe('30')
  expect(get('.image-compare-range', 'aria-valuetext')).toBe('30% Before, 70% After')

  expect(get('audio', 'src')).toBe('/lecture.wav')
  expect(page.querySelector('audio')?.hasAttribute('controls')).toBe(true)
  expect(page.querySelector('.audio-player-title')?.textContent).toBe('Lecture 1')

  expect(get('video', 'src')).toBe('/intro.mp4')
  expect(get('video', 'poster')).toBe('/poster.svg')
  expect(page.querySelector('video')?.hasAttribute('controls')).toBe(true)
  expect(get('video track', 'src')).toBe('/uk.vtt')
  expect(get('video track', 'srclang')).toBe('uk')
}

/** Remembers the server elements. The returned check fails when connecting replaced or doubled one of them. */
export function trackServerViewers(page: ParentNode): () => void {
  const selectors = [
    '.qr-code-frame', '.qr-code-svg', '.qr-code-modules', '.qr-code-caption', '.image-gallery-grid', '.image-gallery-thumb', '.image-gallery-thumb-img',
    '.image-compare-stage', '.image-compare-before', '.image-compare-after', '.image-compare-range', '.audio-player-title', 'audio', 'video', 'track',
  ]
  const before = selectors.map(selector => [...page.querySelectorAll(selector)])
  return () => {
    selectors.forEach((selector, index) => {
      const after = [...page.querySelectorAll(selector)]
      expect(after.length, selector).toBe(before[index]!.length)
      expect(after.every((element, position) => element === before[index]![position]), selector).toBe(true)
    })
    // The script has taken over.
    expect(page.querySelectorAll('.audio-player-play, .video-player-play, dialog.image-gallery-dialog')).toHaveLength(3)
    expect(page.querySelector('audio')!.hasAttribute('controls')).toBe(false)
  }
}
