import { describe, expect, it } from 'vitest'
import { sortAudioMarkers } from '../audio-player.js'
import { clampComparePosition, comparePointerPosition } from '../image-compare.js'
import { clampGalleryIndex, clampGalleryZoom, stepGalleryIndex } from '../image-gallery.js'
import {
  activeMarkerIndex,
  clampMediaTime,
  formatMediaTime,
  isSafeMediaUrl,
  normalizePlaybackRates,
  parseVttCues,
  safeMediaUrl,
} from '../media-time.js'
import { activeCaptionText } from '../video-player.js'

describe('media-time helpers', () => {
  it('allows safe media and relative URLs and rejects scriptable schemes', () => {
    expect(isSafeMediaUrl('/media/demo.wav')).toBe(true)
    expect(isSafeMediaUrl('https://cdn.example.edu/video.mp4')).toBe(true)
    expect(isSafeMediaUrl('blob:https://example.edu/1234')).toBe(true)
    expect(isSafeMediaUrl('data:image/svg+xml;utf8,<svg/>')).toBe(true)
    expect(isSafeMediaUrl('data:audio/wav;base64,UklGRg==')).toBe(true)
    expect(isSafeMediaUrl('data:text/vtt;charset=utf-8,WEBVTT')).toBe(true)

    expect(isSafeMediaUrl('')).toBe(false)
    expect(isSafeMediaUrl('   ')).toBe(false)
    expect(isSafeMediaUrl('javascript:alert(1)')).toBe(false)
    expect(isSafeMediaUrl('JAVASCRIPT:alert(1)')).toBe(false)
    expect(isSafeMediaUrl('vbscript:msgbox(1)')).toBe(false)
    expect(isSafeMediaUrl('data:text/html,<script>alert(1)</script>')).toBe(false)
    expect(isSafeMediaUrl('//evil.example/video.mp4')).toBe(false)
  })

  it('checks the address the browser will use, without the characters it drops', () => {
    expect(isSafeMediaUrl('java\nscript:alert(1)')).toBe(false)
    expect(isSafeMediaUrl('\u0001javascript:alert(1)')).toBe(false)
    expect(isSafeMediaUrl('/\\evil.example/video.mp4')).toBe(false)
    for (const hidden of ['\t\u0001', '\n\u0001', '\u0001\t\u0002\r ']) {
      expect(safeMediaUrl(`${hidden}javascript:alert(1)`)).toBeUndefined()
      expect(safeMediaUrl(`${hidden}//evil.example/video.mp4`)).toBeUndefined()
      expect(safeMediaUrl(`${hidden}data:text/html,<p>x</p>`)).toBeUndefined()
    }
    expect(safeMediaUrl('/\t/evil.example/video.mp4')).toBeUndefined()
    // The checked address is the one that is loaded.
    expect(safeMediaUrl('\t\u0001/media/\ndemo.wav\u0001')).toBe('/media/demo.wav')
    expect(safeMediaUrl(' /media/demo.wav ')).toBe('/media/demo.wav')
    expect(safeMediaUrl('javascript:alert(1)')).toBeUndefined()
    expect(safeMediaUrl(undefined)).toBeUndefined()
  })

  it('formats media times across zero, invalid, minute, and hour ranges', () => {
    expect(formatMediaTime(0)).toBe('0:00')
    expect(formatMediaTime(-5)).toBe('0:00')
    expect(formatMediaTime(Number.NaN)).toBe('0:00')
    expect(formatMediaTime(Number.POSITIVE_INFINITY)).toBe('0:00')
    expect(formatMediaTime(9.9)).toBe('0:09')
    expect(formatMediaTime(65)).toBe('1:05')
    expect(formatMediaTime(3661)).toBe('1:01:01')
  })

  it('clamps time and normalizes playback rates', () => {
    expect(clampMediaTime(-2, 120)).toBe(0)
    expect(clampMediaTime(150, 120)).toBe(120)
    expect(clampMediaTime(42, 0)).toBe(42)
    expect(normalizePlaybackRates()).toEqual([0.5, 0.75, 1, 1.25, 1.5, 2])
    expect(normalizePlaybackRates([2, 1, -1, 0, Number.NaN, 1, 1.5])).toEqual([1, 1.5, 2])
  })

  it('tracks active audio marker and parses WebVTT cues safely', () => {
    const sorted = sortAudioMarkers([
      { time: 60, label: 'Питання' },
      { time: -5, label: 'Invalid' },
      { time: 0, label: 'Вступ' },
      { time: 25, label: 'Основна частина' },
    ])
    expect(sorted.map(m => m.label)).toEqual(['Вступ', 'Основна частина', 'Питання'])
    expect(activeMarkerIndex(sorted, 0)).toBe(0)
    expect(activeMarkerIndex(sorted, 24.9)).toBe(0)
    expect(activeMarkerIndex(sorted, 25)).toBe(1)
    expect(activeMarkerIndex(sorted, 999)).toBe(2)

    const cues = parseVttCues(`WEBVTT

NOTE comment ignored

00:00.500 --> 00:03.000 align:center
<b>Вітаємо</b> на курсі!

00:03.500 --> 00:06.000
Друга <i>частина</i>
<script>alert(1)</script>рядка
`)
    expect(cues).toEqual([
      { start: 0.5, end: 3, text: 'Вітаємо на курсі!' },
      { start: 3.5, end: 6, text: 'Друга частина\nalert(1)рядка' },
    ])
    expect(activeCaptionText(cues, 0.2)).toBe('')
    expect(activeCaptionText(cues, 1.5)).toBe('Вітаємо на курсі!')
    expect(activeCaptionText(cues, 4)).toBe('Друга частина\nalert(1)рядка')
  })
})

