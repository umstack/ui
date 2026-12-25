import { NavigationProgress } from '@umstack/react'
import { col, Col, type Scene } from '../scene'

export default {
  react: () => (
    <Col>
      <div style={{ inlineSize: '28rem' }}>
        <NavigationProgress position="static" useNavigationApi={false} value={35} color="primary" />
      </div>
      <div style={{ inlineSize: '28rem' }}>
        <NavigationProgress position="static" useNavigationApi={false} value={75} color="success" />
      </div>
    </Col>
  ),
  web: col(
    `<div style="inline-size:28rem"><um-navigation-progress position="static" use-navigation-api="false" value="35" color="primary"></um-navigation-progress></div>`,
    `<div style="inline-size:28rem"><um-navigation-progress position="static" use-navigation-api="false" value="75" color="success"></um-navigation-progress></div>`,
  ),
} satisfies Scene
