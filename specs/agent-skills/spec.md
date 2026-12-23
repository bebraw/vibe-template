# Feature: Agent Skill Baseline

## Blueprint

### Context

The template should include agent workflows that are broadly useful to its baseline without vendoring large product documentation snapshots already available from connected platform tools.

The skill baseline targets agents that can inspect repositories, use tools, and apply ordinary engineering judgment, without naming a model generation. Skill context should carry routing, project-specific decisions, non-obvious invariants, exact local interfaces, and safety boundaries. Context reading and approval requests are scoped to the task; explicit user authorization remains effective through necessary implementation and verification.

Large, uncertain initiatives also need a lightweight way to preserve discovery across sessions without requiring an external issue tracker or turning transient planning notes into architectural authority.

Once decisions settle, the template should provide a direct repository-local path from discussion to its living feature spec and from that contract to behavior-first implementation.

Users also need a concise README catalog that makes the available skills discoverable, explains the job each one performs, and shows how to request one without reading every skill file first.

Browser-facing implementation needs current web-platform and compatibility guidance without making a preview tool, a large vendored guide corpus, or a moving `@latest` package part of the application or quality gate.

### Architecture

- **Canonical project-local skill root:** `.codex/skills/`
- **Selective compatibility copies:** `.github/skills/` and capability-kit `files/` only for skills intentionally distributed through those surfaces
- **Copy policy:** keep an intentional distribution copy byte-equivalent to its canonical `.codex/skills/` source unless the target surface requires a documented compatibility adaptation
- **Composition roots:** `AGENTS.md` for model routing and `README.md` for user discovery
- **Skill contracts:** each canonical `SKILL.md` plus optional `agents/openai.yaml`
- **Starter visual guidance:** `frontend-design` owns both substantial UI work and changes that continue the starter's existing style. It points to the live stylesheet, Worker view, [starter UI contract](../stub-worker/spec.md), and [README screenshot contract](../readme-docs/spec.md).
- **Engineering skill provenance:** `test-review` adapts `cniska/skills` revision `2c83858f1d801369355a761ce3ba9b492f5c642f` under the MIT license. [ADR-085](../../docs/adrs/implemented/ADR-085-retire-generic-skills.yaml) records the current scope.
- **Agent capability baseline:** repository navigation, tool use, and engineering judgment; [ADR-066](../../docs/adrs/implemented/ADR-066-scope-agent-guidance-to-the-task.yaml) owns contextual reading and authorization policy
- **Instruction budget:** concise descriptions and entrypoints; version-sensitive manuals stay in current primary documentation rather than the prompt
- **Dependency direction:** routing and distribution surfaces point to canonical skills; canonical skills do not depend on their copies
- **Cloudflare knowledge and account layer:** connected Cloudflare MCP
- **Baseline Cloudflare implementation skill:** `workers-best-practices`
- **Baseline Cloudflare CLI skill:** `wrangler`
- **Specialized Cloudflare skills:** added on demand when their product is adopted
- **Sandbox SDK skill:** absent until the project adopts `@cloudflare/sandbox`
- **Repository-local wayfinding skill:** `.codex/skills/wayfinder/`
- **Explicit project-start skill:** `.codex/skills/start-project/`
- **Project-start behavior owner:** `specs/project-start/spec.md`
- **Wayfinding map:** `docs/wayfinding/<effort>.md`
- **Wayfinding authority:** working context only; lasting decisions graduate into architecture docs, ADRs, and specs
- **Repository-local specification skill:** `.codex/skills/to-spec/`
- **Specification target:** `specs/<feature-domain>/spec.md`
- **Behavior-first implementation skill:** `.codex/skills/tdd/`
- **Capability architecture review skill:** `.codex/skills/architecture-review/`
- **Architecture-feedback integration:** review-skill behavior is owned here; `specs/architecture-feedback/spec.md` owns its composition with deterministic source-shape evidence
- **Web-platform implementation skill:** `.codex/skills/modern-web-guidance/`
- **Web-platform instruction snapshot:** `GoogleChrome/modern-web-guidance` revision `f86bda736bdb4cf7391e097b74adb0c2c8b700d0`, published as `1.0.5`. [ADR-072](../../docs/adrs/implemented/ADR-072-adopt-modern-web-guidance-v1.yaml) records the original adoption.
- **Web-platform command:** `npm run --silent web:guidance -- <operation> ...` owns the package pin and both privacy flags. Silent npm output lets callers read upstream JSON directly.
- **Web-platform CLI artifact:** telemetry-disabled `modern-web-guidance@1.0.5`, sourced from `GoogleChrome/modern-web-guidance-src` tag `v1.0.5` and commit `2dec81681c6730166f45a76ed27c0b202c148cf1`, with npm integrity `sha512-/v3qjzCq5qJJT2WfILhMpBGwmkcYTYPW7RiXvdasHzjaAOZyhzdy7aVUb3/PxL43AcT8VJEIDnG1WE6YSyxqfQ==`
- **Web-platform modernization:** explicit broad repository/directory audits may use `legacy-scan <path> --json`; contextual verification owns findings, and scan coverage and exit status are not quality gates
- **Web-platform write boundary:** disable file logging on each command; reuse npm's existing cache and operating-system temporary guide files, without repository reports, configuration, or generated skill installation
- **Browser-support target:** Baseline Widely available for core behavior, with progressive enhancement for newer features unless a project records a narrower target
- **Guidance authority:** retrieved guidance informs implementation; repository architecture, specs, source conventions, and verification remain authoritative
- **Browser verification boundary:** the current Playwright and Lighthouse setup provides Chromium evidence and does not claim cross-browser compatibility
- **User-facing skill catalog:** `README.md`

