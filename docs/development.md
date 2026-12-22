# Development

This document collects development-facing setup and workflow notes for the template.

## Agent Context

The template vendors the ASDLC knowledge base in `.asdlc/`.

- Start with `.asdlc/SKILL.md` for ASDLC concepts, patterns, and practices.
- Use `AGENTS.md` as the Codex-native context anchor for this repo.

## Prerequisites

- Local development in this template targets macOS. The documented commands assume a macOS shell environment and are not maintained as a cross-platform baseline.
- Run `nvm use` before `npm install` or any other development command so your shell uses the Node.js version mirrored in `.nvmrc`, which also keeps the bundled npm release inside the repo's supported npm 11 range.
- Install dependencies with `npm install`.
- Installation configures the repo-managed Git hook path and enables affected-file guardrails unless a different hook path is already configured. In that case the path is preserved and a warning asks the user to integrate the guardrails with their existing hooks.
- The exact Node.js version is pinned in `package.json`, mirrored in `.nvmrc` for `nvm` users, and read directly by CI through `actions/setup-node`.
- The repo requires npm 11 in `package.json` but does not pin one exact patch release. Local development, CI, and platforms such as Cloudflare may use different npm 11 patch versions as long as they stay inside the supported major range.
- Copy `.dev.vars.example` to `.dev.vars` and replace placeholder values when a project needs local secrets.

The repo pins CLI tooling in `devDependencies`, including Wrangler for Cloudflare-based experiments. Prefer invoking those tools through `npx` or repo scripts so the project version is used instead of a global install.

### Time-sensitive session warm-up

Before a lecture, workshop, release rehearsal, or other time-sensitive local session, warm every slow dependency path from the exact checkout and network you will use:

```bash
nvm use
npm install
npm run playwright:install
npm run capabilities:verify
npm run capabilities:verify:browser
```

Allow time for registry access and browser downloads. These commands reuse the normal npm, pnpm and Playwright caches.

### Commands

- Rebuild the generated stylesheet manually with `npm run build:css`.
- Run the fast local gate with `npm run quality:gate:fast`.
- Run the baseline quality gate with `npm run quality:gate`.
- Run executable capability-kit fast verification directly with `npm run capabilities:verify` when iterating on application kit files and manifests; run the synthetic standard-adopter browser lane with `npm run capabilities:verify:browser`.
- Run the deep local gate with incremental mutation testing using `npm run quality:gate:deep`.
- Run advisory codebase readability diagnostics with `npm run diagnostics:codebase`.
- Run the shipped runtime dependency audit with `npm run security:audit`.
- Start the local Worker with `npm run dev`.
- Install the Playwright browser with `npm run playwright:install`.
- Run end-to-end tests with `npm run e2e`.
- Run unit and integration tests with `npm test`.
- Run tests related to affected runtime or unit test files with `npm run test:affected`.
- Run the unit coverage gate with `npm run test:coverage`.
- Run full mutation tests with `npm run mutation`.
- Run incremental mutation tests with `npm run mutation:incremental`.
- Run the deployment readiness preflight with `npm run preflight`.
- Run TypeScript checks with `npm run typecheck`.
- Run Lighthouse with `LIGHTHOUSE_URL=http://127.0.0.1:8787 LIGHTHOUSE_SERVER_COMMAND="npm run dev" npm run lighthouse`.
- Run JavaScript and TypeScript correctness linting with `npm run lint`.
- Format the repo with `npm run format`.
- Check formatting with `npm run format:check`.

### Readiness Checks

Use targeted checks while iterating, then run the checks that match the change before proposing or landing it:

- Docs-only changes: `npm run format:check`
- JavaScript or TypeScript changes: `npm run lint`
- TypeScript or typed tooling changes: `npm run typecheck`
- Runtime `src/` changes while iterating: `npm run typecheck` and `npm run test:affected`
- Browser behavior or UI changes: `npm run quality:gate`
- Extreme source-file or flat-directory growth: `npm run quality:structure`
- Readability, complexity, duplication, or cleanup review: `npm run diagnostics:codebase`
- Baseline readiness for non-documentation changes: `npm run quality:gate`
- Run `npm ci` before `npm run quality:gate` for package metadata, lockfile or installation changes.
- For optional workflow replay or additional mutation feedback see the [Local CI kit](../.capabilities/local-ci/README.md) and [mutation recipe](../.capabilities/mutation-testing/recipes/npm.md).

