import { gaugeView } from '@umstack/core'
import type { ChartColor, ChartValue, GaugeZone } from '@umstack/core'
import { UmChartShapeBase, baseShapeAttributes, colorFrom, parseJsonRecords } from './chart-shape-base.js'
import '@umstack/core/css/gauge'

function parseZones(raw: string | null): GaugeZone[] {
  return parseJsonRecords(raw).map(item => ({
    from: Number(item.from),
    to: Number(item.to),
    label: String(item.label ?? ''),
    color: item.color as ChartColor | undefined,
  }))
}

/** Arc gauge with optional named threshold zones, target marker, native meter, and data table. */
export class UmGauge extends UmChartShapeBase {
  static observedAttributes = [
    ...baseShapeAttributes, 'value', 'min', 'max', 'unit', 'target', 'target-label', 'zones', 'color', 'size', 'start-angle', 'end-angle',
  ]

  private zoneList: readonly GaugeZone[] | undefined
  private valueProp: ChartValue | undefined
  private hasValueProp = false

  get value(): ChartValue {
    if (this.hasValueProp) return this.valueProp
    return this.numberAttribute('value')
  }
  set value(val: ChartValue) {
    this.hasValueProp = true
    this.valueProp = val
    this.invalidate()
  }

  get zones(): readonly GaugeZone[] { return this.zoneList ?? parseZones(this.getAttribute('zones')) }
  set zones(value: readonly GaugeZone[] | undefined) { this.zoneList = value; this.invalidate() }

  protected override createView(id: string) {
    return gaugeView({
      ...this.baseOptions(),
      value: this.value,
      min: this.numberAttribute('min'),
      max: this.numberAttribute('max'),
      unit: this.getAttribute('unit') ?? undefined,
      target: this.numberAttribute('target'),
      targetLabel: this.getAttribute('target-label') ?? undefined,
      zones: this.zones,
      color: colorFrom(this),
      size: this.numberAttribute('size'),
      startAngle: this.numberAttribute('start-angle'),
      endAngle: this.numberAttribute('end-angle'),
    }, id)
  }
}