### Anti-Patterns

- Do not vendor broad Cloudflare documentation snapshots when the connected MCP supplies current retrieval.
- Do not embed static CLI catalogs, framework inventories, metric thresholds, or API tutorials that current tools and primary documentation can resolve.
- Do not repeat generic model capabilities such as basic debugging, review, or design judgment when a project-specific constraint is sufficient.
- Do not add persistent persona or output-compression skill suites to the template baseline.
- Do not treat the MCP as a replacement for local Wrangler development, configuration, type generation, or testing workflows.
- Do not retain product-specific skills for capabilities the template does not use.
- Do not let intentional compatibility or capability-kit copies diverge from their canonical `.codex/skills/` source without a documented adaptation.
- Do not require GitHub Issues, labels, assignments, tracker setup, or a companion skill suite for wayfinding.
- Do not treat a wayfinding map as the durable source of truth for architecture or feature behavior.
- Do not invoke wayfinding for work that is already clear enough to specify or implement in one session.
- Do not publish feature specs to issue trackers or create parallel PRD formats.
- Do not synthesize unresolved decisions into a spec as if they were settled.
- Do not force TDD onto changes without meaningful observable behavior or a stable test seam.
- Do not write tautological or implementation-coupled tests merely to satisfy a test-first sequence.
- Do not make users inspect the skill directory to discover names, purposes, or invocation behavior.
- Do not let project initialization edit or prune a clone before the user approves an exact plan.
- Do not duplicate complete skill workflows in the README; link to each `SKILL.md` as the source of truth.
- Do not treat structural metrics as a substitute for reviewing capability ownership and dependency direction.
- Do not invoke Modern Web Guidance for backend-only work, routine styling or behavior changes that apply established repository patterns, copy changes, CI, or general tooling.
- Do not replace the pinned Modern Web Guidance CLI with `@latest`, enable its telemetry, or install its full guide corpus as a repository dependency.
- Do not copy the scanner's unpinned `retrieveCommand`, treat retained fallback matches as mandatory fixes, or infer a complete audit from zero findings.
- Do not copy retrieved examples across local architecture or security boundaries, including the typed-client rule for browser behavior.
- Do not infer cross-browser compatibility from Chromium-only automated checks.

## Contract

### Definition of Done

