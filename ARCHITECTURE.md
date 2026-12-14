# Architecture

This file stores cross-cutting rules that apply to the whole repo and to projects cloned from it.

Use this file for global constraints. Use feature specs under `specs/` for domain-specific behavior and contracts.

## Global Rules

- Keep the template lightweight, reusable, easy to clone, and easy to prune.
- Initialize a downstream clone through an approval-gated project-start pass: define one current closed product loop, classify inherited surfaces, preserve working seams, and record update provenance before pruning.
- Keep durable implementation context in existing repository surfaces, with one authoritative location per fact and links for discovery. Do not require a separate brief, configuration format, skill, or private state store. The [Project Start ownership contract](specs/project-start/spec.md#documentation-ownership) defines routing; [ADR-062](docs/adrs/implemented/ADR-062-retain-durable-implementation-context.yaml) records the decision.
- Treat repo documentation as living context that should evolve with the code.
- Treat architectural decisions as explicit records, not implicit tribal knowledge.
- Treat specs and ADRs as the durable source of truth for expected behavior and architectural intent. Code, including AI-generated code, is only acceptable when it matches those documents or updates them intentionally in the same change set.
- Add or update an ADR in `docs/adrs/` whenever a change introduces or changes a lasting architectural constraint, selects between credible architectural alternatives, or replaces an earlier decision. Keep drafts in `docs/adrs/proposed/`, approved-but-not-yet-implemented decisions in `docs/adrs/accepted/`, and implemented decisions in `docs/adrs/implemented/`.
- Store each ADR as one standalone YAML record validated against the shared schema. Markdown belongs inside its prose fields. The downstream converter handles the previous Markdown file format. [Record schema](specs/adr-rules/record.schema.json) · [ADR-077](docs/adrs/implemented/ADR-077-store-decisions-in-yaml.yaml)
- Write ADR prose in Simplified Technical English style. Preserve the meaning of historical decisions when editing them. [Authoring contract](specs/adr-rules/spec.md#record-format) · [ADR-084](docs/adrs/implemented/ADR-084-use-ste-for-adr-prose.yaml)
- A project owns the questions and permitted answers for its product policies. The shared ADR tooling validates their histories and resolves test evidence from the project root. [ADR-078](docs/adrs/implemented/ADR-078-keep-product-rules-with-the-project.yaml)
- A feature spec owns the definitions and historical names of concepts it publishes for ADR lookup. An alias can cite its source in the primary decision log. Policy term lookup uses the owning rule vocabulary. Relationship views use explicit ADR declarations, and policy comparisons and evidence lookups follow each rule's predecessor chain. [ADR-083](docs/adrs/implemented/ADR-083-query-decision-history-and-terminology.yaml)
- Implemented ADRs may publish typed revisions of an individual rule. Each revision names its predecessor. The owning feature spec keeps historical definitions and assigns a new term ID when a meaning changes. A draft may preview a gate's new scope before the feature spec publishes it. [Typed rule contract](specs/adr-rules/spec.md) · [ADR-076](docs/adrs/implemented/ADR-076-pilot-typed-adr-rules.yaml)
- Create or update the relevant feature spec in `specs/` in the same change set whenever feature behavior, contracts, workflows, or regression guardrails change.
- Treat external-service latency and reliability as feature acceptance criteria: specify a measured latency budget, dependency timeouts, an overall request deadline, and user-visible over-budget behavior. Use privacy-safe request and stage timings and early representative evaluation; see [spec guidance](specs/README.md#external-service-features), [operational guidance](docs/development.md#external-service-evaluation-and-timing), and [ADR-071](docs/adrs/implemented/ADR-071-define-external-service-latency-contracts.yaml).
- Add or update a template update pack in `.template/updates/` in the same change set whenever a reusable template maintenance change should be portable to downstream projects.
- Keep agent skill descriptions discriminating and entrypoints limited to project-specific decisions, invariants, exact local commands, and safety boundaries. Describe required repository navigation, tool use, and engineering judgment as capabilities rather than a named model. Read task-relevant context, honor existing authorization within its scope, and retrieve version-sensitive manuals; see [ADR-066](docs/adrs/implemented/ADR-066-scope-agent-guidance-to-the-task.yaml).
- Place guidance that applies only within an existing skill in that skill. A separate entrypoint needs a distinct task or project workflow. [ADR-075](docs/adrs/implemented/ADR-075-consolidate-local-skill-routing.yaml)
- Keep shared review evidence and debugging requirements in `AGENTS.md`. Reserve named review skills for project workflows such as test and architecture review. [ADR-085](docs/adrs/implemented/ADR-085-retire-generic-skills.yaml)
- Keep optional multi-session discovery maps under `docs/wayfinding/<effort>.md`. Treat them as working context rather than durable authority, and promote lasting outcomes into `ARCHITECTURE.md`, ADRs, or feature specs.
- Use focused red-green slices for observable runtime behavior and regression fixes when a stable test seam exists. When no meaningful failing test can be written, use and state the relevant deterministic verification instead.
- For every new or materially expanded independently evolvable capability, record its source root, composition root, state authority, public contracts, and dependency direction in the relevant feature spec.
- Treat `.architecture-check.json` limits as generous smoke alarms for architectural review. Do not split code mechanically to satisfy them; consolidate responsibilities or add an exact rationale-bearing exception.
- Keep the quality gate green before considering a change ready.
- Keep workflow writes explicit. New generated output, local state, cache, archive, or tool-artifact paths should be documented in the same change that introduces them.
- Verify executable capability kits through independent adopter Workers plus one synthetic standard composition in disposable operating-system temporary directories. Kit manifests own their fixture dependencies and replacements. The root-pinned pnpm installs each fixture into its own dependency tree. Keep generated application files inside the disposable fixture. Root dependency installation and Local CI prewarming use npm. [ADR-079](docs/adrs/implemented/ADR-079-install-capability-fixtures-with-pnpm.yaml)
- Keep deploy preflight read-only with respect to Cloudflare: authentication checks, generated binding inspection, and deploy bundling may write only to a disposable operating-system temporary directory, while existing configured build steps retain their documented write targets.
- Do not place executable browser code inline in Worker-rendered HTML. Client behavior should live in typed TypeScript modules and be referenced only through empty same-origin module tags under `/assets/*.js`.

## Tooling Baseline

- The repository-owned Node skill validator checks individual skills and verifies the README catalog and designated mirrors in the fast quality gate. [ADR-064](docs/adrs/implemented/ADR-064-use-node-skill-validation.yaml) · [ADR-082](docs/adrs/implemented/ADR-082-automate-skill-distribution-checks.yaml)

- Local development and local CI target macOS as the supported host platform baseline.
- Browser-facing core behavior targets Baseline Widely available. Features outside that target require a usable core path or an explicitly documented narrower browser policy; Chromium-only browser checks do not establish cross-browser compatibility.
- Use the scoped `modern-web-guidance` skill and the repository’s `web:guidance` command as pinned, telemetry-disabled implementation input for substantive web-platform decisions and explicit broad modernization audits. Its optional scanner produces candidates for contextual review, not a CI gate or comprehensive compatibility evidence. Keep file logging disabled and use only the existing npm cache and operating-system temporary guide files; add no repository reports or tool configuration. Repository architecture, specs, source conventions, and verification remain authoritative, and upstream upgrades require deliberate review. See [ADR-072](docs/adrs/implemented/ADR-072-adopt-modern-web-guidance-v1.yaml).
- Use a connected Cloudflare MCP as the retrieval and account-operation layer for current Cloudflare product work. Keep only the `workers-best-practices` and `wrangler` skills in the template baseline; add product-specific Cloudflare skills when a project actually adopts those products.
- Node is pinned exactly through `package.json`, npm is constrained to a compatible major there instead of an exact patch pin, and `@types/node` stays on the supported Node major.
- Temporarily replace Local CI 0.18.1's DTU package with the reviewed archive in `vendor/dtu-github-actions/` through a parent-scoped npm override. Keep its published-package provenance, license, patch, checksums, rebuild instructions, and removal condition together; normal installs consume the committed artifact without patch hooks. See [ADR-074](docs/adrs/implemented/ADR-074-vendor-dtu-without-zod.yaml).
- Keep the deployed starter Worker Web-standards-only. Compatibility dates on or after 2026-08-04 must explicitly set both `no_nodejs_compat` and `no_nodejs_compat_v2` unless an ADR adopts Node runtime APIs, and the fast and affected quality paths must reject Node built-in imports from production source.
- Enable Workers Logs and sampled traces explicitly for the starter; keep sampling rates visible in Wrangler configuration so downstream projects can tune collection volume deliberately.
- Keep the npm package explicitly ESM so TypeScript-based Vite configuration has one unambiguous module format.
- The verification baseline is split into a fast gate and a browser gate so quick checks can return earlier without dropping full coverage.
- Verify browser refreshes with screenshot tracing and full Lighthouse audits on the supported macOS host's Linux ARM64 Local CI environment before distributing new pins; ordinary browser tests alone do not cover the audit runtime. See [ADR-068](docs/adrs/implemented/ADR-068-verify-browser-screenshot-tracing.yaml).
- Configure the repo-managed `pre-push` hook to run affected-file guardrails when no different Git hook path is configured. Preserve a different existing path and warn that the repo hook is not enabled; see [ADR-070](docs/adrs/implemented/ADR-070-preserve-existing-git-hook-configuration.yaml).
- Formatting, Oxlint correctness checks, type checking, unit tests, and end-to-end tests are part of the baseline quality gate.
- The fast and affected quality paths enforce extreme source-file and flat-directory limits through `npm run quality:structure`; Fallow remains the richer advisory layer for coupling, churn, complexity, and refactoring evidence.
- Stryker supplies the incremental deep-gate result and the full GitHub mutation score. Contributors can run oxmutate separately for quick local feedback. [ADR-081](docs/adrs/implemented/ADR-081-offer-local-mutation-feedback.yaml)
- Keep duplicated `.github/skills/` content and deliberately vendored skill references outside the Prettier baseline. Continue formatting project-owned skill entry points, specs, ADRs, and documentation.
- Use Prettier’s experimental CLI for whole-tree checks and cache successful root checks by file content under ignored `.cache/prettier`. The affected-file hook uses the standard CLI to reject explicit symlink inputs. [ADR-080](docs/adrs/implemented/ADR-080-use-prettier-fast-cli-for-full-checks.yaml)
- Keep Oxlint focused on its default correctness rules unless additional rule categories are adopted through an explicit, documented decision. Oxlint does not replace Prettier or TypeScript checking.
- Fallow codebase diagnostics use best-effort type-aware analysis for exact-symbol evidence, public-signature coupling, complexity, duplication, dependency hygiene, and cleanup evidence; they remain advisory and do not replace the baseline quality gate.
- Affected-file guardrails should scope checks to changed files when the underlying tool supports it and fall back to project-level checks only when needed.
- Remote browser and mutation jobs should skip dependency installation and execution when every changed file is in a documented non-runtime area. Unknown paths and unavailable change ranges must run the expensive gates.
- Keep Stryker at 50% concurrency for responsive local work, while the isolated GitHub mutation job may use 100% of its runner's available parallelism.
- The fast quality gate should reject inline, malformed, classic, remote, and non-asset scripts, inline event-handler attributes, and `javascript:` URLs in Worker/view runtime files while allowing empty same-origin asset module tags.
- Unit coverage for `src/` code should stay high enough that the coverage gate remains green.
- The baseline quality gate and CI fast job should type-check and test executable capability kits through `npm run capabilities:verify`, independently of the root Vitest source glob. The browser gate should run the synthetic standard-adopter Playwright flow through `npm run capabilities:verify:browser`.
- Capability kits that commit generated Worker binding declarations must put `wrangler types --check` in the adopting project's normal quality gate, not only in deploy preparation.
- Local CI should validate the same baseline checks when changes cross workflow-sensitive boundaries or when full PR or release readiness is requested.
- The canonical local CI command should emit Local CI's structured lifecycle event stream so agents can track run, job, step, pause, and completion state without relying on animated terminal output. Agent command wrappers must pass that stream through live instead of buffering it until process exit.
- Targeted commands are useful while iterating, but `npm run quality:gate` remains the readiness baseline before proposing or landing non-documentation changes.
- Require `npm run ci:local` when a change touches GitHub Actions workflows, package metadata or dependency installation, build or container setup, browser CI setup, or when full PR or release readiness is requested. Ordinary source, test, and tooling changes do not require it when they stay outside those boundaries.
- Use `npm run quality:gate:deep` when local assertion-strength feedback is worth the additional mutation-testing cost.
- `npm run diagnostics:codebase` is useful during review and refactoring, but passing or failing it is not a readiness baseline by itself.
- Documentation-only changes should use the smallest relevant checks unless they alter executable instructions or workflow contracts.

## Capability Kits

- Put reusable partial-upgrade kits under `.capabilities/{capability-name}/`.
- Keep capability kits instructional and reviewable rather than fully automated by default.
- Each capability kit should include a README, a machine-readable manifest, any copyable files, package-manager recipes, and validation notes.
- Capability kits should preserve target-project conventions unless the kit explicitly documents a required constraint.
- Keep application capabilities such as Workers AI, room-scoped Durable Objects, and progressive form enhancement out of the default runtime; expose them as independently selectable kits.
- Keep the native browser-module/static-assets path optional and generated-output-aware; projects with an established client pipeline should retain it rather than adopting a second build system. Adopters must compose the browser compiler with every existing application build instead of replacing Wrangler's single custom-build command, exclude `src/browser/**` from unit coverage, and keep Playwright mandatory in the full gate.
- Keep progressive interaction separate from room state until repeated project use justifies making it a core browser opinion. Conventional HTML GET/POST behavior remains authoritative when the enhancement is absent or fails.
- Keep deployment preview, traffic promotion, and rollback as distinct authorized operations. Version-preview workflows must reject unsupported Durable Object applications rather than claiming their preview is isolated or available, and every wrapper command must accept the same validated explicit Wrangler environment.
- Keep capability lifecycle logs structured and redacted: inference events identify model/fallback outcomes, room resets identify mutation outcome and revision, and deployment events identify operation and traffic impact without carrying prompts, output, voter identifiers, credentials, or environment contents.
- Room initialization must check and seed atomically within the room authority, preserve initialized sessions, and require application-owned authorization; destructive reseeding stays explicit. See [ADR-063](docs/adrs/implemented/ADR-063-add-non-destructive-room-initialization.yaml).
- Anonymous room voting must validate POST origins, minimize voter-cookie retention, and expose participant selection plus lockable monotonic revisions without claiming cookie-based identity.
- Vendor third-party agent skills at a reviewed source revision, retain their license and source metadata, and adapt only where template compatibility requires it.
- Offer the full Cloudflare security-audit workflow only as an opt-in capability kit; keep focused security review in the baseline skill, audit reports outside adopter source by default, and target-controlled execution behind the upstream OS-enforced sandbox contract.

## Template Updates

- Put reusable maintenance update packs under `.template/updates/{update-id}/`.
- Keep update packs as reviewable plain files with metadata, a migration guide, and a focused patch.
- Use update packs for later changes to projects that already use this template or one of its capability kits.
- Do not treat update packs as source snapshots; preserve downstream project conventions and use the migration guide when the patch does not apply cleanly.
- When a downstream project prunes local update-pack history, record the template source, baseline Git revision, and applied update IDs in existing package metadata or durable documentation, and retain a discoverable sync entrypoint.

## Spec Conventions

- Put feature-level specs under `specs/{feature-domain}/spec.md`.
- Keep one spec per independently evolvable feature or domain.
- Synthesize only settled context into specs; keep unresolved discovery in conversation or a wayfinding map and keep architectural rationale in ADRs.
- Update the relevant spec in the same change set whenever behavior, contracts, workflows, or guardrails change.
