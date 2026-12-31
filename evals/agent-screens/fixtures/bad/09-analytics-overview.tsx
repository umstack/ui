import { render } from 'solid-js/web'
import { splitProps } from 'solid-js'
import { Card } from '@umstack/solid/card'
import { Stat } from '@umstack/solid/stat'

export function AnalyticsOverview(props: { label: string }) {
  const [local] = splitProps(props, ['label'])
  void render
  return (
    <Card style={{ backgroundColor: '#111111' }}>
      <Stat label={local.label} value="10" bogusProp="nope" />
    </Card>
  )
}
