import { createRoot } from '@remix-run/component'
import { Histogram } from '@umstack/remix/histogram'
import { ScatterChart } from '@umstack/remix/scatter-chart'
import { Gauge } from '@umstack/remix/gauge'
import { FunnelChart } from '@umstack/remix/funnel-chart'
import { Treemap } from '@umstack/remix/treemap'
import { RadarChart } from '@umstack/remix/radar-chart'
import { SankeyChart } from '@umstack/remix/sankey-chart'
import { CandlestickChart } from '@umstack/remix/candlestick-chart'
import { SunburstChart } from '@umstack/remix/sunburst-chart'
import { LiveChart } from '@umstack/remix/live-chart'
import { InteractiveChart } from '@umstack/remix/interactive-chart'
import {
  admissionsFunnelData,
  apiLatencyLiveData,
  supplierRadarData,
  applicantFlowData,
  sharePriceData,
  universitySpendingData,
  budgetTreemapData,
  examScoresData,
  serverLoadGaugeData,
  studyScatterData,
  yearlyApplications,
} from './catalog-example-data'

export type ChartShapeKind = 'histogram' | 'scatter-chart' | 'gauge' | 'funnel-chart' | 'treemap'
  | 'radar-chart' | 'sankey-chart' | 'candlestick-chart' | 'sunburst-chart' | 'live-chart' | 'interactive-chart'

export function mountRemixChartShape(container: HTMLElement, kind: ChartShapeKind) {
  const root = createRoot(container)
  root.render(
    kind === 'histogram' ? <Histogram {...examScoresData} />
      : kind === 'scatter-chart' ? <ScatterChart {...studyScatterData} />
        : kind === 'gauge' ? <Gauge {...serverLoadGaugeData} />
          : kind === 'funnel-chart' ? <FunnelChart {...admissionsFunnelData} />
            : kind === 'treemap' ? <Treemap {...budgetTreemapData} />
              : kind === 'radar-chart' ? <RadarChart {...supplierRadarData} />
              : kind === 'sankey-chart' ? <SankeyChart {...applicantFlowData} />
              : kind === 'candlestick-chart' ? <CandlestickChart {...sharePriceData} />
              : kind === 'sunburst-chart' ? <SunburstChart {...universitySpendingData} />
              : kind === 'live-chart' ? <LiveChart {...apiLatencyLiveData} />
                : <InteractiveChart {...yearlyApplications} />,
  )
  return () => root.dispose()
}