- [ ] The template includes `workers-best-practices` and `wrangler` in both supported skill roots.
- [ ] Broad and unused product-specific Cloudflare skill bundles are absent from both roots.
- [ ] `sandbox-sdk` is absent while the repository has no Sandbox SDK runtime dependency or feature contract.
- [ ] Agent guidance routes current Cloudflare documentation, API discovery, and account operations through the connected MCP.
- [ ] Product-specific skills are introduced only with the capability that needs them.
- [ ] The template includes an explicitly invoked `wayfinder` skill for large, uncertain, multi-session efforts.
- [ ] Wayfinder stores one map per effort in `docs/wayfinding/` and creates no external tracker state.
- [ ] Wayfinder promotes lasting decisions into the repository's existing architecture, ADR, and spec structure.
- [ ] The template includes an explicitly invoked `to-spec` skill that writes the existing Blueprint/Contract format.
- [ ] The template includes a model-invoked `tdd` skill for observable source behavior and regression fixes.
- [ ] For stateful or failure-sensitive behavior, `to-spec` captures supported guarantees in existing scenarios, `tdd` exercises the relevant transitions, and `test-review` checks reachability, detection of concrete regressions and reproducibility of generated cases. Simple examples need no property catalog or generator.
- [ ] Both skills reuse the existing spec, ADR, test, and quality-gate conventions without companion setup.
- [ ] The README groups every project-local skill by job and gives each a concise, user-facing purpose.
- [ ] Skill descriptions remain discriminating and normally fit within 30 words; entrypoints contain only decision-changing guidance.
- [ ] Users can request brainstorming, general review, correctness review, security review, and debugging directly. `AGENTS.md` requires severity, location, trigger, impact, and fix for findings. Security reviews distinguish exposure from optional hardening.
- [ ] Requests to simplify code use ordinary editing and verification within the requested scope. Users can request the starter's visual conventions through `frontend-design`, including when updating its screenshot.
- [ ] Test review identifies unexplained weakened checks, negative tests rejected by the wrong guard, and tests coupled to real user state or services; findings name the protection lost or concrete regression.
- [ ] Debugging checks the declared runtime/toolchain before attributing a failure to source, and verifies an appropriate test, lint rule, or configuration guard against the original failure.
- [ ] Wrangler guidance distinguishes immediately deployed secret changes from staged version-secret changes while retaining current-documentation and authorization requirements.
- [ ] The README explains natural matching, named `$skill` invocation, and which workflows require explicit invocation.
- [ ] The template includes a model-invoked `architecture-review` skill that combines durable capability contracts, deterministic source-shape checks, and advisory Fallow evidence.
- [ ] The template includes an explicitly invoked `start-project` skill whose behavior is owned by `specs/project-start/spec.md`.
- [ ] The template includes a narrowly routed `modern-web-guidance` skill with reviewed provenance, an adjacent Apache-2.0 license, valid UI metadata, a pinned CLI version, and telemetry-disabled commands.
- [ ] Focused retrieval uses one capability per search, rephrases weak results once, avoids unrelated guides, and reads complete temporary guide output when returned.
- [ ] Explicit broad modernization audits verify scanner candidates against `keepWhen` / `dropWhen`, report only relevant findings, and change code only within the user's authorized scope; authorized refactors retrieve pinned guidance, retain necessary fallbacks, rescan, and run relevant project checks.
- [ ] Scanner limitations, disabled file logging, and the existing-cache/temporary-file write boundary are explicit; neither scanning nor skill upgrades create repository reports or configuration.
- [ ] The browser-support target and the Chromium-only verification boundary are explicit in durable architecture and agent guidance.
- [ ] Modern Web Guidance adds no application dependency, vendored guide corpus, automatic update path, or CI gate.
- [ ] Missing browser declarations may prompt an opt-in `modern-web-types` recommendation, with dependency approval, version pinning, active-toolchain verification, and unchanged browser-support requirements; Cloudflare runtime types remain outside this recommendation.

### Regression Guardrails

