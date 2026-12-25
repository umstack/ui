import { AspectRatio, Container, Grid, Stack } from '@umstack/react'
import type { Scene } from '../scene'

const box = 'background: var(--um-primary-100); padding: 8px'
const boxStyle = { background: 'var(--um-primary-100)', padding: 8 }

export default {
  react: () => (
    <Stack gap={16}>
      <Stack direction="horizontal" gap={12} align="center" justify="between" wrap>
        <div style={boxStyle}>Start</div><div style={boxStyle}>End</div>
      </Stack>
      <Grid columns={3} gap={8}>
        <div style={boxStyle}>1</div><div style={boxStyle}>2</div><div style={boxStyle}>3</div><div style={boxStyle}>4</div>
      </Grid>
      <Container size="sm"><div style={boxStyle}>Container</div></Container>
      <div style={{ inlineSize: 160 }}><AspectRatio ratio="4 / 3"><div style={boxStyle}>4 / 3</div></AspectRatio></div>
    </Stack>
  ),
  web: `
    <um-stack gap="16">
      <um-stack direction="horizontal" gap="12" align="center" justify="between" wrap>
        <div style="${box}">Start</div><div style="${box}">End</div>
      </um-stack>
      <um-grid columns="3" gap="8">
        <div style="${box}">1</div><div style="${box}">2</div><div style="${box}">3</div><div style="${box}">4</div>
      </um-grid>
      <um-container size="sm"><div style="${box}">Container</div></um-container>
      <div style="inline-size: 160px"><um-aspect-ratio ratio="4 / 3"><div style="${box}">4 / 3</div></um-aspect-ratio></div>
    </um-stack>`,
} satisfies Scene
