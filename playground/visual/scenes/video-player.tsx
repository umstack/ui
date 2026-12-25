import { VideoPlayer } from '@umstack/react'
import { Col, col, type Scene } from '../scene'

const tracks = [
  { src: '/media/demo-en.vtt', srcLang: 'en', label: 'English', default: true },
  { src: '/media/demo-uk.vtt', srcLang: 'uk', label: 'Українська' },
]

const jsonTracks = JSON.stringify(tracks)

export default {
  react: () => (
    <Col>
      <VideoPlayer src="/media/demo-video.mp4" poster="/media/video-poster.svg" title="Linear Algebra — Week 1" duration={9} tracks={tracks} />
    </Col>
  ),
  web: col(
    `<um-video-player src="/media/demo-video.mp4" poster="/media/video-poster.svg" title="Linear Algebra — Week 1" duration="9" tracks='${jsonTracks}'></um-video-player>`,
  ),
} satisfies Scene
