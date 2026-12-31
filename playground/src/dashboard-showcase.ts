import type { ChartSeries, DonutChartItem, SemanticColor } from '@umstack/core'
import type { UmBarChart, UmDonutChart, UmLineChart, UmSparkline } from '@umstack/web'

type PeriodKey = '7d' | '30d' | '90d'

interface KpiMetric {
  readonly id: string
  readonly label: string
  readonly value: string
  readonly trend: string
  readonly direction: 'up' | 'down' | 'neutral'
  readonly tone: SemanticColor
  readonly sparkline: number[]
}

interface GoalBreakdown {
  readonly label: string
  readonly value: number
  readonly color: SemanticColor
  readonly status: string
}

interface PeriodDataset {
  readonly label: string
  readonly windowLabel: string
  readonly kpis: readonly [KpiMetric, KpiMetric, KpiMetric, KpiMetric]
  readonly trafficCategories: string[]
  readonly trafficSeries: ChartSeries[]
  readonly channelCategories: string[]
  readonly channelSeries: ChartSeries[]
  readonly planMix: DonutChartItem[]
  readonly goals: readonly GoalBreakdown[]
}

const PERIOD_DATA: Record<PeriodKey, PeriodDataset> = {
  '7d': {
    label: '7 days',
    windowLabel: 'vs previous 7 days',
    kpis: [
      { id: 'users', label: 'Active users', value: '12,480', trend: '+6.4%', direction: 'up', tone: 'primary', sparkline: [1620, 1710, 1680, 1790, 1840, 1910, 1930] },
      { id: 'sessions', label: 'Completed sessions', value: '34,120', trend: '+4.1%', direction: 'up', tone: 'success', sparkline: [4420, 4690, 4810, 4920, 5010, 5110, 5160] },
      { id: 'conversion', label: 'Course activation', value: '68.4%', trend: '+1.8%', direction: 'up', tone: 'secondary', sparkline: [64, 65, 66, 66.5, 67, 68, 68.4] },
      { id: 'tickets', label: 'Open support queue', value: '19', trend: '5 fewer', direction: 'down', tone: 'warning', sparkline: [29, 27, 25, 24, 22, 20, 19] },
    ],
    trafficCategories: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    trafficSeries: [
      { name: 'Web app', values: [1120, 1240, 1210, 1340, 1390, 1290, 1360] },
      { name: 'Mobile', values: [500, 470, 470, 450, 450, 620, 570] },
    ],
    channelCategories: ['Direct', 'Search', 'Partner', 'Email'],
    channelSeries: [
      { name: 'Signups', values: [420, 310, 185, 140] },
      { name: 'Activated', values: [305, 224, 138, 102] },
    ],
    planMix: [
      { label: 'Campus Pro', value: 52 },
      { label: 'Team', value: 29 },
      { label: 'Starter', value: 19 },
    ],
    goals: [
      { label: 'Onboarding completion', value: 84, color: 'success', status: 'On track' },
      { label: 'Weekly instructor reviews', value: 71, color: 'primary', status: 'In progress' },
      { label: 'Accessibility audit score', value: 96, color: 'secondary', status: 'Exceeds goal' },
    ],
  },
  '30d': {
    label: '30 days',
    windowLabel: 'vs previous 30 days',
    kpis: [
      { id: 'users', label: 'Active users', value: '48,920', trend: '+12.8%', direction: 'up', tone: 'primary', sparkline: [10800, 11400, 12200, 12900, 13600, 14520] },
      { id: 'sessions', label: 'Completed sessions', value: '142,600', trend: '+9.3%', direction: 'up', tone: 'success', sparkline: [21200, 22400, 23600, 24500, 25100, 25800] },
      { id: 'conversion', label: 'Course activation', value: '72.1%', trend: '+3.7%', direction: 'up', tone: 'secondary', sparkline: [67, 68.2, 69.5, 70.4, 71.2, 72.1] },
      { id: 'tickets', label: 'Open support queue', value: '14', trend: '11 fewer', direction: 'down', tone: 'warning', sparkline: [32, 28, 25, 21, 17, 14] },
    ],
    trafficCategories: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6'],
    trafficSeries: [
      { name: 'Web app', values: [7400, 7900, 8450, 8920, 9380, 9910] },
      { name: 'Mobile', values: [3400, 3500, 3750, 3980, 4220, 4610] },
    ],
    channelCategories: ['Direct', 'Search', 'Partner', 'Email'],
    channelSeries: [
      { name: 'Signups', values: [1680, 1340, 820, 610] },
      { name: 'Activated', values: [1240, 995, 615, 455] },
    ],
    planMix: [
      { label: 'Campus Pro', value: 58 },
      { label: 'Team', value: 27 },
      { label: 'Starter', value: 15 },
    ],
    goals: [
      { label: 'Onboarding completion', value: 89, color: 'success', status: 'On track' },
      { label: 'Weekly instructor reviews', value: 78, color: 'primary', status: 'On track' },
      { label: 'Accessibility audit score', value: 98, color: 'secondary', status: 'Exceeds goal' },
    ],
  },
  '90d': {
    label: '90 days',
    windowLabel: 'vs previous quarter',
    kpis: [
      { id: 'users', label: 'Active users', value: '138,400', trend: '+24.5%', direction: 'up', tone: 'primary', sparkline: [38200, 42100, 45600, 48920, 52400, 56100] },
      { id: 'sessions', label: 'Completed sessions', value: '418,900', trend: '+18.7%', direction: 'up', tone: 'success', sparkline: [61000, 65400, 69200, 72800, 74900, 75600] },
      { id: 'conversion', label: 'Course activation', value: '75.6%', trend: '+6.2%', direction: 'up', tone: 'secondary', sparkline: [68, 69.5, 71, 72.8, 74.1, 75.6] },
      { id: 'tickets', label: 'Open support queue', value: '11', trend: '19 fewer', direction: 'down', tone: 'warning', sparkline: [38, 31, 26, 20, 15, 11] },
    ],
    trafficCategories: ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'],
    trafficSeries: [
      { name: 'Web app', values: [24800, 27100, 29400, 31900, 34200, 36900] },
      { name: 'Mobile', values: [13400, 15000, 16200, 17020, 18200, 19200] },
    ],
    channelCategories: ['Direct', 'Search', 'Partner', 'Email'],
    channelSeries: [
      { name: 'Signups', values: [4920, 4180, 2640, 1950] },
      { name: 'Activated', values: [3780, 3190, 2010, 1480] },
    ],
    planMix: [
      { label: 'Campus Pro', value: 64 },
      { label: 'Team', value: 24 },
      { label: 'Starter', value: 12 },
    ],
    goals: [
      { label: 'Onboarding completion', value: 93, color: 'success', status: 'Exceeds goal' },
      { label: 'Weekly instructor reviews', value: 86, color: 'primary', status: 'On track' },
      { label: 'Accessibility audit score', value: 99, color: 'secondary', status: 'Exceeds goal' },
    ],
  },
}