- The baseline must not reintroduce `cloudflare`, `agents-sdk`, `cloudflare-email-service`, or `durable-objects` as vendored skills without an explicit architecture change.
- The baseline must not reintroduce `sandbox-sdk` or communication-style skill suites without adopting their capability explicitly.
- Compact rewrites must preserve destructive-action approval, secret handling, retrieval pins, telemetry controls, public-seam testing, evidence thresholds, and repository verification rules.
- Explicit specification requests proceed when the domain, destination, and contract are settled; To Spec asks only about material unresolved choices. Project Start retains its approved-plan checkpoint.
- Read only context relevant to the requested task, and do not repeat approvals already supplied for that scope. Required quality gates remain mandatory, while additional verification needs a change, failure, or unresolved concern.
- Version-sensitive commands and thresholds must be retrieved or resolved from installed tool help rather than accumulated in skill entrypoints.
- Review weakened checks against their rationale and replacement evidence; justified changes with adequate retained proof are not findings. Preserve isolated synthetic fixtures and explicitly scoped integration tests.
- A debugging regression guard must reject the original failure and accept the fix; choosing a lint or configuration guard does not bypass repository approval or verification rules.
- The Worker and Wrangler skill copies must remain available while this repository is a Cloudflare Worker starter.
- Removing a baseline skill must not remove its runtime dependency or product implementation implicitly.
- Wayfinding must remain optional, repository-local, and independent of issue-tracker infrastructure.
- A map must not become ready for specification while lasting decisions exist only in transient planning text.
- To Spec must stop rather than invent an answer when a material contract or architecture decision remains unresolved.
- TDD must prove the intended missing behavior with a failing test before changing production code.
- TDD must allow explicit alternative verification for documentation, prototypes, generated output, and mechanical changes.
- Modern Web Guidance upgrades must be reviewed deliberately and update the instruction snapshot, package version, source tag and commit, npm integrity, provenance, spec, ADR or successor decision, and portable update path together.
- Modernization scanning stays opt-in for broad audits; component-specific work uses focused retrieval. Audit-only requests stop after reporting, and retained safe matches do not justify code churn.
- Features outside Baseline Widely available must preserve a usable core path unless a project explicitly records a narrower browser target.
- Retrieved guidance must not override repository architecture, user instructions, dependency approval, or deterministic verification.

### Verification

- **Distribution and catalog:** run `npm run skill:validate -- --repo` to check the README links and compare the designated distribution files with their canonical skills.
- **Cloudflare starter:** when pruning skills, retain the Worker best-practices and Wrangler skills in the canonical and GitHub roots while the project still ships the Worker starter.
- **Pruned bundles:** confirm unused Cloudflare product skills, `sandbox-sdk`, and communication-style suites are absent from repository skill roots
- **Instruction size:** inspect `wc -w $(rg --files .codex/skills -g SKILL.md)` and review any entrypoint whose growth is not justified by a fragile workflow or safety boundary
- **Engineering skill refresh:** validate `test-review` and retain its source revision and license in both copies.
- **Wrangler secret guidance:** validate `wrangler` and verify immediate-versus-staged behavior against current Cloudflare secrets documentation without changing account state
- **Documentation check:** `npm run format:check`
- **Wayfinder structure:** confirm the skill has valid `name` and `description` frontmatter plus valid `agents/openai.yaml`; run `npm run skill:validate -- .codex/skills/wayfinder` for `SKILL.md` and review UI metadata separately
- **Specification and TDD structure:** apply the same metadata validation to `.codex/skills/to-spec/` and `.codex/skills/tdd/`
- **Architecture review structure:** validate `.codex/skills/architecture-review/` metadata and confirm its workflow routes lasting outcomes into architecture docs, ADRs, or specs
- **Project start structure:** validate `.codex/skills/start-project/` metadata and confirm its workflow is read-only until the exact pruning plan is approved
- **Modern web structure:** validate `.codex/skills/modern-web-guidance/`, confirm the `web:guidance` package script runs the reviewed CLI artifact with `DISABLE_TELEMETRY=1` and `ENABLE_FILE_LOGGING=false`, confirm `@latest` is absent, and verify the recorded npm source commit and integrity against registry metadata
- **Modern web upgrade smoke checks:** exercise search, retrieval (including temporary output), and a scan of both a disposable known-pattern fixture and the intended source directory; confirm the fixture returns contextual rubrics and repository files remain unchanged by CLI invocations
- **README catalog:** review descriptions for accuracy and confirm that explicit-only workflows are identified

### Scenarios

**Scenario: Agent needs current Cloudflare product information**

- Given: the Cloudflare MCP is connected
- When: an agent needs current documentation or API details
- Then: the agent retrieves them through the MCP instead of relying on a vendored platform snapshot

**Scenario: Agent edits Worker code**

- Given: the repository remains a Cloudflare Worker
- When: an agent authors or reviews Worker code
- Then: the agent uses `workers-best-practices`

