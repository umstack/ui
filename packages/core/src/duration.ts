/** Pure ISO 8601 duration (`PT1H30M`) and minute conversion helpers. */

export interface DurationParts {
  hours: number
  minutes: number
}

/** Parses an ISO 8601 duration (`PT1H30M`, `PT45M`, `PT2H`, `P1DT2H`, `PT0M`) into non-negative integer minutes. */
export function parseIsoDuration(value?: string | null): number | undefined {
  if (!value) return
  const trimmed = value.trim().toUpperCase()
  const match = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/.exec(trimmed)
  if (!match) return
  const [, days, hours, minutes] = match
  if (days === undefined && hours === undefined && minutes === undefined) return
  const total = (days ? Number(days) * 1440 : 0) + (hours ? Number(hours) * 60 : 0) + (minutes ? Number(minutes) : 0)
  return Number.isSafeInteger(total) && total >= 0 ? total : undefined
}

/** Formats non-negative integer minutes into a canonical ISO 8601 duration (`PT0M`, `PT45M`, `PT2H`, `PT1H30M`). */
export function formatIsoDuration(totalMinutes: number): string {
  if (!Number.isFinite(totalMinutes) || totalMinutes < 0) return ''
  const rounded = Math.trunc(totalMinutes)
  const hours = Math.floor(rounded / 60)
  const minutes = rounded % 60
  if (hours === 0) return `PT${minutes}M`
  if (minutes === 0) return `PT${hours}H`
  return `PT${hours}H${minutes}M`
}

/** Splits non-negative integer minutes into whole hours and remainder minutes (`0..59`). */
export function splitDurationMinutes(totalMinutes: number): DurationParts {
  const safe = Math.max(0, Math.trunc(totalMinutes))
  return { hours: Math.floor(safe / 60), minutes: safe % 60 }
}

/** Parses user-entered duration text: ISO 8601 (`PT1H30M`), `H:MM`, `1h 30m`, `1 год 30 хв`, or plain minutes. */
export function parseDurationText(text?: string | null): number | undefined {
  if (!text) return
  const trimmed = text.trim()
  if (!trimmed) return
  const iso = parseIsoDuration(trimmed)
  if (iso !== undefined) return iso
  const colon = /^(\d+):(\d{1,2})$/.exec(trimmed)
  if (colon) {
    const hours = Number(colon[1])
    const minutes = Number(colon[2])
    if (minutes <= 59) return hours * 60 + minutes
    return
  }
  const units = /^(?:(\d+)\s*(?:h|hr|hrs|hour|hours|год|г\.?))?\s*(?:(\d+)\s*(?:m|min|mins|minute|minutes|хв|хв\.?))?$/i.exec(trimmed)
  if (units && (units[1] !== undefined || units[2] !== undefined)) {
    return (units[1] ? Number(units[1]) * 60 : 0) + (units[2] ? Number(units[2]) : 0)
  }
  if (/^\d+$/.test(trimmed)) return Number(trimmed)
  return
}

/** Normalizes either an ISO 8601 duration string or a non-negative number of minutes into total minutes. */
export function normalizeDurationInput(value?: string | number | null): number | undefined {
  if (value === undefined || value === null || value === '') return
  if (typeof value === 'number') {
    return Number.isInteger(value) && value >= 0 ? value : undefined
  }
  return parseIsoDuration(value)
}

/** Formats a human-readable duration label using the provided unit abbreviations. */
export function formatDurationText(totalMinutes: number, hoursUnit = 'h', minutesUnit = 'm'): string {
  const { hours, minutes } = splitDurationMinutes(totalMinutes)
  if (hours > 0 && minutes > 0) return `${hours}${hoursUnit} ${minutes}${minutesUnit}`
  if (hours > 0) return `${hours}${hoursUnit}`
  return `${minutes}${minutesUnit}`
}
