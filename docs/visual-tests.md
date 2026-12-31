# Visual regression tests

The suite draws every styled component and compares it with a committed image. It fails when a component looks different.

Each scene is drawn in light and dark by React and by Web Components, and by Angular where its extra elements can change the
look. All of them are compared with **one shared image**, so an adapter cannot drift away from the others unnoticed.

```sh
pnpm test:visual                 # compare with the committed images
pnpm test:visual -g button       # only scenes whose name matches
pnpm test:visual --update        # write new and changed images, then compare
pnpm test:visual --no-build ...  # reuse the last built page (only when no component or scene changed)
pnpm test:visual:a11y            # compare the high contrast and reduced motion scenes
```

Run it only on request, like the other browser tests. CI runs it as its own job, `visual regression`. The `a11y` scenes have no
committed images yet and do not run in CI.

A Mac needs Apple [`container`](https://github.com/apple/container); other systems need Docker that can run arm64 images.
The first run downloads the Playwright image (about 930 MB).

## When it fails

Open `playwright-report/visual/index.html`. In CI it is the `visual-differences-*` artifact. It shows the expected image,
the new image and the difference.

- **You did not mean to change the look:** fix the CSS or the markup.
- **You meant it:** run `pnpm test:visual --update`, look at every changed image, and commit the images with the change.

`--update` accepts whatever is on the screen, including a bug. Nobody has checked an image until a person or an agent has
opened it.

## Add a component

1. Create `playground/visual/scenes/<stylesheet-name>.tsx`. Copy a similar scene. It holds the same content twice: `react`
   and `web`.
2. For a second state, such as open or focused, add `<stylesheet-name>--<state>.tsx`. Use `steps` for real clicks, hovers and
   keys. Set `viewport` when the content leaves the page flow, as a dialog does.
3. Add `angular` only when the CSS depends on parent and child order (`>`, `:first-child`, `:nth-child`). Angular puts its own
   elements between them, so it can look different with the same stylesheet.
4. Run `pnpm test:visual --update -g <stylesheet-name>`, open the new images, and commit them.
5. If Web or Angular then fails against the shared image, first check that both halves of the scene ask for the same thing.
   If the component really looks different, add `own: ['web'],` on one line of the scene and run step 4 again. That gives
   it an image of its own, named `<scene>--web.png`.

An `own` entry marks a known difference, often a defect. When the difference is fixed, remove the entry and its images.

The suite fails when a file in `packages/core/src/css/` has no scene, when an image has no scene, and when all images
together exceed 5 MB.

## What keeps the images stable

- Images are made and compared only in the Playwright Linux arm64 container, on a Mac and in CI. macOS draws text and
  shadows differently, so an image made directly on a Mac would never match.
- The scene page uses the built packages, the optional `@umstack/core/css/preflight` reset, a bundled Inter font, a fixed
  size, the `en-US` locale, UTC, and a fixed clock (15 September 2026). Playwright stops animations.
- The comparison allows no changed pixels beyond Playwright's allowance for smoothed edges.
- The container version follows `@playwright/test`. After upgrading Playwright, run `--update` and review the images in the
  same commit.

## Not covered

Vue, Svelte, Solid and Remix share the stylesheets but are not drawn, and neither are components without the preflight reset.
Other browsers, right-to-left layout, forced colors, touch sizes and animation in motion are not drawn either.
