import { afterEach, describe, expect, it } from 'vitest'
import { htmlDifference } from '../../test-support/html-difference.js'
import { normalizeAdapterHtml } from '../../test-support/html-parity.js'

afterEach(() => document.body.replaceChildren())

function normalize(html: string) {
  const container = document.createElement('div')
  container.innerHTML = html
  document.body.replaceChildren(container)
  return normalizeAdapterHtml(container)
}

describe('normalizeAdapterHtml', () => {
  it.each([
    ['a custom element without a class', '<um-button><button type="button">Save</button></um-button>', '<button type="button">Save</button>'],
    ['comments, attribute order and white space', '<p title="a" class="b a"><!--v-if-->\n Saved  <!--]--></p>', '<p class="a b" title="a">Saved</p>'],
    ['generated ids', '<label for="v-0-1">Name</label><input id="v-0-1">', '<label for=":r3:">Name</label><input id=":r3:">'],
    ['an ARIA default', '<button aria-disabled="false">Save</button>', '<button>Save</button>'],
    ['a role the element has', '<hr role="separator">', '<hr>'],
    ['an empty hidden part', '<p>Saved</p><p hidden></p>', '<p>Saved</p>'],
    ['a data attribute that no style reads', '<button class="btn" data-listener="7">Save</button>', '<button class="btn">Save</button>'],
    ['a size that the styles use without the attribute too', '<div class="textarea-wrapper" data-size="md"></div>', '<div class="textarea-wrapper"></div>'],
  ])('treats %s as no difference', (_, first, second) => {
    expect(normalize(first)).toBe(normalize(second))
  })

  it.each([
    ['text', '<button>Save</button>', '<button>Send</button>'],
    ['the element', '<button>Save</button>', '<div>Save</div>'],
    ['a role', '<div role="alert">Saved</div>', '<div>Saved</div>'],
    ['an accessible name', '<nav aria-label="Pages"></nav>', '<nav></nav>'],
    ['an expanded state', '<button aria-expanded="false">Menu</button>', '<button>Menu</button>'],
    ['a disabled control', '<input disabled>', '<input>'],
    ['a class', '<p class="alert-title">Saved</p>', '<p>Saved</p>'],
    ['a value that the styles read', '<div class="badge" data-show-outline="false"></div>', '<div class="badge"></div>'],
    ['a Tab stop', '<button tabindex="-1">Clear</button>', '<button>Clear</button>'],
    ['visible content', '<p hidden>Saved</p>', '<p>Saved</p>'],
    ['the target of a reference', '<p id="a">One</p><p id="b">Two</p><input aria-describedby="a">', '<p id="a">One</p><p id="b">Two</p><input aria-describedby="b">'],
    ['a reference to nothing', '<p id="a">One</p><input aria-describedby="a">', '<p>One</p><input aria-describedby="a">'],
  ])('reports %s', (_, first, second) => {
    expect(normalize(first)).not.toBe(normalize(second))
  })

  it('reads the current value of a control', () => {
    const container = document.createElement('div')
    container.innerHTML = '<input value="old"><input type="checkbox">'
    const [text, checkbox] = container.querySelectorAll('input')
    text!.value = 'new'
    checkbox!.checked = true
    expect(normalizeAdapterHtml(container)).toBe('<input value="new">\n<input checked type="checkbox" value="on">\n')
  })
})

describe('htmlDifference', () => {
  it('lists only the changed lines', () => {
    expect(htmlDifference('<p>\n  One\n</p>\n', '<p>\n  One\n</p>\n')).toEqual([])
    expect(htmlDifference('<p>\n  One\n</p>\n', '<p>\n  Two\n</p>\n')).toEqual(['- One', '+ Two'])
  })

  it('does not count the content of an extra wrapper as changed', () => {
    expect(htmlDifference('<p>\n  One\n</p>\n', '<div>\n  <p>\n    One\n  </p>\n</div>\n')).toEqual(['+ <div>', '+ </div>'])
  })

  it('accepts a custom element for a plain wrapper, but asks for the role of an element that has a meaning', () => {
    expect(htmlDifference('<div class="a">\n  One\n</div>\n', '<um-host class="a">\n  One\n</um-host>\n')).toEqual([])
    expect(htmlDifference('<h2 class="a">\n  One\n</h2>\n', '<um-host aria-level="2" class="a" role="heading">\n  One\n</um-host>\n')).toEqual([])
    expect(htmlDifference('<h2 class="a">\n  One\n</h2>\n', '<um-host class="a">\n  One\n</um-host>\n')).toHaveLength(4)
  })
})
