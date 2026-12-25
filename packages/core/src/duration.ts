/** Pure ISO 8601 duration (`PT1H30M`) and minute conversion helpers. */

export interface DurationParts {
  hours: number
  minutes: number
}

const wholeMinutes = (total: number): number | undefined => Number.isSafeInteger(total) ? total : undefined

/**
 * Parses an ISO 8601 duration (`PT1H30M`, `PT45M`, `P1DT2H`, `P2W`, `PT0M`) into minutes. Returns `undefined` for a
 * length that is not a whole number of minutes, such as `PT90S`, and for years and months, which have no fixed length.
 */
export function parseIsoDuration(value?: string | null): number | undefined {
  const text = value?.trim().toUpperCase() ?? ''
  const weeks = /^P(\d+)W$/.exec(text)
  if (weeks) return wholeMinutes(Number(weeks[1]) * 7 * 1440)
  const match = /^P(?=.)(?:(\d+)D)?(?:T(?=\d)(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(text)
  if (!match) return
  const [days, hours, minutes, seconds] = match.slice(1).map(part => Number(part ?? 0)) as [number, number, number, number]
  return wholeMinutes(days * 1440 + hours * 60 + minutes + seconds / 60)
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
  const trimmed = text?.trim()
  if (!trimmed) return
  const iso = parseIsoDuration(trimmed)
  if (iso !== undefined) return iso
  // Two digits, so `1:3` on the way to `1:30` is not read as three minutes.
  const colon = /^(\d+):([0-5]\d)$/.exec(trimmed)
  if (colon) return wholeMinutes(Number(colon[1]) * 60 + Number(colon[2]))
  const units = /^(?:(\d+)\s*(?:h|hrs?|hours?|г\.?|год\.?|година|години|годин))?\s*(?:(\d+)\s*(?:m|mins?|minutes?|хв\.?|хвилина|хвилини|хвилин))?$/i.exec(trimmed)
  if (units) return wholeMinutes(Number(units[1] ?? 0) * 60 + Number(units[2] ?? 0))
  return /^\d+$/.test(trimmed) ? wholeMinutes(Number(trimmed)) : undefined
}

/** Normalizes either an ISO 8601 duration string or a non-negative number of minutes into total minutes. */
export function normalizeDurationInput(value?: string | number | null): number | undefined {
  if (value === undefined || value === null || value === '') return
  if (typeof value === 'number') {
    return value >= 0 ? wholeMinutes(value) : undefined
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
