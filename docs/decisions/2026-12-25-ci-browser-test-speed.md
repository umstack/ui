# Faster browser tests in CI

Date: 2026-12-25

## Decision

- CI starts one Playwright worker per vCPU (`workers: '100%'` in `playwright.config.ts`) instead of one in total.
- `.github/actions/verify/action.yml` downloads only the Chromium headless shell.
- `playground/vite.config.ts` prepares the React and Remix JSX development runtimes at start.
- CI also uses Playwright's `github` reporter, so a test that passes only on a retry is named on the run page.

Test files, retries (2), the Node 24 and 26 legs, job names and workflow permissions stay the same.

## Reasoning and boundaries

`pnpm test:e2e` is the longest step of `ci`, nightly and release runs. `workers: 1` came with the scaffold
(`95eafc0`); no flaky run led to it.

Local measurements on a 20-core Mac under heavy load (load average 115-308), 710 tests, no retries:

| Workers | Time | Failed |
| --- | --- | --- |
| 1 | about 820 s (sum of test times, not run) | |
| 2 | 449 s | 8 |
| 4 | 247 s | 6 |

- Six tests fail at every worker count, also alone with 1 worker: Carousel in `e2e/visual-catalog.spec.ts` (4), the
  `maxlength` test in `e2e/input-otp.spec.ts`, and catalog search in `e2e/playground-navigation.spec.ts`. They need
  their own fix.
- Two more failed once in the run with 2 workers: Svelte Pagination cleanup and ScrollShadow keyboard scrolling. They
  passed with 4 workers, and 28 repeats of each passed. The cause is unknown; a lost click and a lost key press under
  load are likely. If they return in CI, look at the tests before lowering the worker count.
- The dev server is shared by all workers. CI starts it without Vite's dependency cache, and Vite found two JSX runtimes
  only when the first pages asked for them. It then reloaded every open page. In cold runs of 26 tests this lost tests in
  2 of 3 runs with 4 workers and in 0 of 3 with 1 worker. With both names in `optimizeDeps.include`, 3 of 3 runs with
  4 workers passed. A new framework adapter may need its runtime added there.

Playwright [recommends one worker in CI](https://playwright.dev/docs/ci#workers) for stability. We depart from it because
the suite is large, each test has its own browser state, and apart from the reload above no failure was traced to running
in parallel. To go back, set `workers: 1`.

Full Chromium is a 218 MB download that headless runs do not start. A headed run or `channel: 'chromium'` in CI
would need it back.

Refused:

- **Skipping repeated type checks and builds** (`pnpm typecheck` and three `test` scripts rebuild what `pnpm build` just
  made): about 16 s of CPU time for each leg. A check would then depend on another package's `build` script.
- **Caching browsers:** Playwright [advises against it](https://playwright.dev/docs/ci#caching-browsers).
- **Moving browser tests to their own job:** it repeats checkout, installation and build in each leg.

Open: serving the built playground instead of `pnpm dev` halved CPU time for 78 tests (68 s to 37 s). It changes what
the tests run against, and `e2e/angular-metadata-visual.spec.ts` needs a page that the build does not contain.

## Verification

Workflow YAML parsed, and script tests and the component guide check passed. With the committed settings, a cold server,
4 workers and no retries, the full suite of 758 tests took 2.6 minutes on the same Mac at a lower load: 752 passed, only
the six known tests failed, and the server never reloaded. Not verified: a real CI run. The local times are not CI times.
