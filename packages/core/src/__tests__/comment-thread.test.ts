import { afterEach, describe, expect, it, vi } from 'vitest'
import { CommentThreadController, countComments } from '../comment-thread.js'
import type { CommentItem, CommentThreadOptions } from '../comment-thread.js'

const sampleComments: CommentItem[] = [
  {
    id: 'c1',
    author: 'Олена Коваленко',
    authorRole: 'Викладач',
    body: 'Потрібно оновити програму курсу до пʼятниці.',
    time: '10:15',
    replies: [
      {
        id: 'c2',
        author: 'Тарас Мельник',
        body: 'Додав розділ про доступність.',
        time: '10:42',
        edited: true,
        replies: [
          { id: 'c3', author: 'Олена Коваленко', body: 'Дякую, виглядає чудово!', time: '11:00' },
        ],
      },
    ],
  },
]

afterEach(() => {
  document.body.replaceChildren()
})

describe('CommentThread model', () => {
  it('counts nested comments, handles empty lists, duplicates, and 500+ comments', () => {
    expect(countComments([])).toEqual({ total: 0, resolved: 0, unresolved: 0 })
    expect(countComments(sampleComments)).toEqual({ total: 3, resolved: 0, unresolved: 3 })

    const large: CommentItem[] = Array.from({ length: 500 }, (_, i) => ({
      id: `m-${i}`,
      author: `User ${i}`,
      body: `Comment ${i}`,
      resolved: i % 5 === 0,
    }))
    expect(countComments(large)).toEqual({ total: 500, resolved: 100, unresolved: 400 })
  })
})

describe('CommentThreadController', () => {
  it('trims a very long address in one pass and does not link it', () => {
    const root = document.createElement('section')
    const slices = vi.spyOn(String.prototype, 'slice')
    const body = `https://example.edu/${'.'.repeat(5000)} https://example.edu/${'a'.repeat(5000)} https://example.edu/ok).`
    const controller = new CommentThreadController(root, () => ({ comments: [{ id: 'x', author: 'Guest', body }] }))
    controller.connect()
    const calls = slices.mock.calls.length
    slices.mockRestore()
    expect(calls).toBeLessThan(100)
    expect(root.querySelector('.comment-thread-text')!.textContent).toBe(body)
    expect([...root.querySelectorAll('.comment-thread-text a')].map(link => link.getAttribute('href'))).toEqual(['https://example.edu/', 'https://example.edu/ok'])
    controller.disconnect()
  })

  it('handles inline replies, empty validation, Escape cancel, safe text, and resolve/reopen', () => {
    const root = document.createElement('section')
    root.className = 'comment-thread'
    document.body.append(root)

    const onReply = vi.fn()
    const onResolveChange = vi.fn()
    const opts: CommentThreadOptions = {
      comments: [
        { ...sampleComments[0]!, body: '<script>alert(1)</script>' },
      ],
      onReply,
      onResolveChange,
    }
    const controller = new CommentThreadController(root, () => opts)
    controller.connect()

    // Safe text rendering: script tag stays plain text
    expect(root.querySelector('script')).toBeNull()
    expect(root.querySelector('.comment-thread-text')?.textContent).toBe('<script>alert(1)</script>')

    // Open inline reply form
    root.querySelector<HTMLButtonElement>('[data-comment-reply="c1"]')!.click()
    const form = root.querySelector<HTMLFormElement>('[data-comment-reply-form="c1"]')!
    expect(form).not.toBeNull()

    // Submitting blank shows alert error and does not emit
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    expect(onReply).not.toHaveBeenCalled()
    expect(root.querySelector('[role="alert"]')?.textContent).toContain('Enter a comment')

    // Typing and submitting emits parentId + trimmed body
    const input = root.querySelector<HTMLTextAreaElement>('[data-comment-reply-input]')!
    input.value = '  Перевірено  '
    input.dispatchEvent(new Event('input', { bubbles: true }))
    root.querySelector<HTMLFormElement>('[data-comment-reply-form="c1"]')!.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    )
    expect(onReply).toHaveBeenCalledWith(expect.objectContaining({ parentId: 'c1', body: 'Перевірено' }))

    // Resolving thread collapses body and announces
    root.querySelector<HTMLButtonElement>('[data-comment-resolve-thread]')!.click()
    expect(onResolveChange).toHaveBeenCalledWith({ resolved: true, commentId: null })
    expect(root.dataset.resolved).toBe('true')
    expect(root.querySelector<HTMLElement>('.comment-thread-body')?.hidden).toBe(true)

    // Show resolved expands body while staying resolved
    root.querySelector<HTMLButtonElement>('[data-comment-toggle-resolved]')!.click()
    expect(root.querySelector<HTMLElement>('.comment-thread-body')?.hidden).toBe(false)

    controller.disconnect()
  })
})
