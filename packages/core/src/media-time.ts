/** Shared time formatting, safe media URL validation, and WebVTT helpers for AudioPlayer and VideoPlayer. */

export interface MediaCaptionCue {
  start: number
  end: number
  text: string
}

const allowedProtocols = new Set(['http:', 'https:', 'blob:'])
const allowedDataPrefix = /^data:(?:image\/(?:png|jpeg|webp|gif|avif|svg\+xml)|audio\/[\w.+-]+|video\/[\w.+-]+|text\/vtt)(?:;[^,]*)?,/i

/** Accepts relative paths, http(s), blob URLs, and safe media/VTT data URLs. Rejects scriptable protocols. */
export function isSafeMediaUrl(url: string | undefined | null): boolean {
  return safeMediaUrl(url) !== undefined
}

/** The address to load, or undefined when it is missing or unsafe. Load this value, not the one that was passed in. */
export function safeMediaUrl(url: string | undefined | null): string | undefined {
  // The order of the browser's URL parser: first the ends, then tabs and line breaks anywhere.
  // So "java\nscript:" and "\t\u0001javascript:" are script addresses.
  const address = url?.replace(/^[\p{Cc}\s]+|[\p{Cc}\s]+$/gu, '').replace(/[\t\n\r]/g, '')
  return address && isSafeAddress(address) ? address : undefined
}

function isSafeAddress(address: string): boolean {
  // Another host without a scheme. A backslash counts as a slash.
  if (/^[\\/]{2}/.test(address)) return false
  if (/^data:/i.test(address)) return allowedDataPrefix.test(address)
  // Relative path or same-origin URL without a scheme.
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(address)) return true
  try {
    return allowedProtocols.has(new URL(address).protocol)
  } catch {
    return false
  }
}

/** Formats seconds as `m:ss` or `h:mm:ss`. Invalid or negative inputs return `0:00`. */
export function formatMediaTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00'
  const total = Math.floor(seconds)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const secs = total % 60
  const paddedSecs = String(secs).padStart(2, '0')
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${paddedSecs}`
  return `${minutes}:${paddedSecs}`
}

export function clampMediaTime(time: number, duration: number): number {
  if (!Number.isFinite(time) || time <= 0) return 0
  if (!Number.isFinite(duration) || duration <= 0) return time
  return Math.min(duration, time)
}

/** Returns sorted positive finite playback rates, defaulting to standard speeds. */
export function normalizePlaybackRates(rates?: readonly number[]): number[] {
  const source = rates && rates.length > 0 ? rates : [0.5, 0.75, 1, 1.25, 1.5, 2]
  const unique = new Set<number>()
  for (const rate of source) {
    if (Number.isFinite(rate) && rate > 0 && rate <= 16) unique.add(rate)
  }
  if (unique.size === 0) return [0.5, 0.75, 1, 1.25, 1.5, 2]
  return [...unique].sort((a, b) => a - b)
}

/** Finds the index of the latest marker at or before `currentTime`, or -1 if none. */
export function activeMarkerIndex(markers: readonly { time: number }[], currentTime: number): number {
  if (!Number.isFinite(currentTime) || markers.length === 0) return -1
  let active = -1
  for (let i = 0; i < markers.length; i++) {
    if (markers[i]!.time <= currentTime + 0.05) active = i
    else break
  }
  return active
}

function parseVttTimestamp(raw: string): number {
  const parts = raw.trim().split(':')
  if (parts.length < 2 || parts.length > 3) return NaN
  const nums = parts.map(Number)
  if (nums.some(n => !Number.isFinite(n) || n < 0)) return NaN
  if (nums.length === 3) return nums[0]! * 3600 + nums[1]! * 60 + nums[2]!
  return nums[0]! * 60 + nums[1]!
}

const vttEntities: Record<string, string> = { amp: '&', lt: '<', gt: '>', nbsp: '\u00a0', lrm: '\u200e', rlm: '\u200f' }

function plainVttText(text: string): string {
  return text.replace(/<[^>]*>/g, '').replace(/&(amp|lt|gt|nbsp|lrm|rlm);/g, (_, name: string) => vttEntities[name]!).trim()
}

/** Parses WebVTT text into plain-text cues, stripping markup so untrusted cues stay safe text. */
export function parseVttCues(vtt: string): MediaCaptionCue[] {
  if (!vtt) return []
  const cues: MediaCaptionCue[] = []
  const blocks = vtt.replace(/\r\n?/g, '\n').split(/\n{2,}/)
  for (const block of blocks) {
    const lines = block.split('\n').map(l => l.trim()).filter(Boolean)
    if (lines.length === 0) continue
    if (/^(?:\ufeff?WEBVTT|NOTE|STYLE|REGION)(?:\s|$)/.test(lines[0]!)) continue
    const timingIndex = lines.findIndex(line => line.includes('-->'))
    if (timingIndex < 0) continue
    const [rawStart, rawRest] = lines[timingIndex]!.split('-->')
    if (!rawStart || !rawRest) continue
    const rawEnd = rawRest.trim().split(/\s+/)[0] ?? ''
    const start = parseVttTimestamp(rawStart)
    const end = parseVttTimestamp(rawEnd)
    if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) continue
    const text = lines.slice(timingIndex + 1).map(plainVttText).filter(Boolean).join('\n')
    if (text) cues.push({ start, end, text })
  }
  return cues
}
