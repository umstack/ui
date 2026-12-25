import type { UmAudioPlayer, UmImageCompare, UmImageGallery, UmQrCode, UmVideoPlayer } from '@umstack/web'
import { getLocale } from './i18n'
import {
  campusGalleryItems,
  compareDemo,
  lectureMarkers,
  lectureMarkersUk,
  qrSampleUrl,
  ukrainianAudioLabels,
  ukrainianCompareLabels,
  ukrainianGalleryLabels,
  ukrainianQrLabels,
  ukrainianVideoLabels,
  videoCaptionTracks,
} from './media-viewers-example-data'
import { section, showcase } from './showcase'

const texts = {
  en: {
    qrLive: 'Live QR generator', qrPayload: 'Text or URL', qrLevels: 'Error correction levels (L, M, Q, H)',
    qrUkrainian: 'Ukrainian text & download', qrEmpty: 'Empty state',
    galleryMain: 'Campus photo gallery (click any image for full-screen view)', galleryUk: 'Ukrainian labels',
    galleryRtl: 'Right-to-left navigation',
    compareMain: 'Horizontal before & after slider', compareVertical: 'Vertical orientation',
    compareRtl: 'Right-to-left comparison',
    audioMain: 'Lecture audio with speed and time marks', audioUk: 'Ukrainian interface & markers',
    audioRtl: 'Right-to-left controls',
    videoMain: 'Lecture video with English & Ukrainian captions and transcript', videoUk: 'Ukrainian player labels',
    videoRtl: 'Right-to-left player',
  },
  uk: {
    qrLive: 'Інтерактивний генератор QR-коду', qrPayload: 'Текст або посилання', qrLevels: 'Рівні корекції помилок (L, M, Q, H)',
    qrUkrainian: 'Український текст і завантаження', qrEmpty: 'Порожній стан',
    galleryMain: 'Фотогалерея кампусу (натисніть на фото для повного екрана)', galleryUk: 'Українські підписи',
    galleryRtl: 'Навігація справа наліво',
    compareMain: 'Горизонтальне порівняння «До» та «Після»', compareVertical: 'Вертикальна орієнтація',
    compareRtl: 'Порівняння справа наліво',
    audioMain: 'Аудіолекція зі швидкістю та позначками часу', audioUk: 'Український інтерфейс і позначки',
    audioRtl: 'Керування справа наліво',
    videoMain: 'Відеолекція з англійськими та українськими субтитрами', videoUk: 'Українські підписи плеєра',
    videoRtl: 'Плеєр справа наліво',
  },
}

const wide = 'display:block;inline-size:100%'

export function qrCodePreview(c: HTMLElement) {
  const locale = getLocale()
  const t = texts[locale]
  c.innerHTML = showcase(
    section(t.qrLive, `
      <div style="display:grid;gap:1rem;justify-items:start;inline-size:100%">
        <um-input id="qr-input" label="${t.qrPayload}" value="${qrSampleUrl}" style="inline-size:min(100%,26rem)"></um-input>
        <um-qr-code id="qr-live" value="${qrSampleUrl}" caption="${qrSampleUrl}" show-download></um-qr-code>
      </div>`),
    section(t.qrLevels, `
      <div style="display:flex;flex-wrap:wrap;gap:1rem">
        <um-qr-code value="${qrSampleUrl}" level="L" size="144" caption="Level L (7%)"></um-qr-code>
        <um-qr-code value="${qrSampleUrl}" level="M" size="144" caption="Level M (15%)"></um-qr-code>
        <um-qr-code value="${qrSampleUrl}" level="Q" size="144" caption="Level Q (25%)"></um-qr-code>
        <um-qr-code value="${qrSampleUrl}" level="H" size="144" caption="Level H (30%)"></um-qr-code>
      </div>`),
    section(t.qrUkrainian, `<um-qr-code id="qr-uk" lang="uk" value="Запрошення на курс: Лінійна алгебра (2026)" caption="Запрошення на курс" show-download></um-qr-code>`),
    section(t.qrEmpty, `<um-qr-code value="" size="144"></um-qr-code>`),
    section('Remix', '<div id="remix-qr-demo"></div>'),
  )

  const input = c.querySelector<HTMLElement & { value: string }>('#qr-input')!
  const live = c.querySelector<UmQrCode>('#qr-live')!
  input.addEventListener('um-value-change', event => {
    const val = (event as CustomEvent<{ value: string }>).detail.value
    live.value = val
    live.caption = val
  })
  c.querySelector<UmQrCode>('#qr-uk')!.labels = ukrainianQrLabels

  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-media-viewers').then(({ mountRemixQrCode }) => {
    if (!disposed) dispose = mountRemixQrCode(c.querySelector('#remix-qr-demo')!)
  })
  return () => { disposed = true; dispose?.() }
}

