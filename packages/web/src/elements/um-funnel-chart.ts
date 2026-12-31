import { funnelChartView } from '@umstack/core'
import type { ChartColor, FunnelStage } from '@umstack/core'
import { UmChartShapeBase, baseShapeAttributes, parseJsonRecords } from './chart-shape-base.js'
import '@umstack/core/css/funnel-chart'

function parseStages(raw: string | null): FunnelStage[] {
  return parseJsonRecords(raw).map(item => ({
    label: String(item.label ?? ''),
    value: typeof item.value === 'number' ? item.value : null,
    color: item.color as ChartColor | undefined,
  }))
}

/** Process funnel chart with proportional stages, textures, step conversion, and data table. */
export class UmFunnelChart extends UmChartShapeBase {
  static observedAttributes = [...baseShapeAttributes, 'stages', 'height', 'show-percentages']

  private stageList: readonly FunnelStage[] | undefined

  get stages(): readonly FunnelStage[] { return this.stageList ?? parseStages(this.getAttribute('stages')) }
  set stages(value: readonly FunnelStage[] | undefined) { this.stageList = value; this.invalidate() }

  protected override createView(id: string, width?: number) {
    return funnelChartView({
      ...this.baseOptions(),
      stages: this.stages,
      height: this.numberAttribute('height'),
      showPercentages: this.getAttribute('show-percentages') !== 'false',
    }, id, width)
  }
}