const PERIOD_KEYS: readonly PeriodKey[] = ['7d', '30d', '90d']

/** Interactive Analytics Dashboard combining KPI stats, sparklines, charts, progress bars, chips, and period switcher. */
export function dashboardShowcasePreview(container: HTMLElement): () => void {
  let activePeriod: PeriodKey = '30d'

  container.innerHTML = `
    <section
      data-testid="dashboard-showcase"
      style="inline-size:100%;min-inline-size:0;display:grid;gap:1.25rem;box-sizing:border-box"
    >
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;flex-wrap:wrap">
        <div>
          <h3 style="margin:0;font-size:1.125rem">Workspace analytics</h3>
          <div style="display:flex;align-items:center;gap:0.5rem;margin-block-start:0.25rem;flex-wrap:wrap">
            <um-chip data-period-chip color="primary" variant="flat" size="sm"><span data-period-chip-text>Last 30 days</span></um-chip>
            <span data-window-note style="font-size:0.8125rem;color:var(--um-foreground-600)">vs previous 30 days</span>
          </div>
        </div>
        <div role="group" aria-label="Reporting period" style="display:flex;gap:0.5rem;flex-wrap:wrap">
          ${PERIOD_KEYS.map(key => `
            <um-button
              type="button"
              size="sm"
              data-period="${key}"
              color="${key === activePeriod ? 'primary' : 'default'}"
              variant="${key === activePeriod ? 'solid' : 'bordered'}"
              aria-pressed="${key === activePeriod ? 'true' : 'false'}"
            >${PERIOD_DATA[key].label}</um-button>
          `).join('')}
        </div>
      </div>

      <div
        data-kpi-grid
        style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr));gap:0.75rem;min-inline-size:0"
      >
        ${PERIOD_DATA[activePeriod].kpis.map(kpi => `
          <um-stat
            data-kpi="${kpi.id}"
            variant="card"
            tone="${kpi.tone}"
            label="${kpi.label}"
            value="${kpi.value}"
            trend="${kpi.trend}"
            direction="${kpi.direction}"
            accent-value
          >
            <um-sparkline
              data-kpi-spark="${kpi.id}"
              label="${kpi.label} trend"
              style="display:block;--sparkline-width:100%;--sparkline-height:2.25rem"
            ></um-sparkline>
          </um-stat>
        `).join('')}
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,20rem),1fr));gap:1rem;min-inline-size:0">
        <um-card shadow="sm">
          <um-card-body>
            <um-line-chart
              data-traffic-chart
              label="Active traffic by platform"
              description="Web and mobile users"
              height="240"
            ></um-line-chart>
          </um-card-body>
        </um-card>

        <um-card shadow="sm">
          <um-card-body>
            <um-bar-chart
              data-channel-chart
              label="Acquisition funnel by channel"
              description="Signups compared with activated accounts"
              height="240"
            ></um-bar-chart>
          </um-card-body>
        </um-card>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr));gap:1rem;min-inline-size:0">
        <um-card shadow="sm">
          <um-card-body>
            <um-donut-chart
              data-plan-chart
              label="Workspace plan share"
              description="Percentage of active workspaces"
              size="210"
            ></um-donut-chart>
          </um-card-body>
        </um-card>

        <um-card shadow="sm">
          <um-card-header>
            <strong style="font-size:0.9375rem">Quarterly targets</strong>
          </um-card-header>
          <um-card-body>
            <div data-goals-list style="display:grid;gap:1rem">
              ${PERIOD_DATA[activePeriod].goals.map((goal, index) => `
                <div data-goal-row="${index}" style="display:grid;gap:0.375rem">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem">
                    <span data-goal-name style="font-size:0.875rem;font-weight:500">${goal.label}</span>
                    <um-chip data-goal-chip color="${goal.color}" variant="flat" size="sm"><span data-goal-chip-text>${goal.status}</span></um-chip>
                  </div>
                  <um-progress
                    data-goal-progress
                    label="${goal.label}"
                    value="${goal.value}"
                    color="${goal.color}"
                    show-value-label
                    size="sm"
                  ></um-progress>
                </div>
              `).join('')}
            </div>
          </um-card-body>
        </um-card>
      </div>

      <p
        role="status"
        aria-live="polite"
        data-dashboard-status
        style="margin:0;font-size:0.875rem;color:var(--um-foreground-600)"
      ></p>
    </section>
  `

  const root = container.querySelector<HTMLElement>('[data-testid="dashboard-showcase"]')!
  const periodChipText = root.querySelector<HTMLElement>('[data-period-chip-text]')!
  const windowNote = root.querySelector<HTMLElement>('[data-window-note]')!
  const statusEl = root.querySelector<HTMLElement>('[data-dashboard-status]')!
  const lineChart = root.querySelector<UmLineChart>('[data-traffic-chart]')!
  const barChart = root.querySelector<UmBarChart>('[data-channel-chart]')!
  const donutChart = root.querySelector<UmDonutChart>('[data-plan-chart]')!
  const periodButtons = Array.from(root.querySelectorAll<HTMLElement>('[data-period]'))

  const abort = new AbortController()
  const { signal } = abort

  const renderPeriod = (period: PeriodKey) => {
    activePeriod = period
    const data = PERIOD_DATA[period]

    for (const btn of periodButtons) {
      const selected = btn.dataset.period === period
      btn.setAttribute('color', selected ? 'primary' : 'default')
      btn.setAttribute('variant', selected ? 'solid' : 'bordered')
      btn.setAttribute('aria-pressed', selected ? 'true' : 'false')
      btn.querySelector('button')?.setAttribute('aria-pressed', selected ? 'true' : 'false')
    }

    periodChipText.textContent = `Last ${data.label}`
    windowNote.textContent = data.windowLabel

    for (const kpi of data.kpis) {
      const stat = root.querySelector<HTMLElement>(`[data-kpi="${kpi.id}"]`)!
      stat.setAttribute('value', kpi.value)
      stat.setAttribute('trend', kpi.trend)
      stat.setAttribute('direction', kpi.direction)
      stat.setAttribute('tone', kpi.tone)
      const spark = root.querySelector<UmSparkline>(`[data-kpi-spark="${kpi.id}"]`)!
      spark.values = kpi.sparkline
    }

    lineChart.setAttribute('description', `Web and mobile users (${data.label})`)
    lineChart.categories = data.trafficCategories
    lineChart.series = data.trafficSeries

    barChart.setAttribute('description', `Signups compared with activated accounts (${data.label})`)
    barChart.categories = data.channelCategories
    barChart.series = data.channelSeries

    donutChart.items = data.planMix

    data.goals.forEach((goal, index) => {
      const row = root.querySelector<HTMLElement>(`[data-goal-row="${index}"]`)!
      row.querySelector('[data-goal-name]')!.textContent = goal.label
      const chip = row.querySelector<HTMLElement>('[data-goal-chip]')!
      chip.setAttribute('color', goal.color)
      row.querySelector<HTMLElement>('[data-goal-chip-text]')!.textContent = goal.status
      const progress = row.querySelector('[data-goal-progress]')!
      progress.setAttribute('label', goal.label)
      progress.setAttribute('value', String(goal.value))
      progress.setAttribute('color', goal.color)
    })

    statusEl.textContent = `Showing analytics for Last ${data.label}: ${data.kpis[0].value} active users, ${data.kpis[1].value} sessions.`
  }

  for (const button of periodButtons) {
    button.addEventListener('click', () => {
      const next = button.dataset.period as PeriodKey | undefined
      if (next && next in PERIOD_DATA) renderPeriod(next)
    }, { signal })
  }

  renderPeriod(activePeriod)

  return () => {
    abort.abort()
  }
}