export function imageGalleryPreview(c: HTMLElement) {
  const locale = getLocale()
  const t = texts[locale]
  c.innerHTML = showcase(
    section(t.galleryMain, `<um-image-gallery id="gallery-main" label="Campus photo gallery" style="${wide}"></um-image-gallery>`),
    section(t.galleryUk, `<um-image-gallery id="gallery-uk" lang="uk" label="Фотографії кампусу" columns="2" style="${wide}"></um-image-gallery>`),
    section(t.galleryRtl, `<div dir="rtl" style="inline-size:100%"><um-image-gallery id="gallery-rtl" label="معرض الصور" columns="2" style="${wide}"></um-image-gallery></div>`),
    section('Remix', '<div id="remix-gallery-demo" style="inline-size:100%"></div>'),
  )

  const main = c.querySelector<UmImageGallery>('#gallery-main')!
  main.items = campusGalleryItems
  const uk = c.querySelector<UmImageGallery>('#gallery-uk')!
  uk.items = campusGalleryItems.slice(0, 2)
  uk.labels = ukrainianGalleryLabels
  const rtl = c.querySelector<UmImageGallery>('#gallery-rtl')!
  rtl.items = campusGalleryItems.slice(0, 2)

  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-media-viewers').then(({ mountRemixImageGallery }) => {
    if (!disposed) dispose = mountRemixImageGallery(c.querySelector('#remix-gallery-demo')!)
  })
  return () => { disposed = true; dispose?.() }
}

export function imageComparePreview(c: HTMLElement) {
  const locale = getLocale()
  const t = texts[locale]
  const ukLabels = locale === 'uk' ? 'before-label="До" after-label="Після"' : 'before-label="Before" after-label="After"'
  c.innerHTML = showcase(
    section(t.compareMain, `
      <div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:38rem">
        <um-image-compare id="compare-main" before-src="${compareDemo.beforeSrc}" before-alt="${compareDemo.beforeAlt}" after-src="${compareDemo.afterSrc}" after-alt="${compareDemo.afterAlt}" ${ukLabels} default-position="50" style="${wide}"></um-image-compare>
        <output id="compare-output">50%</output>
      </div>`),
    section(t.compareVertical, `
      <div style="inline-size:100%;max-inline-size:32rem">
        <um-image-compare before-src="${compareDemo.beforeSrc}" before-alt="${compareDemo.beforeAlt}" after-src="${compareDemo.afterSrc}" after-alt="${compareDemo.afterAlt}" orientation="vertical" default-position="45" style="${wide}"></um-image-compare>
      </div>`),
    section(t.compareRtl, `
      <div dir="rtl" style="inline-size:100%;max-inline-size:32rem">
        <um-image-compare id="compare-rtl" before-src="${compareDemo.beforeSrc}" before-alt="${compareDemo.beforeAlt}" after-src="${compareDemo.afterSrc}" after-alt="${compareDemo.afterAlt}" before-label="قبل" after-label="بعد" default-position="55" style="${wide}"></um-image-compare>
      </div>`),
    section('Remix', '<div id="remix-compare-demo" style="inline-size:100%"></div>'),
  )

  const main = c.querySelector<UmImageCompare>('#compare-main')!
  if (locale === 'uk') main.labels = ukrainianCompareLabels
  const out = c.querySelector<HTMLOutputElement>('#compare-output')!
  main.addEventListener('um-position-change', event => {
    out.textContent = `${(event as CustomEvent<{ position: number }>).detail.position}%`
  })

  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-media-viewers').then(({ mountRemixImageCompare }) => {
    if (!disposed) dispose = mountRemixImageCompare(c.querySelector('#remix-compare-demo')!)
  })
  return () => { disposed = true; dispose?.() }
}

