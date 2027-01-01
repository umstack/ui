# umstack.com and a forms library for every framework

Date: 2027-01-01

## Decision

The owner decided:

- **UMStack becomes a family of libraries with one root site**, an idea taken from TanStack. The UI library is the first
  member.
- **The domain is `umstack.com`.**
- **The second member is a forms library like [Conform](https://conform.guide), for every framework the UI library
  supports.** It is written from scratch and does not build on `@conform-to/*`. Conform officially supports only React.

## Still open

The agent proposed these; the owner has not confirmed them:

- The package name `@umstack/form`.
- Sites at `umstack.com` (root), `ui.umstack.com` and `form.umstack.com`.
- Whether the forms library lives in this repository or in its own.
- Releasing the UI packages before the forms library.
