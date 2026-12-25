import { MarkdownEditor } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

const sample = '# Syllabus\n\nLearn **accessible UI** and *semantic HTML*.\n\n- [x] Week 1\n- [ ] Week 2'

export default {
  react: () => (
    <Pair>
      <MarkdownEditor label="Split mode" defaultValue={sample} defaultMode="split" rows={6} />
      <MarkdownEditor label="Preview mode" defaultValue={sample} defaultMode="preview" rows={6} />
      <MarkdownEditor label="Invalid" defaultValue="" errorMessage="Enter Markdown text." rows={4} />
    </Pair>
  ),
  web: pair(
    `<um-markdown-editor label="Split mode" default-value="${sample}" default-mode="split" rows="6"></um-markdown-editor>`,
    `<um-markdown-editor label="Preview mode" default-value="${sample}" default-mode="preview" rows="6"></um-markdown-editor>`,
    '<um-markdown-editor label="Invalid" error-message="Enter Markdown text." rows="4"></um-markdown-editor>',
  ),
} satisfies Scene
