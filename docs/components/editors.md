# TextEditor, MarkdownEditor and CodeField

All three come from the main export and from their own subpaths in every adapter: `/text-editor`, `/markdown-editor`, `/code-field`. Pages that import other components do not load them. See the generated guides for one example per framework: [TextEditor](text-editor/AGENTS.md), [MarkdownEditor](markdown-editor/AGENTS.md), [CodeField](code-field/AGENTS.md).

## Clean HTML on your server

`TextEditor` cleans its start value, every edit, and every paste or drop, also during server rendering. That protects the person in front of the editor. It does not protect your application: anyone can send a request without the editor. **Clean the HTML on the server with a maintained sanitizer before you store it or show it to other people.** Allow only what the editor can produce: `p`, `br`, `strong`, `em`, `ul`, `ol`, `li`, `blockquote`, and `a` with `href` and `rel`.

The same rule applies to Markdown: the preview escapes raw HTML, but the submitted text is what the person typed. Turn off raw HTML in the renderer that shows it elsewhere.

## Forms

- `name` submits the HTML, the Markdown, or the code. An empty editor submits an empty string.
- `required` stops a native submit while the field is empty and moves the focus into it. A Markdown editor in preview mode opens its text first.
- `errorMessage` marks the field but does not stop a submit, so an answer of the server cannot lock the form. `validationBehavior="aria"`, or a form with `novalidate`, shows messages without blocking.
- A native reset brings back the start value. `disabled` leaves the field out of the form; `readOnly` keeps it in.
- `value` is controlled and `defaultValue` is not. A controlled owner may refuse or correct an edit, or answer later. The caret stays where it was typed.

## TextEditor

Formats: bold, italic, bulleted and numbered lists, links. Choose the buttons and their order with `features`. A removed feature also loses its shortcut.

| Keys (`Cmd` on Apple devices) | Action |
| --- | --- |
| `Ctrl+B`, `Ctrl+I` | Bold, italic |
| `Ctrl+Shift+8`, `Ctrl+Shift+7` | Bulleted list, numbered list |
| `Ctrl+K` | Link |
| `Ctrl+Z`, `Ctrl+Shift+Z`, `Ctrl+Y` | Undo, redo |
| `Enter`, `Shift+Enter` | New paragraph or item, new line |
| `Backspace` at the start of an item | Out of the list |

A shortcut follows the letter that the layout types, so it works on Dvorak and QWERTZ. On a layout without Latin letters, such as Ukrainian, it follows the physical key. `AltGr` characters are always typed.

Links accept `http`, `https`, `mailto`, `tel`, and addresses inside the site. Images, colours, sizes, tables, and headings are removed on paste; their text stays. Lists from Word and bold text from Google Docs are kept.

## MarkdownEditor

The preview supports headings, emphasis, code, quotes, nested lists, task lists, and links. Everything else, raw HTML included, is shown as text. A button without a selection inserts a sample text; translate it with `labels.sampleText` and `labels.sampleLinkText`.

## CodeField

Pass problems as `diagnostics` with a line, an optional column, a message, and a severity. Each problem has a mark beside its line (`×`, `!`, or `i`, not only a colour) and a button in the list. `F8` and `Shift+F8` go to the next and previous problem from the caret. A screen reader hears the number of problems with the field, and the message when the caret comes to a line. The list shows the first 100 problems.

`Tab` leaves the field. With `indentWithTab` it indents the code; `Escape` then `Tab` leaves, and a hint about it is announced on focus.

The numbers are one text, so typing does not slow down with thousands of lines. There is no syntax highlighting.

## Text and languages

All built-in text is English. Pass `labels` to translate it.
