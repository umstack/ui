# Import the umstack theme into Figma

This folder holds the umstack theme as Figma variables, in two files:

- [light.tokens.json](light.tokens.json): the light values
- [dark.tokens.json](dark.tokens.json): the dark values

Figma reads these files itself. You do not need a plugin.

## Before you start

- **Plan:** Figma documents this import for the Professional, Education, Organization, Government and
  Enterprise plans. The free Starter plan is not on the list, and it has no second mode for dark
  values. We have not tested what happens there.
- **Access:** you need edit access to the Figma file.

## First import

1. Download `light.tokens.json` and `dark.tokens.json` to your computer.
2. Open your design file in Figma and select **Variables** in the navigation bar on the left.
3. Create a new collection and name it `umstack`.
4. Select both files and drag them into the Variables view together. Figma makes one mode for each
   file. If you drop only one file, you get only one mode.
5. Check the mode names. Rename them to `Light` and `Dark` if needed.
6. Make sure `Light` is the left column, because the left column is the default mode. If it is not,
   right-click `Light` and select **Set as default**.
7. Compare a few values:

   | Variable | Light | Dark |
   | --- | --- | --- |
   | `color/background` | `#FFFFFF` | `#000000` |
   | `color/primary` | `#006FEE` | `#006FEE` |
   | `color/danger-solid` | linked to `color/danger-600` | linked to `color/danger-300` |
   | `dimension/radius-medium` | 12 | 12 |
   | `number/opacity-hover` | 80 | 90 |

The top of [not-exported.md](not-exported.md) says how many variables the collection should have.

## Update after a theme change

1. Get the new files.
2. In the Variables view, open the `umstack` collection.
3. Right-click the `Light` mode, select **Import mode** and open `light.tokens.json`.
4. Do the same for `Dark` with `dark.tokens.json`.

Figma updates the variables whose name and type match. Its help page does not say what happens to
variables that were added, renamed or removed, so check those by hand.

## Bring changes back from Figma

1. In Figma, export the mode you changed as a JSON file.
2. In this repository, see what the file would change:

   ```sh
   pnpm tokens:figma:import --light path/to/light.tokens.json --dark path/to/dark.tokens.json
   ```

3. Run it again with `--write` to put the values into `packages/core/src/css/theme.css`.
4. Run `pnpm tokens:figma` and `pnpm tokens:native`, then review the changed files.

Nothing is written when one value is wrong, for example a color where the theme has a size, or a link
to a variable that does not exist. Figma stores durations as plain numbers, so a plain number gets the
unit the theme uses: `px` for sizes and seconds for durations.

## How names and values change

The Figma name is the kind of value, then the CSS name without `--um-`. For example,
`--um-primary-500` becomes `color/primary-500`.

| In CSS | In Figma | Reason |
| --- | --- | --- |
| `hsl(...)`, `rgb(...)`, `#fff` | sRGB color with the same transparency | Figma accepts only sRGB and HSL |
| `0.875rem` | `14` | Figma accepts only `px`. We count `1rem` as 16 px, the browser default. |
| `250ms` | `0.25` | Figma accepts only seconds and stores a plain number |
| `.5` for opacity | `50` | Figma counts opacity from 0 to 100 |
| `var(--um-danger-600)` | a link to `color/danger-600` | Links inside one file are supported |

Only values written as `var(...)` in the CSS become links. For example, `--um-primary` and
`--um-primary-500` have the same light color, but the CSS does not connect them, so Figma does not
either.

## What is missing

[not-exported.md](not-exported.md) lists every value that is not in the files, with the reason:

- **Shadows:** create them as effect styles.
- **Easing curves:** Figma has easing variables, but its file import does not accept them. Create
  them by hand if you need them.
- **Animations:** Figma variables have no matching type.

The two durations arrive as plain numbers. Figma's motion settings use a separate timing variable in
milliseconds, so you may need to create those two by hand as well.

## For developers

The CSS in `packages/core/src/css/` is the only source. Do not edit the generated files.

```sh
pnpm tokens:figma           # write the files again after a theme change
pnpm tokens:figma --check   # fail if the files do not match the CSS
```

`node --test scripts/tests/*.test.mjs` runs the same check, so CI catches files that are out of date.
The files follow the [Design Tokens format, version 2025.10](https://www.designtokens.org/tr/2025.10/format/),
limited to what [Figma's import page](https://help.figma.com/hc/en-us/articles/15343816063383-Modes-for-variables)
lists. Renaming a CSS property also renames the Figma variable, which breaks the match on the next
update.

## Connect components with the code

To show `@umstack/react` code for a selected component, follow [code-connect.md](code-connect.md).