`npm run preflight` checks the active Node and npm versions against `package.json`, verifies the repo-pinned Wrangler binary and current authentication, generates binding types into a disposable operating-system temporary directory, and runs `wrangler deploy --dry-run` with automatic provisioning disabled. It does not deploy or create Cloudflare resources, and it suppresses child command output so account identities are not printed in the summary. Existing Wrangler build hooks may still refresh their already documented outputs, such as `.generated/styles.css`.

The starter Worker and Room State verifier use compatibility date `2026-09-04`. Cloudflare enables Node.js compatibility by default for dates on or after `2026-08-04`, so `wrangler.jsonc` deliberately carries both opt-out flags. Local scripts and tests may use Node; the deployed starter Worker does not adopt Node runtime APIs.

The template now ships with a minimal Worker stub in `src/worker.ts`. `npm run dev` starts it on `http://127.0.0.1:8787`, and Playwright uses `npm run e2e:server` on `http://127.0.0.1:8788` so browser tests can run without extra setup. Both commands inherit the user's normal `HOME`; it is not a Wrangler control variable. The e2e server forces Chokidar polling mode to avoid file-watcher exhaustion in macOS-hosted local runs while preserving the normal `npm run dev` developer loop. API modules live under `src/api/`, view modules live under `src/views/`, and tests are colocated under `src/`.

GitHub Actions runs fast checks, browser tests and full mutation testing in separate jobs. Each uses `npm ci` and the Node version from `package.json`. The fast job also verifies repository shape and capability kits. The browser job uses the matching Playwright image.

In parallel with fast checks, `classify` runs `scripts/classify-expensive-ci.mjs` once with the Ubuntu runner's Node runtime. Only a successful `false` result skips the browser and mutation jobs before runner allocation. Moving a runtime file into `docs/` counts as a runtime deletion. Unknown paths, missing ranges and classification failures run both jobs. Optional workflow replay can now include full mutation testing.

The starter UI now follows the same Tailwind v4 baseline shape as `thesis-journey-tracker`: Tailwind input lives in `src/tailwind-input.css`, generated CSS is written to `.generated/styles.css`, and Wrangler runs `npm run build:css` automatically before local development.

The Lighthouse setup is also generic, but the Worker stub gives it a concrete local target. Use `LIGHTHOUSE_URL=http://127.0.0.1:8787 LIGHTHOUSE_SERVER_COMMAND="npm run dev" npm run lighthouse`. Reports cover performance, accessibility, best practices, and SEO in mobile and desktop modes and are written to `reports/lighthouse/`. Configure the performance floor with `LIGHTHOUSE_MIN_PERFORMANCE_SCORE` and the other category floors with `LIGHTHOUSE_MIN_QUALITY_SCORE`.

Playwright `1.66.0` and its matching CI image passed screenshot tracing and full mobile and desktop Lighthouse audits with screenshots enabled in a Linux ARM64 container on a macOS ARM64 host. Playwright `1.63.0`'s Chromium had crashed when screenshot tracing started, as documented in [ADR-068](adrs/implemented/ADR-068-verify-browser-screenshot-tracing.yaml). `src/browser-tracing.e2e.ts` guards both the headless shell and full Chromium through the normal browser gate, reading screenshot events in memory without adding report files. Before refreshing Playwright again, run this regression and full mobile/desktop Lighthouse audits in the matching Linux ARM64 image with screenshots enabled; disabling screenshot collection does not verify the audit runtime.

The Vitest setup is generic as well. `vitest.config.ts` targets colocated `src/**/*.test.ts` files while excluding `src/**/*.e2e.ts`. The default `npm test` command uses `--passWithNoTests` so the template remains usable before a project adds its first test file.

The coverage gate is stricter than the basic test run. `npm run test:coverage` measures the root Node-oriented runtime `src/**` code with the V8 provider, writes reports to `reports/coverage/`, and enforces high thresholds once a project actually has `src/` code. Worker-runtime Vitest projects use Istanbul because native V8 coverage is unsupported there. When the Browser Static Assets kit is installed, `src/browser/**` is excluded from unit coverage and owned by mandatory Playwright coverage. Colocated unit tests, end-to-end tests, and test-support files do not count as source files for the gate's skip-or-fail logic. `npm run test:affected` runs Vitest related tests for affected runtime files and directly runs affected unit test files. It falls back to `npm run test:coverage` when affected files include test environment inputs or when affected runtime files have no related tests.

