# Hosting of the docs site

The playground is the docs site at `https://ui.umstack.com`. Cloudflare Workers serves the built files of `playground/dist`
without a script, so requests are free. Settings: [wrangler.jsonc](../playground/wrangler.jsonc). Security and cache
headers: [_headers](../playground/public/_headers), which the build copies into `dist`.

## Deploy

1. Once per computer: `pnpm dlx wrangler@4.177.0 login`. Choose the account that holds `umstack.com`.
2. In a clean checkout of the commit to publish: `pnpm install --frozen-lockfile`, then `pnpm build`.
3. Trial run that uploads nothing: `pnpm docs:deploy --dry-run`.
4. Publish: `pnpm docs:deploy`.

The first deploy creates the DNS record and the certificate of `ui.umstack.com`. To go back to the version before:
`pnpm dlx wrangler@4.177.0 rollback --config playground/wrangler.jsonc`.

The site shows the components of the built commit. Publish it together with the npm release, so that visitors do not read
about components that they cannot install yet.

The root site `umstack.com` is in its own repository.