**Scenario: Project adopts a specialized Cloudflare product**

- Given: the project adds Agents SDK, Durable Objects, Email Service, or Sandbox SDK
- When: specialized implementation guidance becomes useful
- Then: the project adds only the relevant skill rather than restoring the complete Cloudflare bundle

**Scenario: Agent needs version-sensitive syntax**

- Given: an installed CLI, platform API, or browser metric may have changed
- When: a skill guides implementation or review
- Then: the agent retrieves current primary documentation or installed-tool help and keeps only project-specific invariants in prompt context

**Scenario: Initiative is too uncertain to specify**

- Given: an initiative will span multiple sessions and still contains material decision fog
- When: the user explicitly invokes Wayfinder
- Then: the agent creates one repository-local map after confirming its destination and initial frontier

**Scenario: A passing suite lost protection**

- Given: a diff skips tests, removes assertions, excludes coverage or mutation targets, lowers thresholds, or stops blocking on a check
- When: test review evaluates the diff and its stated rationale
- Then: it reports unexplained lost protection as `Restore`, without treating an adequately justified replacement as a defect

**Scenario: A negative test passes for the wrong reason**

- Given: an earlier guard rejects a fixture before the intended guard runs
- When: test review traces the input through the public interface
- Then: it identifies the untested behavior and the fixture correction needed to exercise that guard

**Scenario: A failure depends on the active toolchain**

- Given: a build or test fails under a runtime or tool version different from the project declaration
- When: debugging localizes the failure
- Then: it verifies the declared toolchain before changing source and proves the appropriate regression guard detects the original problem

**Scenario: Secret changes must be staged**

- Given: a requested secret change belongs to a workflow with separate version creation and promotion
- When: the agent selects a Wrangler operation
- Then: it uses the version-secret operation rather than an immediately deploying secret command, verifies current semantics and the target environment, and preserves the authorized promotion boundary

**Scenario: Wayfinding resolves a lasting decision**

- Given: a resolution changes a global constraint, architectural choice, or feature contract
- When: the agent records the resolution
- Then: the agent updates the appropriate architecture document, ADR, or feature spec and leaves only a concise pointer in the map

**Scenario: Work is already clear**

- Given: the requested outcome can already be specified or planned responsibly
- When: the user invokes Wayfinder
- Then: the agent recommends the direct workflow instead of creating a map

**Scenario: Settled discussion becomes a feature spec**

- Given: the user has settled the feature behavior and important constraints
- When: the user explicitly invokes To Spec
- Then: the agent states one settled `specs/<feature-domain>/spec.md` target and writes the agreed Blueprint and Contract without another approval request or tracker state

**Scenario: Routine edit has a known owner**

- Given: the requested edit has a clear source or documentation owner
- When: the agent gathers context
- Then: it reads the relevant contract and nearby evidence without loading unrelated docs or skills

**Scenario: User already authorized the action**

- Given: the conversation explicitly authorizes an action within the requested scope
- When: a skill describes an approval boundary for that action
- Then: the agent continues necessary work without asking again, while retaining explicit workflow checkpoints and authorization for unrelated actions

**Scenario: Specification still contains a material decision**

- Given: an unresolved choice would change the feature contract or architecture
- When: To Spec evaluates readiness
- Then: the agent names the unresolved decision and returns to brainstorming or wayfinding instead of guessing

**Scenario: Observable runtime behavior changes**

- Given: a stable public test seam exposes the requested behavior
- When: the agent implements the change
- Then: TDD proves the missing behavior red, makes the smallest production change green, and repeats by vertical slice

**Scenario: No meaningful red test exists**

- Given: the change is documentation-only, generated, a prototype, or purely mechanical
- When: the agent considers TDD
- Then: the agent skips it and states the deterministic verification used instead

**Scenario: User looks for an available workflow**

- Given: the user knows the job they need done but not the available skill names
- When: they read the README skill catalog
- Then: they can find the matching skill, understand its purpose, and either describe the job naturally or invoke it by `$skill-name`

**Scenario: User starts from a fresh clone**

- Given: the repository still contains inherited starter and distribution material
- When: the user explicitly invokes Start Project
- Then: the agent defines the first closed product loop and presents an exact, read-only pruning plan before editing or deleting files

