import type {
  CalendarHeatmapItem,
  ChartAxis,
  ChartColor,
  ChartComparison,
  ChartMarkedRange,
  ChartSeries,
  ChartTargetLine,
  ChartValue,
  ComboChartSeries,
  DonutChartItem,
  SmallMultiplesPanel,
} from '@umstack/core'

/** Read an attribute holding a JSON value; anything malformed returns undefined. */
function parseJson(raw: string | null): unknown {
  if (raw === null) return undefined
  try {
    return JSON.parse(raw)
  } catch { return undefined }
}

/** Read an attribute holding a JSON array; anything malformed is no data. */
export function parseArray(raw: string | null): unknown[] {
  const value = parseJson(raw)
  return Array.isArray(value) ? value : []
}
export const parseRecords = (raw: string | null) =>
  parseArray(raw).filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
const toRecords = (list: unknown): Record<string, unknown>[] =>
  Array.isArray(list) ? list.filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null) : []
/** Every entry keeps its place, so that a number such as a year does not shift the names after it. */
export const parseCategories = (raw: string | null) => parseArray(raw).map(item => String(item ?? ''))

const color = (value: unknown) => value as ChartSeries['color']
const toSeries = (items: Record<string, unknown>[]): ComboChartSeries[] => items.map(item => ({
  name: String(item.name ?? ''),
  values: Array.isArray(item.values) ? item.values as ChartValue[] : [],
  color: color(item.color),
  ...(item.type === 'line' || item.type === 'bar' ? { type: item.type } : {}),
  ...(item.axis === 'primary' || item.axis === 'secondary' ? { axis: item.axis } : {}),
}))
export const parseSeries = (raw: string | null): ComboChartSeries[] => toSeries(parseRecords(raw))
export const parseItems = (raw: string | null): DonutChartItem[] => parseRecords(raw).map(item => ({
  label: String(item.label ?? ''),
  value: typeof item.value === 'number' ? item.value : null,
  color: color(item.color),
}))
/** `Number(null)` is 0, which would draw a line that nobody asked for. */
const toNumber = (value: unknown) => (typeof value === 'number' ? value : NaN)
const toTargets = (items: Record<string, unknown>[]): ChartTargetLine[] => items.map(item => ({
  label: String(item.label ?? ''),
  value: toNumber(item.value),
  axis: item.axis === 'secondary' ? 'secondary' : 'primary' as ChartAxis,
  color: color(item.color),
}))
export const parseTargets = (raw: string | null): ChartTargetLine[] | undefined => {
  if (raw === null) return undefined
  return toTargets(parseRecords(raw))
}
const toRanges = (items: Record<string, unknown>[]): ChartMarkedRange[] => items.map(item => ({
  label: String(item.label ?? ''),
  from: toNumber(item.from),
  to: toNumber(item.to),
  axis: item.axis === 'secondary' ? 'secondary' : 'primary' as ChartAxis,
  color: color(item.color),
}))
export const parseRanges = (raw: string | null): ChartMarkedRange[] | undefined => {
  if (raw === null) return undefined
  return toRanges(parseRecords(raw))
}
const toComparison = (raw: unknown): ChartComparison | undefined => {
  if (typeof raw !== 'object' || raw === null) return undefined
  const record = raw as Record<string, unknown>
  const series = toSeries(toRecords(record.series))
  if (!series.length) return undefined
  return {
    label: typeof record.label === 'string' ? record.label : undefined,
    series,
    categories: Array.isArray(record.categories) ? record.categories.map(item => String(item ?? '')) : undefined,
  }
}
export const parseComparison = (raw: string | null): ChartComparison | undefined => toComparison(parseJson(raw))
export const parsePanels = (raw: string | null): SmallMultiplesPanel[] => parseRecords(raw).map(item => ({
  key: typeof item.key === 'string' ? item.key : undefined,
  label: String(item.label ?? ''),
  description: typeof item.description === 'string' ? item.description : undefined,
  series: toSeries(toRecords(item.series)),
  targets: item.targets !== undefined ? toTargets(toRecords(item.targets)) : undefined,
  ranges: item.ranges !== undefined ? toRanges(toRecords(item.ranges)) : undefined,
  comparison: toComparison(item.comparison),
}))

export const parseValues = (raw: string | null) => parseArray(raw) as ChartValue[]
/** Every row keeps its place, so that a malformed one is a row without data. */
export const parseMatrix = (raw: string | null) => parseArray(raw).map(row => (Array.isArray(row) ? row as ChartValue[] : []))
export const parseDays = (raw: string | null): CalendarHeatmapItem[] => parseRecords(raw).map(item => ({
  date: String(item.date ?? ''),
  value: item.value as ChartValue,
}))

export const numberFrom = (element: Element, name: string) => {
  const value = element.getAttribute(name)
  return value === null ? undefined : Number(value)
}
export const colorFrom = (element: Element) => numberFrom(element, 'color') as ChartColor | undefined
