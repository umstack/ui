# `@umstack/icons`

Tree-shakeable 24x24 stroke icon set containing only the icons needed by the umstack library and playground. Works across all seven frameworks with `"sideEffects": false`.

## Usage

- **Vanilla / SSR (`@umstack/icons`)**: `import { iconCheck, renderIconSvg, createIconElement } from '@umstack/icons'`
- **Web Components (`@umstack/icons/web`)**: `registerIcons([iconCheck]); registerUmIcon()` then `<um-icon name="check" size="20"></um-icon>`
- **React (`@umstack/icons/react`)**: `<UmIcon icon={iconCheck} size={20} />`
- **Vue (`@umstack/icons/vue`)**: `<UmIcon :icon="iconCheck" :size="20" />`
- **Remix (`@umstack/icons/remix`)**: `<UmIcon icon={iconCheck} size={20} />`
- **Solid (`@umstack/icons/solid`)**: `<UmIcon icon={iconCheck} size={20} />`
- **Svelte (`@umstack/icons/svelte`)**: `<span {@attach umIcon({ icon: iconCheck, size: 20 })}></span>`
- **Angular (`@umstack/icons/angular`)**: `mountUmIcon(hostElement, iconCheck, { size: 20 })`

An icon without `label` is decoration and hidden from screen readers. Give `label` when the icon alone carries the meaning.

On a server, `renderIconSvg`, React, Vue, Remix and Solid write the icon into the HTML. The Web, Svelte and Angular entries add it in the browser; use `renderIconSvg` when it has to be there before that.

Some shapes come from Feather (MIT) and Lucide (ISC). [LICENSES.md](LICENSES.md) lists the source of every icon and holds both notices.
