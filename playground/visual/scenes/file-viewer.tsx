import type { CSSProperties } from 'react'
import { FileViewer } from '@umstack/react'
import { col, Col, type Scene } from '../scene'

const files = [
  { src: 'data:text/plain,Meet%20at%20the%20main%20hall%20at%2009%3A00.%0ABring%20a%20notebook.', name: 'notes.txt' },
  { src: '/budget.xlsx', name: 'budget.xlsx' },
]
const json = JSON.stringify(files)
const height = { '--file-viewer-block-size': '12rem' } as CSSProperties

// A PDF is drawn by the browser, not by this stylesheet, so it has no place here.
export default {
  react: () => (
    <Col>
      <div style={height}><FileViewer label="Text" files={files} /></div>
      <div style={height}><FileViewer label="Unsupported" files={files} defaultIndex={1} /></div>
    </Col>
  ),
  web: col(
    `<div style="--file-viewer-block-size:12rem"><um-file-viewer label="Text" files='${json}'></um-file-viewer></div>`,
    `<div style="--file-viewer-block-size:12rem"><um-file-viewer label="Unsupported" files='${json}' index="1"></um-file-viewer></div>`,
  ),
} satisfies Scene