**Scenario: Capability expansion meets structural pressure**

- Given: a capability is growing and source-shape or Fallow evidence indicates concentrated responsibility
- When: the agent uses Architecture Review
- Then: it returns Proceed, Consolidate first, or Decision required based on ownership and dependency evidence rather than recommending mechanical file splitting

**Scenario: Substantive browser behavior needs a platform choice**

- Given: a browser-facing task requires choosing an HTML or CSS platform feature, a browser API, a compatibility interpretation, or a fallback
- When: an agent prepares the implementation
- Then: it uses the pinned, telemetry-disabled Modern Web Guidance search and retrieves only focused relevant guides before adapting them to repository contracts

**Scenario: Retrieved guidance conflicts with the repository**

- Given: a retrieved example uses an inline handler, an unapproved dependency, or another pattern disallowed by local architecture
- When: the agent applies the guidance
- Then: it preserves the underlying platform recommendation while implementing it through the repository's typed, dependency-approved seams

**Scenario: User requests a broad legacy-pattern audit**

- Given: the user asks to audit a repository or directory without requesting code edits
- When: the agent runs the pinned, telemetry-disabled scanner with file logging disabled
- Then: it verifies candidates against their contextual rubrics, reports actionable findings and limited coverage, and leaves source files unchanged

**Scenario: User authorizes modernization**

- Given: contextual review confirms a scanner finding within the authorized scope
- When: the agent implements the change
- Then: it retrieves the guide with the local pinned command instead of the JSON suggestion, preserves required browser fallbacks, and checks the modified scope with the scanner and relevant project tests

**Scenario: Safe fallback remains a scanner match**

- Given: a finding is a deliberate compatibility fallback or a contextual false positive
- When: the scan still reports the pattern after review
- Then: the agent retains the safe code; neither a match nor a successful exit status is treated as a quality-gate result

**Scenario: Feature is newer than the browser target**

- Given: a useful feature is not Baseline Widely available
- When: the agent proposes using it
- Then: the feature progressively enhances a usable core path unless the project explicitly records a narrower browser target

**Scenario: Browser task does not need platform guidance**

- Given: a change only adjusts copy or applies established styling or behavior patterns without choosing a platform feature, interpreting compatibility, or designing a fallback
- When: the agent routes the task
- Then: it skips Modern Web Guidance and follows the smaller relevant workflow

### Repository-Owned Skill Validation

Use `npm run skill:validate -- <skill-directory>` after creating or updating a skill. The CLI reads only that directory’s `SKILL.md`, prints success and exits 0 for valid input, or reports an error and exits 1 for invalid input, read errors, or incorrect arguments. It writes no files. The fast gate runs the repository mode on the checkout. The existing `test:tooling` suite also exercises failure cases with disposable fixtures.

Repository mode checks the links under the README’s **Agent Skills** heading against the canonical `.codex/skills/*/SKILL.md` files in both directions. An explicit `$skill` link label must point to that skill’s entrypoint. It compares the GitHub entrypoints for `web-perf`, `workers-best-practices`, and `wrangler` when either copy exists. For the engineering-quality-skills and local-ci kits, the manifests identify the distributed files, including licenses. Projects that prune a skill should update its catalog entry and its designated copies together. Validate the standalone Local CI skill in the kit when no root copy exists. If installed, compare both copies.

The validator uses directly pinned `yaml` with YAML 1.1 scalar resolution to retain the Python validator’s conventions. It requires mapping frontmatter with string `name` and `description`, permits only `name`, `description`, `license`, `allowed-tools`, and `metadata`, checks trimmed nonempty names for hyphen-case and a 64-character limit, and checks descriptions for a 1024-character limit, angle brackets, and leading TODO scaffolds. For compatibility, blank strings retain the installed validator’s permissive behavior. Standalone body TODO placeholders fail outside fenced examples; inline explanatory mentions remain valid.

Unlike the installed validator, duplicate YAML keys and parser warnings (including unsupported tags) are errors. LF and CRLF delimiters and a closing delimiter at EOF are supported. UI metadata, semantic skill quality, and invocation policy still require separate review. The installed system skill is not modified. Rationale: [ADR-064](../../docs/adrs/implemented/ADR-064-use-node-skill-validation.yaml).
