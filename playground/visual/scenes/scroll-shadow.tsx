import { ScrollShadow } from '@umstack/react'
import type { Scene } from '../scene'

const text = 'Algebra covers vectors, matrices and linear maps. '.repeat(12)

export default {
  react: () => <div style={{ blockSize: 120, display: 'grid' }}><ScrollShadow hideScrollBar>{text}</ScrollShadow></div>,
  web: `<div style="block-size: 120px; display: grid"><um-scroll-shadow hide-scrollbar label="Course text" style="min-block-size: 0">${text}</um-scroll-shadow></div>`,
} satisfies Scene
