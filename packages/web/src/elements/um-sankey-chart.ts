import { sankeyChartView } from '@umstack/core'
import type { ChartColor, ChartValue, ChartZoomViewport, SankeyChartLabels, SankeyLink, SankeyNode } from '@umstack/core'
import { UmChartShapeBase, baseShapeAttributes, parseJsonRecords } from './chart-shape-base.js'
import '@umstack/core/css/sankey-chart'

const parseLinks = (raw: string | null): SankeyLink[] => parseJsonRecords(raw).map(item => ({
  source: String(item.source ?? ''),
  target: String(item.target ?? ''),
  value: item.value as ChartValue,
}))
const parseNodes = (raw: string | null): SankeyNode[] => parseJsonRecords(raw).map(item => ({
  id: String(item.id ?? ''),
  label: typeof item.label === 'string' ? item.label : undefined,
  color: item.color as ChartColor | undefined,
}))

/** Sankey chart: how much flows from one node to the next. Flows that lead back are listed in the table and not drawn. */
export class UmSankeyChart extends UmChartShapeBase<SankeyChartLabels> {
  static observedAttributes = [...baseShapeAttributes, 'links', 'nodes', 'height']

  private linkList: readonly SankeyLink[] | undefined
  private nodeList: readonly SankeyNode[] | undefined

  /** Properties take precedence over the JSON attributes; `undefined` returns to the attribute. */
  get links(): readonly SankeyLink[] { return this.linkList ?? parseLinks(this.getAttribute('links')) }
  set links(value: readonly SankeyLink[] | undefined) { this.linkList = value; this.invalidate() }
  get nodes(): readonly SankeyNode[] { return this.nodeList ?? parseNodes(this.getAttribute('nodes')) }
  set nodes(value: readonly SankeyNode[] | undefined) { this.nodeList = value; this.invalidate() }

  protected override createView(id: string, width?: number, zoom?: ChartZoomViewport) {
    return sankeyChartView({
      ...this.baseOptions(),
      links: this.links,
      nodes: this.nodes,
      height: this.numberAttribute('height'),
    }, id, width, zoom)
  }
}