Mutation testing uses Stryker with Vitest and the TypeScript checker. `npm run mutation` performs a full mutation run against runtime `src/**/*.ts` files while excluding declarations, unit tests, end-to-end tests, and `src/test-support.ts`. `npm run mutation:incremental` enables Stryker incremental mode so repeated deep local runs can reuse previous mutant results while still producing a complete mutation report. The Vitest runner uses Stryker's per-test coverage analysis and related-test narrowing, so each mutant runs against the tests Stryker can associate with the mutated file instead of blindly rerunning the whole suite. Stryker worker concurrency is set to `50%` so local mutation testing can use parallel workers without assuming a fixed core count or monopolizing a developer machine. The isolated GitHub mutation job overrides this with `--concurrency 100%` to use the runner fully and shorten the workflow critical path. Mutation reports and Stryker incremental data are written under `reports/`, and Stryker's temporary `.stryker-tmp/` sandbox must stay untracked.

`tsconfig.json` covers repo-level `.ts` files and `src/**/*.ts`. `npm run typecheck` runs TypeScript 7.1.2 through `typescript-7`. Keep `typescript` pinned to `@typescript/typescript6` for Stryker's default checker and the browser kits that use `ts.transpileModule` ([ADR-069](./adrs/implemented/ADR-069-adopt-typescript-7-typechecking.yaml)).

Vitest and its coverage providers are aligned at `5.1.2`; the Room State kit's `@cloudflare/vitest-plugin` `1.11.3` and Stryker Vitest runner `10.2.0` support that major. Keep those packages aligned when updating capability manifests and installation recipes. The Room State kit declares no Containers; plugin `1.11.3` starts any Containers an adopting project configures, as described in the [kit's installation recipe](../.capabilities/room-state/recipes/npm.md). Playwright's package and browser CI image must also move together. A full `npm audit` checks development tooling that the normal shipped-runtime audit omits.

Oxlint provides the baseline JavaScript and TypeScript correctness lint. `npm run lint` uses Oxlint's default rules, treats warnings as failures, and stays separate from both Prettier formatting and TypeScript project checking. The affected-file guardrail scopes Oxlint to changed JavaScript and TypeScript files during iteration and pre-push checks.

`npm run format:check` uses Prettier's experimental fast CLI with a content cache at `.cache/prettier`. It checks the same project-owned files on a cold run and detects content changes even when timestamps match. The affected-file check uses the standard CLI, which rejects explicitly named symlinks. The copyable quality-gate kit runs its fast CLI check without a cache.

Prettier formats project-owned code and documentation. The committed `.prettierignore` excludes duplicated `.github/skills/` content and vendored `.codex/skills/**/references/` material so the fast gate does not repeatedly format externally maintained skill documentation. Project-owned skill entry points remain in the formatting baseline.

Fallow provides advisory codebase readability diagnostics. `npm run diagnostics:readability` runs a changed-code audit for complexity, duplication, dependency hygiene, and cleanup findings while relaxing CRAP-score noise from untested tooling scripts. `npm run diagnostics:health` reports whole-repo health scoring, hotspots, refactoring targets, and advisory public-signature type coupling. `npm run diagnostics:codebase` runs both. These commands use Fallow's best-effort type-aware mode for exact-symbol evidence while leaving compiler diagnostics to `npm run typecheck` and local lint rules to Oxlint.

`npm run quality:structure` scans production JavaScript and TypeScript under the roots configured in `.architecture-check.json`. It fails when a non-exempt source file exceeds 1,000 lines or one directory contains more than 40 direct source files. These intentionally generous limits are smoke alarms: use `$architecture-review` and the Fallow diagnostics to evaluate ownership before expanding the capability. Intentional exceptions must name the exact file or directory and include a rationale in the config.

`npm run diagnostics:map` generates a read-only interactive treemap and import graph at `.fallow/codebase-map.html`; open that file in a browser after generation. Repository scripts pass `--no-cache` to Fallow. The optional navigation index is maintained separately in the same ignored directory.

The project Fallow config ignores `typescript-7` because the typecheck script executes that aliased compiler directly from `node_modules` rather than importing it, and ignores the Stryker API package referenced only through tooling JSDoc types.

