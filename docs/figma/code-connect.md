# Connect Figma components with the code

[Code Connect](https://developers.figma.com/docs/code-connect/) shows the `@umstack/react` code of a component when a developer selects it in Figma. The files here are ready, but nothing is connected yet: that needs a component library in Figma and access to it.

## Steps for the owner

1. **Check the access.** Figma allows Code Connect on the Organization and Enterprise plans, with a full Design or Dev Mode seat.
2. **Have the components in Figma.** Create or import a library with components such as Button and Input, and publish it. The colors can come from [the token files](README.md).
3. **Paste the links.** Select a component in Figma and choose **Copy link to selection**. Put the link after the name of the component in [component-urls.json](component-urls.json). It must hold `node-id`. Leave `null` where there is no component, and add other names from `@umstack/react` as you need them.
4. **Create the files.**

   ```sh
   pnpm figma:connect
   ```

   This writes one file for each link into `docs/figma/code-connect/`. A file that exists is kept.
5. **Compare the names.** Open each file. Names such as `Variant`, `Size` and `Label` are a proposal. They must be the same as the property names of your component in Figma, so change the file where they differ.
6. **Create a token** in the Figma settings with the scope for writing Code Connect. Keep it out of the repository.
7. **Try, then publish.** Run these in the root of the repository:

   ```sh
   export FIGMA_ACCESS_TOKEN=...
   npx @figma/code-connect@2 connect publish --config docs/figma/figma.config.json --dry-run
   npx @figma/code-connect@2 connect publish --config docs/figma/figma.config.json
   ```

8. Commit `component-urls.json` and the new files.

## For contributors

- `scripts/figma-code-connect.mjs` holds the proposed properties for the most used components. Other components get an example without properties.
- The files are Code Connect templates (`.figma.ts`). Version 2 of the Figma command line tool does not read the older `.figma.tsx` files.
- `node --test scripts/tests/figma-code-connect.test.mjs` checks the links and compiles every example against `@umstack/react`. It does not contact Figma.