describe('WebVTT captions', () => {
  it('decodes entities and skips only real comment and style blocks', () => {
    const cues = parseVttCues(`WEBVTT - lecture

STYLE
::cue { color: red }

NOTEBOOK
00:00.000 --> 00:02.000
Tom &amp; Jerry &lt;3&nbsp;&gt;

NOTE
00:02.000 --> 00:03.000
Not a cue
`)
    expect(cues).toEqual([{ start: 0, end: 2, text: 'Tom & Jerry <3\u00a0>' }])
  })

  it('shows one of two cues that meet', () => {
    const cues = [{ start: 0, end: 2, text: 'First' }, { start: 2, end: 4, text: 'Second' }]
    expect(activeCaptionText(cues, 2)).toBe('Second')
    expect(activeCaptionText(cues, 4)).toBe('')
  })
})

describe('image-gallery and image-compare math', () => {
  it('wraps or clamps gallery indices and zoom levels', () => {
    expect(clampGalleryIndex(-1, 4, true)).toBe(3)
    expect(clampGalleryIndex(4, 4, true)).toBe(0)
    expect(clampGalleryIndex(-1, 4, false)).toBe(0)
    expect(clampGalleryIndex(9, 4, false)).toBe(3)
    expect(clampGalleryIndex(2, 0, true)).toBe(0)
    expect(stepGalleryIndex(0, -1, 3, true)).toBe(2)
    expect(stepGalleryIndex(0, -1, 3, false)).toBe(0)

    expect(clampGalleryZoom(0.5)).toBe(1)
    expect(clampGalleryZoom(1.4)).toBe(1.5)
    expect(clampGalleryZoom(5)).toBe(3)
  })

  it('computes compare slider positions in LTR, RTL, and vertical orientations', () => {
    expect(clampComparePosition(-10)).toBe(0)
    expect(clampComparePosition(120)).toBe(100)
    expect(clampComparePosition(33, 5)).toBe(35)

    const rect = { left: 100, top: 50, width: 200, height: 100 }
    expect(comparePointerPosition(150, 75, rect, 'horizontal', false)).toBe(25)
    expect(comparePointerPosition(150, 75, rect, 'horizontal', true)).toBe(75)
    expect(comparePointerPosition(150, 75, rect, 'vertical', false)).toBe(25)
    expect(comparePointerPosition(150, 75, { left: 0, top: 0, width: 0, height: 0 }, 'horizontal', false)).toBe(50)
  })
})