### Code navigation

Start with a name fragment, then use an exact symbol to see its declaration and references:

```sh
npm run diagnostics:explore -- health
npm run diagnostics:explore -- createHealthResponse
npm run diagnostics:explore -- orderRevisions
```

`health` suggests `src/api/health.ts:createHealthResponse`. Querying `createHealthResponse` shows the use in `src/worker.ts` and the test. Follow the caller with `handleRequest`. The private `orderRevisions` helper leads back to `resolveRuleHistories` in the ADR tooling.

Exact exports take priority over same-named locals. Choose a listed `file:symbol` if the name is ambiguous. For repeated local names in one file, copy the suggested `file:symbol@line,column` (one-based). A wildcard re-export resolves to the original declaration. Named re-exports remain separate targets. When no exact name matches, the command suggests up to ten case-insensitive matches, with prefixes before substrings.

The command builds an in-memory TypeScript 6 language service from JavaScript and TypeScript files listed by Fallow. It resolves relative imports within that set, including aliases. It omits dependency declarations, standard libraries and project-specific path mappings. Use the full project language server for those cases. The report shows a limited number of reference lines and clips long lines. For exports, a separate Fallow section shows direct importers, dependencies and unresolved names. Dependency snippets use text matching and can include unrelated names. An unresolved name can be a local function or a platform API.

For a longer import path or a summary of one file, use the installed CLI:

```sh
node_modules/.bin/fallow trace --path src/worker.ts src/api/health.ts --no-cache
node_modules/.bin/fallow inspect --file src/worker.ts --no-cache
```

Use **Find References** in a TypeScript language client to distinguish symbols with the same name. Clients that support custom stdio servers can launch `node ./node_modules/typescript-7/bin/tsc --lsp --stdio` from the project root. The root TypeScript project covers root `.ts` files and `src/**/*.ts`. Search scripts and hidden `.capabilities/` sources directly when checking coverage outside that project. Fallow skips hidden directories by default.

The installed `node_modules/.bin/fallow-mcp` also exposes traces to compatible agent clients. No client setup is required for the CLI. Fallow's separate `fallow-type-aware` companion is absent from the baseline install. Best-effort diagnostics can fall back to syntax; `--symbol-impact` requires the matching companion.

#### Optional navigation index

For repeated lookups in one checkout, run `npm run diagnostics:index` to create or refresh `.fallow/navigation.sqlite`. This enables automatic reuse by `diagnostics:explore` in that checkout. A fresh clone runs live lookups until you create the index.

- `npm run diagnostics:index -- --status` checks the database and reports freshness, file count, declaration count and cached reference sets. It never creates or refreshes the database.
- `npm run diagnostics:index -- --clear` removes only the navigation database and returns the checkout to live lookups. The Fallow map stays in place.

The index contains project-relative paths, symbol names, locations and a content fingerprint. It stores no source bodies. Partial searches use the declarations immediately. An exact lookup computes references on first use and saves the locations. Each query checks Fallow's current file inventory and file contents. A change rebuilds the declarations and invalidates **all** reference sets, including those in unchanged importers. Fallow traces still run live.

If SQLite is busy or damaged, exploration warns and runs a live lookup. For persistent errors, stop other navigation commands, clear the database and run `npm run diagnostics:index` again. The quality gate works without a local index.

### Template maintenance

The README includes a committed application screenshot at `docs/screenshots/home.png`. Refresh that asset manually when the starter UI changes materially, but keep screenshot capture out of the automated development loop, CI, and remote workflows.

Template update packs live under `.template/updates/`. Use them to port later template maintenance changes into projects that already use this template or one of its capability kits. Each pack has metadata, a migration guide, and a focused patch to try first; when the patch does not apply cleanly, use the guide to adapt the change to the target project's conventions.

## External-Service Evaluation and Timing

