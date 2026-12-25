import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CommentItem, CommentThreadOptions } from '../src/comment-thread.js'

export interface CommentThreadTestView {
  container: HTMLElement
  update: (props: Partial<CommentThreadOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

export const commentThreadSample: CommentItem[] = [
  {
    id: 'c1',
    author: 'Olena Kovalenko',
    authorRole: 'Reviewer',
    body: 'Please verify the syllabus dates.',
    time: '09:30',
    replies: [
      { id: 'c2', author: 'Taras Melnyk', body: 'Updated for September.', time: '09:45' },
    ],
  },
]

/** Shared contract suite proving identical CommentThread behavior across all seven adapters. */
export function commentThreadContract(adapter: string, mount: (props: CommentThreadOptions) => Promise<CommentThreadTestView>) {
  describe(`${adapter} CommentThread runtime`, () => {
    let view: CommentThreadTestView | undefined
    afterEach(async () => {
      await view?.destroy()
      view = undefined
      document.body.replaceChildren()
    })

    const setup = async (props: Partial<CommentThreadOptions> = {}) => {
      view = await mount({ comments: commentThreadSample, label: 'Syllabus review', ...props })
      await view.flush()
    }

    it('renders nested comments, toggles reply branches, and posts inline replies', async () => {
      const onReply = vi.fn()
      await setup({ onReply })

      expect(view!.container.querySelector('section.comment-thread')?.getAttribute('aria-label')).toBe('Syllabus review')
      expect(view!.container.querySelectorAll('.comment-thread-card')).toHaveLength(2)

      // Collapse replies
      view!.container.querySelector<HTMLButtonElement>('[data-comment-toggle-replies="c1"]')!.click()
      await view!.flush()
      expect(view!.container.querySelectorAll('.comment-thread-card')).toHaveLength(1)

      // Open inline reply and post
      view!.container.querySelector<HTMLButtonElement>('[data-comment-reply="c1"]')!.click()
      await view!.flush()
      const textarea = view!.container.querySelector<HTMLTextAreaElement>('[data-comment-reply-input]')!
      textarea.value = 'Looks good now'
      textarea.dispatchEvent(new Event('input', { bubbles: true }))
      view!.container.querySelector<HTMLFormElement>('[data-comment-reply-form="c1"]')!.dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      )
      await view!.flush()
      expect(onReply).toHaveBeenCalledWith({ parentId: 'c1', body: 'Looks good now' })
    })

    it('supports uncontrolled and controlled resolved state', async () => {
      const onResolveChange = vi.fn()
      await setup({ onResolveChange })

      view!.container.querySelector<HTMLButtonElement>('[data-comment-resolve-thread]')!.click()
      await view!.flush()
      expect(onResolveChange).toHaveBeenCalledWith({ resolved: true, commentId: null })
      expect(view!.container.querySelector('section.comment-thread')?.getAttribute('data-resolved')).toBe('true')
      expect(view!.container.querySelector('[role="status"]')?.textContent).toContain('resolved')

      // Controlled resolved=false
      await view!.update({ resolved: false })
      expect(view!.container.querySelector('section.comment-thread')?.getAttribute('data-resolved')).toBeNull()
      view!.container.querySelector<HTMLButtonElement>('[data-comment-resolve-thread]')!.click()
      await view!.flush()
      expect(onResolveChange).toHaveBeenLastCalledWith({ resolved: true, commentId: null })
      expect(view!.container.querySelector('section.comment-thread')?.getAttribute('data-resolved')).toBeNull()
    })
  })
}
