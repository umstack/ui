# umstack and other libraries

Checked on 31 December 2026. Versions, licences and framework ranges come from npm. Component lists come from the
`llms.txt` file that each project publishes with its documentation. "No" means that the component is not in that list; an
example or another package may still cover it. Check the project's own site before you decide.

## Choose another library when

- you need years of production use, a large community or paid support. umstack is version 0.1.0;
- you must support older frameworks. umstack needs React 19.3, Vue 3.5, Svelte 5, Solid 2 or Angular 22, and MUI, Base UI
  and React Aria still accept React 17;
- your designers want to draw every part themselves. Ark UI, Base UI, Radix and React Aria have no style of their own;
- your product is React Native as well as web. HeroUI has a separate native library;
- you need one of the [missing components](#what-umstack-does-not-have).

umstack fits when one design has to work in several frameworks, when small downloads and native form controls matter, or
when you need Ukrainian texts and fields.

## Frameworks and licence

| Library | Version | Frameworks | Style | Licence |
| --- | --- | --- | --- | --- |
| umstack | 0.1.0 | Web Components, React, Vue, Svelte, Solid, Angular, Remix 3 | Ready, plain CSS | MIT |
| HeroUI | 3.2.9 | React 19 | Ready, Tailwind CSS 4 | Apache-2.0 |
| React Aria Components | 1.23.0 | React 16.8 to 19 | None | Apache-2.0 |
| Ark UI | 5.40.3 (Svelte 5.25.4) | React, Vue, Svelte, Solid | None | MIT |
| Base UI | 1.10.0 | React 17 to 19 | None | MIT |
| Radix | 1.10.1 | React 16.8 to 19 | None | MIT |
| shadcn/ui | 4.24.1 (CLI) | React | Ready, Tailwind CSS, copied into your project | MIT |
| Mantine | 9.9.3 | React 19.2 | Ready, plain CSS | MIT |
| Material UI | 9.6.0 | React 17 to 19 | Ready, Emotion | MIT; MUI X has paid parts |
| Chakra UI | 3.38.0 | React 18 and later | Ready, Emotion | MIT |
| Web Awesome | 3.16.0 | Web Components | Ready, plain CSS, shadow DOM | MIT; Pro is paid |

18 of the 99 elements in the Web Awesome documentation are not in its npm package. Among them are the combobox, the date
picker, the data grid and all charts.

## Components beyond the basics

Every library here has buttons, fields, dialogs, tabs and menus. The differences are in the larger parts.

| | umstack | HeroUI | React Aria | Ark UI | Base UI | shadcn/ui | Mantine | MUI | Web Awesome |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Date picker | Yes | Yes | Yes | Yes | No | Yes | Yes | MUI X | Pro |
| Colour picker | Yes | Yes | Yes | Yes | No | No | Yes | No | Yes |
| Tree view | Yes | No | Yes | Yes | No | No | Yes | MUI X | Yes |
| Long lists that draw visible rows only | Yes | No | Yes | No | No | No | No | MUI X | Pro |
| Charts | Yes | No | No | No | No | Yes | Yes | MUI X | Pro |
| Command palette | Yes | No | No | No | No | Yes | Yes | No | No |
| Rich text editor | Yes | No | No | No | No | No | Yes | No | Pro |
| File upload | Yes | No | Yes | Yes | No | No | Yes | No | Pro |
| Event calendar | Yes | No | No | No | No | No | Yes | MUI X | No |
| Kanban board | Yes | No | Example | No | No | No | No | No | No |
| Gantt chart | Yes | No | No | No | No | No | No | No | No |
| Product tour | Yes | No | No | Yes | No | No | Yes | No | No |
| Ukrainian phone, name and address fields | Yes | No | No | No | No | No | No | No | No |

HeroUI also sells Pro components, which are not counted here. In MUI X, virtual rows for large tables and trees need a paid plan, and its scheduler is a preview.

## Download size

The same six React parts from each library: button, text field with a label and an error, checkbox, select, dialog and
tabs. React itself is not counted. The numbers are JavaScript after esbuild and gzip, in kB (1000 bytes).

| Library | JavaScript |
| --- | ---: |
| umstack, native select | 15.1 |
| umstack, `RichSelect` instead | 22.0 |
| Radix (has no button or text field) | 46.6 |
| Ark UI (has no button) | 53.4 |
| Mantine | 62.8 |
| React Aria Components | 66.6 |
| Base UI | 70.1 |
| Material UI | 77.1 |
| HeroUI | 105.9 |
| Chakra UI | 117.0 |

Read them with care:

- **They are not equal in function.** The umstack `Select` and dialogs use what the browser already has. The others bring
  their own list, positioning and focus code, which can be styled further. `RichSelect` is
  the fairer match for their select.
- **CSS is separate.** The six umstack parts add 6.8 kB, and the same Mantine parts about 9 kB. The complete HeroUI
  stylesheet is 42.9 kB, but Tailwind can leave unused rules out. Material UI and Chakra UI make their CSS from the
  JavaScript above. Ark UI, Base UI, Radix and React Aria have no CSS, so yours comes on top.
- **Shared code is paid once.** The next components add less than the first six.

To repeat the measurement, make one file per library that re-exports the six parts and run:

```sh
esbuild file.jsx --bundle --minify --format=esm --target=es2022 \
  --external:react --external:react-dom --external:'react/*' --external:'react-dom/*' \
  --define:process.env.NODE_ENV='"production"' --outdir=out
gzip -9 -c out/file.js | wc -c
```

## What umstack does not have

Found by comparing the lists above with the umstack exports. The first four are in several of the libraries.

| Missing | Who has it |
| --- | --- |
| Context menu (right click) and menubar | Base UI, shadcn/ui, Radix; Mantine has a menubar, React Aria a context menu hook |
| Splitter with a movable border | Ark UI, Mantine, shadcn/ui, Web Awesome |
| Preview card that opens on hover | Ark UI, Base UI, Mantine, shadcn/ui |
| Slider with two handles for a range | Ark UI, Base UI, Mantine, React Aria, MUI |
| Text that turns into a field when pressed | Ark UI |
| Floating window that can be moved | Ark UI, Mantine |
| Radar, Sankey, candlestick and sunburst charts | Mantine; Web Awesome Pro has radar |

## What was not compared

Accessibility with real screen readers, speed in a browser, and quality of documentation. All these projects say that
they are accessible, and nothing here tests that claim, for umstack either.

## Sources

- npm registry, latest versions on the date above, and the file list of `@awesome.me/webawesome@3.16.0`
- [HeroUI](https://heroui.com/react/llms.txt), [React Aria](https://react-aria.adobe.com/llms.txt),
  [Ark UI](https://ark-ui.com/llms.txt), [Base UI](https://base-ui.com/llms.txt),
  [shadcn/ui](https://ui.shadcn.com/llms.txt), [Mantine](https://mantine.dev/llms.txt),
  [Material UI](https://mui.com/material-ui/llms.txt), [Web Awesome](https://webawesome.com/llms.txt)
- [MUI X licensing](https://mui.com/x/introduction/licensing/) and [MUI X overview](https://mui.com/x/)