Use the [feature spec](../specs/README.md#external-service-features) to set application-specific quality, latency, and reliability criteria before integrating an external service. The template supplies conventions, not a default number of seconds, telemetry service, or shared timing abstraction.

### Evaluate Before Building the Full Interaction

Exercise a small representative set through the intended dependency path early: ordinary requests, larger valid requests, and plausible failure cases. Use synthetic or otherwise approved evaluation inputs. Keep live evaluation deliberate and outside CI; use fake dependencies for repeatable failure and timeout checks without paid calls.

Record a compact summary in the feature spec's verification notes: request classes, environment and relevant non-secret configuration, sample size, output-quality assessment, total and dependency durations, errors, timeouts, and fallback counts. Include slow and failed attempts instead of reporting only successful requests. Report the observed range and median for a small sample; use tail percentiles only with enough observations to support them, recording sample size and limitations. Compare failure/timeout/fallback rates against the stated denominator and target. A handful of fast successes does not establish production reliability.

Use that evidence to decide whether to proceed, adjust the interaction or service configuration, or stop. Successful output that misses the agreed latency budget does not pass acceptance. Recheck the complete user interaction before accepting the feature, including network transfer and rendering when the budget covers them. Keep evaluation summaries free of prompts, responses, credentials, and personal data. Model selection, token limits, streaming, and caching stay application specific.

### Budgets, Timeouts, and Deadlines

An expected latency budget defines acceptable completion time under the spec's workload and measurement rule. It may be shorter than the hard request deadline. Document what the user sees after the target is missed, even if the request can still complete, and do not silently relax the target to match slow observations.

A dependency timeout limits one external operation or attempt. State whether it covers connection, response headers, and body consumption; a headers-only timeout does not bound completion. An overall request deadline limits the complete application request, including input handling, all dependency attempts, retry delays, validation, and response preparation. Give each attempt at most the remaining time and reserve time for finishing the response; retries must not reset the overall deadline.

At a timeout or deadline, stop awaiting the result, request cancellation where supported, and complete the specified fallback/error behavior. Cancellation alone is insufficient if a dependency ignores it. Prevent late results from replacing the completed response or changing a UI that has already timed out. Stopping the wait does not prove remote work or side effects stopped; define retry safety in the feature contract. Specify how loading ends and whether a user can retry. Verify these paths using fake dependencies and controlled time, including slow success, a never-settling dependency, and several individually permitted stages or retries that together exceed the request deadline.

### Privacy-Safe Timing Conventions

Measure elapsed durations with a monotonic clock within one execution context. Record a total-request duration from application entry until response preparation finishes or the request fails/times out, plus meaningful stages such as input validation, each external attempt (through response consumption), output validation, and response rendering. Document the boundaries in the feature spec. Measure client submission-to-usable-result separately when that is the acceptance metric; do not subtract timestamps from different clocks.

Record the clock's resolution and runtime limitations. In deployed Cloudflare Workers, clocks such as `performance.now()` and `Date.now()` advance only after I/O, so CPU-only stages can report zero and request timings can omit final CPU work; see [Cloudflare's Performance documentation](https://developers.cloudflare.com/workers/runtime-apis/performance/). Zero does not prove the absence of application overhead. Use existing platform CPU/invocation evidence or local profiling to investigate CPU stages, and independent end-to-end measurements for the user-facing budget.

Use structured completion records through the application's existing logging or diagnostic path. Emit them for success, error, cancellation, and timeout paths, with these allowlisted fields:

| Field         | Convention                                                                                                                                                                                                                                                    |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `operation`   | Fixed, low-cardinality name such as `request.total`, `dependency.generate`, or `response.validate`; never derived from user input or a URL.                                                                                                                   |
| `duration_ms` | Non-negative elapsed milliseconds for the named operation, including failed or timed-out attempts up to their termination.                                                                                                                                    |
| `outcome`     | Bounded value such as `success`, `error`, `timeout`, `cancelled`, or `fallback`; no raw exception text.                                                                                                                                                       |
| `timed_out`   | Boolean indicating whether this operation's own timeout/deadline fired. A recovered dependency timeout is true on that dependency record; a completed fallback before the request deadline has outcome `fallback` and `timed_out: false` on the total record. |

For example, a synthetic completion record is `{"operation":"dependency.generate","duration_ms":2000,"outcome":"timeout","timed_out":true}`. The duration illustrates the format, not a template timeout default.

Never include prompts, response bodies, credentials, headers, query strings, personal data, user/session identifiers, or raw errors in timing records. Use an existing opaque request correlation mechanism when available to associate stages with their total; never derive correlation values from payloads or identities. During a small local evaluation, collecting stage durations in one per-request summary also avoids mixing concurrent requests. Do not create a new persistent log store or artifact directory for this convention; follow existing documented write boundaries and retention/access settings.

### Distinguish Dependency Time from Application Overhead

Compare total and stage durations from the same request, accounting for the clock limitations above. With a clock that measures the full elapsed interval and sequential, non-overlapping dependency waits, total request time minus those waits shows time outside the dependencies: application work, scheduling, and uninstrumented gaps. Time validation and rendering explicitly where the runtime permits, using profiling when necessary. Dependency duration includes transport and response reading as observed by the application; it is not proof of the provider's internal execution time.

Do not sum nested or overlapping spans and subtract them from the total. With parallel calls, use their covered wall-time intervals or inspect the critical path, counting overlapping time once. Keep retries and backoff visible: attempt durations show dependency waits, while backoff consumes the request budget without being provider execution. If the total is slow while dependency waits are short, inspect application stages and gaps; if waits dominate, investigate the dependency path. Compare server timing with separate end-to-end measurements to locate transfer or browser overhead. Missing or sampled records are unknowns, not zero-duration operations.

## Write Boundaries

The optional navigation index and SQLite transaction journal stay in ignored `.fallow/` at `navigation.sqlite` and `navigation.sqlite-journal`. Only `npm run diagnostics:index` opts a checkout into these writes.

Keep workflow write targets explicit and documented. Generated CSS belongs in `.generated/`, Prettier's disposable content cache belongs in `.cache/prettier`, Lighthouse reports belong in `reports/lighthouse/`, coverage reports belong in `reports/coverage/`, mutation reports belong in `reports/mutation/`, Stryker temporary sandboxes belong in `.stryker-tmp/`, optional Fallow caches and the generated codebase map belong in ignored `.fallow/`, preflight inspection artifacts belong in its disposable operating-system temporary directory, template update packs belong in `.template/updates/`, the committed README screenshot belongs in `docs/screenshots/`, and local secrets belong in untracked files such as `.dev.vars`.

When adding a new tool or workflow that writes files, document the target path in the same change and prefer ignored local output unless the artifact is intentionally reviewed.

## Security Baseline

The template keeps secret handling lightweight and explicit:

- Keep local secrets in untracked files such as `.dev.vars` or `.dev.vars.production`. The ignore rules also cover environment-specific `.env` files.
- Commit only the explicitly allowed example files, such as `.dev.vars.example`, with placeholder values only.
- Treat `npm run security:audit` as part of the baseline gate for shipped runtime dependencies.

## Quality Gate

Use this expectation for routine changes:

- `npm run quality:gate` must pass before a change is considered ready.
- Use `npm run quality:gate:fast` for quicker local iteration when browser coverage is not the immediate focus.
- When configured, the repo-managed `pre-push` hook runs `npm run quality:affected` automatically, so pushes stop locally when affected guardrails are already red.

The baseline quality gate runs the fast gate, Playwright browser tests, and executable capability-kit verification. The capability phase copies each supported kit into its own operating-system temporary Worker, installs only its manifest-declared test dependencies plus the repository-pinned verification toolchain, generates binding types, type-checks, runs the kit tests, and removes the fixture. The verifier uses the root-pinned pnpm to install each fixture without lifecycle scripts or a lockfile. These installs reuse pnpm’s normal user store and require registry access for missing packages. Root installs use npm. The explicit `quality:gate:deep` command adds incremental mutation testing for local assertion-strength feedback. Both commands print named phase transitions and an elapsed-time heartbeat every 30 seconds while a phase is still running, while preserving each child command's live output. GitHub Actions runs separate fast, browser, and full mutation jobs, with repository-shape validation and capability verification included in the fast job. Local browser installation should go through the pinned `npm run playwright:install` script.

## Skill Validation

Validate a single skill’s frontmatter and check for unfinished placeholders by passing its directory.

```bash
npm run skill:validate -- .codex/skills/modern-web-guidance
```

Run `npm run skill:validate -- --repo` after changing the README skill catalog or a distributed skill. The fast gate runs this read-only check on the checkout. To exercise the validator itself, run `node --test scripts/validate-skill.test.mjs`. Review UI metadata and skill behavior separately.

For a browser-platform question, use `npm run --silent web:guidance -- search "light dismiss dialog"`. The same command accepts `retrieve` and `legacy-scan`. The package script owns the reviewed version and disables telemetry and file logging. [Modern Web Guidance](../.codex/skills/modern-web-guidance/SKILL.md)
