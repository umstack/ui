import { Upload } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

export default {
  own: ['web'],
  react: () => (
    <Pair>
      <Upload label="Course outline" description="Select a PDF." hint="Up to 10 MB" required />
      <Upload label="Invalid" errorMessage="Choose a file" />
      <Upload label="Disabled" disabled />
    </Pair>
  ),
  web: pair(
    '<um-upload label="Course outline" description="Select a PDF." hint="Up to 10 MB" required></um-upload>',
    '<um-upload label="Invalid" error-message="Choose a file"></um-upload>',
    '<um-upload label="Disabled" disabled></um-upload>',
  ),
} satisfies Scene
