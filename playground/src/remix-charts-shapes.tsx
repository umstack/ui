import { createRoot } from '@remix-run/component'
import { Histogram } from '@umstack/remix/histogram'
import { ScatterChart } from '@umstack/remix/scatter-chart'
import { Gauge } from '@umstack/remix/gauge'
import { FunnelChart } from '@umstack/remix/funnel-chart'
import { Treemap } from '@umstack/remix/treemap'
import { LiveChart } from '@umstack/remix/live-chart'
import { InteractiveChart } from '@umstack/remix/interactive-chart'
import {
  admissionsFunnelData,
  apiLatencyLiveData,
  budgetTreemapData,
  examScoresData,
  serverLoadGaugeData,
  studyScatterData,
  yearlyApplications,
} from './catalog-example-data'

export type ChartShapeKind = 'histogram' | 'scatter-chart' | 'gauge' | 'funnel-chart' | 'treemap' | 'live-chart' | 'interactive-chart'

export function mountRemixChartShape(container: HTMLElement, kind: ChartShapeKind) {
  const root = createRoot(container)
  root.render(
    kind === 'histogram' ? <Histogram {...examScoresData} />
      : kind === 'scatter-chart' ? <ScatterChart {...studyScatterData} />
        : kind === 'gauge' ? <Gauge {...serverLoadGaugeData} />
          : kind === 'funnel-chart' ? <FunnelChart {...admissionsFunnelData} />
            : kind === 'treemap' ? <Treemap {...budgetTreemapData} />
              : kind === 'live-chart' ? <LiveChart {...apiLatencyLiveData} />
                : <InteractiveChart {...yearlyApplications} />,
  )
  return () => root.dispose()
}
