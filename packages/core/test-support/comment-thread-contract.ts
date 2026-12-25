import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CommentItem, CommentReplyEvent, CommentThreadOptions } from '../src/comment-thread.js'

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
      expect(onReply).toHaveBeenCalledWith(expect.objectContaining({ parentId: 'c1', body: 'Looks good now' }))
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

    const find = <Element extends HTMLElement = HTMLElement>(selector: string) => view!.container.querySelector<Element>(selector)
    const click = async (selector: string) => { find(selector)!.click(); await view!.flush() }
    const write = async (selector: string, text: string) => {
      const field = find<HTMLTextAreaElement>(selector)!
      field.focus()
      field.value = text
      field.dispatchEvent(new Event('input', { bubbles: true }))
      await view!.flush()
      return field
    }
    const submit = async (selector: string) => {
      find(selector)!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
      await view!.flush()
    }
    const settle = async () => { for (let turn = 0; turn < 4; turn++) await view!.flush() }
    const answers = (id: string, author: string): CommentItem => ({ id, author, body: 'Done.' })

    it('keeps the unsent text, caret, and focus when a new comment arrives', async () => {
      await setup()
      const field = await write('[data-comment-root-input]', 'Half a thought')
      field.setSelectionRange(5, 5)
      await click('[data-comment-reply="c1"]')
      const reply = await write('[data-comment-reply-input]', 'Unsent reply')
      reply.setSelectionRange(3, 6)

      await view!.update({ comments: [answers('c0', 'Iryna Bondar'), ...structuredClone(commentThreadSample)] })
      expect(find('[data-comment-reply-input]')).toBe(reply)
      expect([reply.value, reply.selectionStart, reply.selectionEnd]).toEqual(['Unsent reply', 3, 6])
      expect(document.activeElement).toBe(reply)
      expect(find('[data-comment-root-input]')).toBe(field)
      expect(field.value).toBe('Half a thought')
      expect([...view!.container.querySelectorAll<HTMLElement>('[data-comment-id]')].map(card => card.dataset.commentId)).toEqual(['c0', 'c1', 'c2'])
    })

    it('keeps the text until a slow save succeeds', async () => {
      let finish!: () => void
      const saving = new Promise<void>(resolve => { finish = resolve })
      const onReply = vi.fn((event: CommentReplyEvent) => event.waitUntil(saving))
      await setup({ onReply })
      const field = await write('[data-comment-root-input]', 'Please check')
      await submit('[data-comment-root-form]')
      expect(field.value).toBe('Please check')
      expect(field.readOnly).toBe(true)
      expect(find('[data-comment-root-form] [type="submit"]')?.textContent).toBe('Posting…')
      expect(find('[role="status"]')?.textContent).toBe('')
      await submit('[data-comment-root-form]')
      expect(onReply).toHaveBeenCalledTimes(1)

      finish()
      await settle()
      expect(field.value).toBe('')
      expect(field.readOnly).toBe(false)
      expect(document.activeElement).toBe(field)
      expect(find('[role="status"]')?.textContent).toBe('Comment posted.')
    })

    it('shows an error and loses nothing when the save fails', async () => {
      await setup({ onReply: event => event.waitUntil(Promise.reject(new Error('offline'))) })
      await click('[data-comment-reply="c1"]')
      const field = await write('[data-comment-reply-input]', 'Important')
      await submit('[data-comment-reply-form="c1"]')
      await settle()
      expect(find('[data-comment-reply-input]')).toBe(field)
      expect([field.value, field.readOnly, field.getAttribute('aria-invalid')]).toEqual(['Important', false, 'true'])
      const error = find('[data-comment-reply-form] [role="alert"]')!
      expect(error.textContent).toBe('The comment was not posted. Try again.')
      expect(field.getAttribute('aria-describedby')).toBe(error.id)
    })

    it('does not send an empty reply, and keeps a draft that was only closed', async () => {
      const onReply = vi.fn()
      await setup({ onReply })
      await click('[data-comment-reply="c1"]')
      await write('[data-comment-reply-input]', '   ')
      await submit('[data-comment-reply-form]')
      expect(onReply).not.toHaveBeenCalled()
      expect(find('[data-comment-reply-form] [role="alert"]')?.textContent).toBe('Enter a comment before posting.')

      const field = await write('[data-comment-reply-input]', 'Draft')
      field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
      await view!.flush()
      expect(document.activeElement).toBe(find('[data-comment-reply="c1"]'))
      await click('[data-comment-reply="c1"]')
      expect(find<HTMLTextAreaElement>('[data-comment-reply-input]')?.value).toBe('Draft')
      await click('[data-comment-cancel-reply]')
      await click('[data-comment-reply="c1"]')
      expect(find<HTMLTextAreaElement>('[data-comment-reply-input]')?.value).toBe('')
    })

    it('moves focus to the next comment after the focused one is deleted', async () => {
      const comments = [answers('a', 'Olena'), answers('b', 'Taras'), answers('c', 'Iryna')]
      const onDelete = vi.fn()
      await setup({ comments, allowDelete: true, onDelete })
      const button = find('[data-comment-delete="b"]')!
      expect(button.getAttribute('aria-label')).toBe('Delete: Taras')
      button.focus()
      button.click()
      await view!.flush()
      expect(onDelete).toHaveBeenCalledWith('b')
      expect(document.activeElement).toBe(button)
      await view!.update({ comments: [comments[0]!, comments[2]!] })
      expect(document.activeElement).toBe(find('[data-comment-id="c"]'))
      expect(find('[role="status"]')?.textContent).toBe('Comment deleted.')
    })

    it('offers no delete button when deleting is not allowed', async () => {
      await setup({ allowDelete: false })
      expect(find('[data-comment-delete]')).toBeNull()
    })

    it('resolves one comment, and announces it when the owner agrees', async () => {
      const onResolveChange = vi.fn()
      await setup({ allowCommentResolve: true, onResolveChange })
      await click('[data-comment-resolve-item="c1"]')
      expect(onResolveChange).toHaveBeenCalledWith({ resolved: true, commentId: 'c1' })
      expect(find('[role="status"]')?.textContent).toBe('')
      await view!.update({ comments: [{ ...commentThreadSample[0]!, resolved: true }] })
      expect(find('[role="status"]')?.textContent).toBe('Comment marked as resolved.')
      expect(find('[data-comment-id="c1"]')?.textContent).toContain('Resolved')
      await click('[data-comment-resolve-item="c1"]')
      expect(onResolveChange).toHaveBeenLastCalledWith({ resolved: false, commentId: 'c1' })
    })

    it('links web addresses in a comment and nothing else', async () => {
      const body = 'See https://example.edu/plan_(2026), <img src=x onerror=alert(1)> and javascript:alert(1).'
      await setup({ comments: [{ id: 'x', author: 'Guest', body }] })
      const text = find('.comment-thread-text')!
      expect(text.textContent).toBe(body)
      expect([...text.children].map(child => [child.localName, child.getAttribute('href')])).toEqual([['a', 'https://example.edu/plan_(2026)']])
      expect(text.querySelector('a')?.rel).toContain('nofollow')
    })
  })
}
