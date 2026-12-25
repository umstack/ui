import { AudioPlayer } from '@umstack/react'
import { Col, col, type Scene } from '../scene'

const markers = [
  { time: 0, label: 'Introduction' },
  { time: 3, label: 'Vector basis' },
  { time: 6, label: 'Practice tasks' },
]

const jsonMarkers = JSON.stringify(markers)

export default {
  react: () => (
    <Col>
      <AudioPlayer src="/media/demo-lecture.wav" title="Linear Algebra — Audio Notes" subtitle="Prof. Olena Koval" duration={9} markers={markers} />
    </Col>
  ),
  web: col(
    `<um-audio-player src="/media/demo-lecture.wav" title="Linear Algebra — Audio Notes" subtitle="Prof. Olena Koval" duration="9" markers='${jsonMarkers}'></um-audio-player>`,
  ),
} satisfies Scene