export function audioPlayerPreview(c: HTMLElement) {
  const locale = getLocale()
  const t = texts[locale]
  c.innerHTML = showcase(
    section(t.audioMain, `<um-audio-player id="audio-main" src="/media/demo-lecture.wav" title="Linear Algebra — Audio Notes" subtitle="Prof. Olena Koval" duration="9" style="${wide};max-inline-size:40rem"></um-audio-player>`),
    section(t.audioUk, `<um-audio-player id="audio-uk" lang="uk" src="/media/demo-lecture.wav" title="Лінійна алгебра — аудіоконспект" subtitle="проф. Олена Коваль" duration="9" style="${wide};max-inline-size:40rem"></um-audio-player>`),
    section(t.audioRtl, `<div dir="rtl" style="inline-size:100%;max-inline-size:40rem"><um-audio-player id="audio-rtl" src="/media/demo-lecture.wav" title="ملاحظات المحاضرة" duration="9" style="${wide}"></um-audio-player></div>`),
    section('Remix', '<div id="remix-audio-demo" style="inline-size:100%"></div>'),
  )

  c.querySelector<UmAudioPlayer>('#audio-main')!.markers = lectureMarkers
  const uk = c.querySelector<UmAudioPlayer>('#audio-uk')!
  uk.markers = lectureMarkersUk
  uk.labels = ukrainianAudioLabels
  c.querySelector<UmAudioPlayer>('#audio-rtl')!.markers = [
    { time: 0, label: 'مقدمة' },
    { time: 4, label: 'الملخص' },
  ]

  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-media-viewers').then(({ mountRemixAudioPlayer }) => {
    if (!disposed) dispose = mountRemixAudioPlayer(c.querySelector('#remix-audio-demo')!)
  })
  return () => { disposed = true; dispose?.() }
}

export function videoPlayerPreview(c: HTMLElement) {
  const locale = getLocale()
  const t = texts[locale]
  c.innerHTML = showcase(
    section(t.videoMain, `<um-video-player id="video-main" src="/media/demo-video.mp4" poster="/media/video-poster.svg" title="Linear Algebra — Week 1 Overview" duration="9" show-transcript style="${wide};max-inline-size:42rem"></um-video-player>`),
    section(t.videoUk, `<um-video-player id="video-uk" lang="uk" src="/media/demo-video.mp4" poster="/media/video-poster.svg" title="Лінійна алгебра — Тиждень 1" default-active-track="uk" duration="9" show-transcript style="${wide};max-inline-size:42rem"></um-video-player>`),
    section(t.videoRtl, `<div dir="rtl" style="inline-size:100%;max-inline-size:42rem"><um-video-player id="video-rtl" src="/media/demo-video.mp4" poster="/media/video-poster.svg" title="مقدمة الدرس" duration="9" style="${wide}"></um-video-player></div>`),
    section('Remix', '<div id="remix-video-demo" style="inline-size:100%"></div>'),
  )

  c.querySelector<UmVideoPlayer>('#video-main')!.tracks = videoCaptionTracks
  const uk = c.querySelector<UmVideoPlayer>('#video-uk')!
  uk.tracks = videoCaptionTracks
  uk.labels = ukrainianVideoLabels
  c.querySelector<UmVideoPlayer>('#video-rtl')!.tracks = videoCaptionTracks

  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-media-viewers').then(({ mountRemixVideoPlayer }) => {
    if (!disposed) dispose = mountRemixVideoPlayer(c.querySelector('#remix-video-demo')!)
  })
  return () => { disposed = true; dispose?.() }
}
