import { CommentThread } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

const comments = [
  {
    id: 'c1',
    author: 'Olena Kovalenko',
    authorRole: 'Reviewer',
    body: 'Move the accessibility lab to Week 3 so students apply it before the project.',
    time: '10:12',
    replies: [
      { id: 'c2', author: 'Taras Melnyk', authorRole: 'Author', body: 'Updated Week 3 and moved the database workshop to Week 4.', time: '10:28', edited: true },
    ],
  },
]

export default {
  react: () => (
    <Pair>
      <CommentThread label="Syllabus review comments" comments={comments} />
      <CommentThread label="Syllabus review comments" comments={comments} defaultResolved />
    </Pair>
  ),
  web: pair(
    `<um-comment-thread style="display:block" label="Syllabus review comments" comments='${JSON.stringify(comments)}'></um-comment-thread>`,
    `<um-comment-thread style="display:block" label="Syllabus review comments" default-resolved comments='${JSON.stringify(comments)}'></um-comment-thread>`,
  ),
} satisfies Scene
