# Architecture decision records and typed rules

## Blueprint

Each architecture decision lives in one standalone YAML record. Its identity, lifecycle, relationships, and optional rule revisions are machine-readable. Its context and decision are Markdown strings. The template models two recurring policy questions. Which gate runs mutation tests? When does a contributor need to run Local CI? [Record schema](record.schema.json) · [Current rules](../../docs/adrs/README.md#current-typed-rules) · [Format decision](../../docs/adrs/implemented/ADR-077-store-decisions-in-yaml.yaml)

### Record format

Start from the [proposal template](../../docs/adrs/proposed/ADR-000-template.yaml). Use `ADR-<number>-<slug>.yaml` and the same ID in the record. Set `adrSchema: 1`, a title, status, context, and decision. Accepted, implemented, and superseded records require a calendar date in `YYYY-MM-DD` format. A proposed record can omit the date. Move the file when its lifecycle changes. Superseded decisions stay in `implemented/`. IDs remain unique across all three directories.

Start with the problem, the choice, and the reason for it. Add a `trigger`, `consequences`, `alternatives`, or `preamble` field when it adds information a future reader needs. Use `extraSections` for named sections specific to a decision. Markdown lists, code blocks, and links can appear in prose fields. Relative paths resolve from the record's directory. YAML source files have no Markdown section anchors.

Write ADR prose in the explanatory style of [Simplified Technical English](https://github.com/danyuchn/asd-ste100-skill). Name who acts. State one main idea per sentence. Put a condition next to the action it limits. Use the same project term for the same concept.

When editing a historical record, compare the result with the original. Preserve its decision, rationale, alternatives, exceptions, and evidence. Keep historical names, commands, measurements, links, and distinctions such as “may” versus “must.” Keep a longer sentence if splitting it would change the scope.

The optional `amends`, `amendedBy`, `supersedes`, `supersededBy`, `partiallySupersedes`, and `partiallySupersededBy` fields contain ADR IDs. The validator checks each target exists and differs from the source. Record each direction explicitly when warranted. Keep the specific clauses affected in the prose. A partial replacement retains the applicable lifecycle status. An incoming relationship can exist without its inverse.

The CLI in `scripts/adr-rules.mjs` assembles the record reader, rule histories, and index renderer. The shared reader in `scripts/adr-record.mjs` applies the same schema to authoring, queries, and migration. The log reader in `scripts/adr-decision-log.mjs` selects the lifecycle directories and locates cited decisions. Only the one-time migration command imports the legacy Markdown reader. A normal query reads the log and glossary. An explicit index refresh writes the generated block in `docs/adrs/README.md`.

### Decision and term lookup

`--related ADR-020` shows the selected decision and its direct neighbors across the lifecycle directories. It reads all six relationship fields from both ends and labels each relationship from the selected decision's perspective. ADR-020 points back to its predecessor in this view because ADR-016 identifies ADR-020 as its successor. A reciprocal declaration produces one row. Distinct relationship kinds between the same two decisions produce separate rows. [Decision view and glossary ownership](../../docs/adrs/implemented/ADR-083-query-decision-history-and-terminology.yaml)

`--term "Agent CI"` finds the Local CI concept by its historical name. It shows the definition, owning spec, and the decision that documents the rename, followed by each ADR whose title or prose mentions a current or historical name. Matches include extra section headings and bodies. Lookup ignores case and matches whole names across whitespace. A mention can occur in an alternative the authors rejected. Open the decision to see how they used the term. The pilot lives in the [quality-gate spec](../quality-gate/spec.md).

To publish a concept, start the owning `specs/<domain>/spec.md` with YAML frontmatter delimited by `---` lines. Write `concepts:` at the start of a line in that block.

```yaml
concepts:
  local-ci:
    label: Local CI
    aliases:
      - name: Agent CI
        source: ADR-053
    definition: The tool that runs the repository's GitHub Actions workflow locally in Docker.
```

Each entry requires a stable ID, label and definition. Aliases are optional. Use a string for an alias, or a `{name, source}` pair to credit a decision. A cited ADR must exist under `docs/adrs/`. Term lookup displays its title, date when available, and status before the list of mentions. Term lookup, validation, and index refresh report missing alias sources. An ID or name must resolve to one feature concept across participating specs. Labels and aliases must be distinct after ignoring case and normalizing whitespace. Keep a former label as an alias when the same concept is renamed. Introduce a new ID and retain the old definition when the meaning changes. Reviewers assess changes in meaning. A feature can omit the glossary entirely. [Concept schema](concepts.schema.json)

`--term baseline-local-gate` shows the gate's definition, command, active or retired status, and the published revisions that explicitly assign it a mutation mode. The same lookup accepts Local CI conditions, built-in outcome IDs, and a project's question and answer IDs. A named readiness condition shows the current fallback separately. A question lists its answer meanings. An answer lists the revisions that selected it for that question. A declared term can be queried before its first published use.

When a short ID has several meanings, the diagnostic lists the choices. Select a feature concept with `concept:<id>`, a gate, case, or project question with `rule:<rule-id>/<id>`, a built-in outcome with `rule:<rule-id>/outcomes/<id>`, or a project answer with `rule:<rule-id>/<question-id>/<answer-id>`. Each definition stays in its original vocabulary.

`--records <directory>` scopes decisions, policy histories, project questions, evidence lookups, and name mentions to the selected log. Feature concepts and quality-gate terms come from the project specs. An alias source always resolves against the primary log, even if the pilot contains an unrelated decision with the same ID. View commands print to standard output.

### Reviewing changed evidence

Pass one or more changed repository-relative file paths to `--evidence`. For example, `node scripts/adr-rules.mjs --evidence scripts/run-quality-gate.test.mjs AGENTS.md` finds ADR-043's mutation settings and ADR-046's readiness conditions. A citation to a Markdown heading matches the containing file and retains its fragment in the output.

The command reports each matching current rule with its explicit expectations. It also lists supplied paths without current citations. Matches come from declared evidence in the terminal revision of each published rule. A path still matches when a change removes the file or its heading. Use `--check` to validate the references against the working tree. A reviewer determines whether a change affects the policy.

### One-time Markdown migration

From the downstream repository root, run `node scripts/migrate-adrs.mjs` to preview the conversion. Review diagnostics and the planned paths, then run `node scripts/migrate-adrs.mjs --write`. The converter reads legacy template headings and metadata across the three lifecycle directories. It preserves authored Markdown within the corresponding prose fields, any existing rule revisions, and the original accepted label of historical decisions filed as implemented. Review the resulting Git diff and update links from external repositories separately. [Downstream update pack](../../.template/updates/2026-11-25-typed-adr-rules/README.md)

A relationship written as a Markdown link must point to the local record named by its label. Correct mismatched paths before applying the migration. In update-pack manifests, the converter rewrites complete repository-relative path values, including filenames containing spaces or parentheses.

### Optional policy histories

Add `rules` when contributors repeatedly need a policy's current answer and amendments have changed its scope or outcome. A project can validate ordinary records with an empty rule history. Only implemented or superseded records contribute revisions to published answers.

- Each revision's `id` selects its payload. `local-mutation-testing` uses `gates` and `local-ci-readiness` uses `cases`. A successor names its predecessor's ADR identifier in `replaces`. Each current revision cites its `evidence`. [Record schema](record.schema.json)
- The quality-gate glossary defines the local gate scripts in `gateTerms`, the optional Local CI command in `localCi.script`, and the meanings of its readiness cases in `localCi.cases`. [Glossary](../quality-gate/spec.md) · [Glossary schema](gate-terms.schema.json)

Projects can publish either rule independently. The glossary needs only the vocabulary for the policies the project uses. Each term keeps its meaning across revisions. Introduce a new identifier when a gate's scope or meaning changes, even if its npm command keeps the same name. Retain the previous definition with `retired: true` when the gate leaves current use. It may name a removed script or a name later reused by another gate. The CLI checks vocabulary references. Reviewers check that revised wording preserves each term's meaning.

### Project-owned questions

For a product rule, add `project-rules.yaml` to the YAML log directory. Its keys are project-owned rule IDs. Each rule defines `questions`. Each question has a stable ID, a one-line `question`, and an `options` map from answer IDs to plain-language meanings. The template reserves its two existing policy IDs. [Vocabulary schema](project-rules.schema.json) · [Ownership decision](../../docs/adrs/implemented/ADR-078-keep-product-rules-with-the-project.yaml)

A decision selects one option per question in its revision's `answers` map. Older revisions may omit questions added later. The current revision and a reviewed proposal answer every defined question. Introduce a new question and its implemented answer together. To rehearse them before promotion, use a separate pilot log. Draft review compares answers within the published vocabulary. Set `evidence` to a repository-relative test path or a nonempty list of distinct test paths when the answers span suites. The CLI validates each path and includes every reference in its text, JSON and generated index. Shared tooling validates the IDs, vocabulary, and history. The project's tests establish whether the selected answers match behavior. Use a fresh option ID when its meaning changes. Historical answers resolve against the checked-in vocabulary, so definition edits need review.

To query an isolated pilot, run `node scripts/adr-rules.mjs --records <directory> <rule-id>` from the project root. The directory must exist inside the project and contain the lifecycle directories used by the pilot. Its own `README.md` holds the generated rule section. The same option works with `--json`, `--check`, `--write-index`, and `--check-draft`. An omitted `--records` selects `docs/adrs/`. Evidence always resolves from the project root. A test file can live directly in that directory. When the selected log contains a project vocabulary, JSON includes it in `projectRules` alongside the ordered revisions.

## Contract

For each rule ID, the predecessor links must form a single chain. The first revision has no predecessor. Each successor points to an existing revision of the same rule, and each revision has at most one successor. Reject duplicate revisions, missing predecessors, disconnected histories, forks, and cycles. The terminal revision supplies the current rule regardless of file order.

Each revision replaces the preceding settings for its rule in full. A current revision must cite evidence and belong to a decision that has not been superseded. Other rules in that ADR retain their own histories. These rule kinds share the same history traversal, CLI queries, and index generation.

**Mutation scheduling.** ADR-022 scheduled full mutation testing in the `all-changes-local-gate`. ADR-025 kept the full run but narrowed the readiness baseline to non-documentation changes, introducing `baseline-local-gate` for the same command. ADR-028 made the run incremental. ADR-043 moved it to the explicit deep gate. Gate values are `full`, `incremental`, or `none`.

An omitted historical gate has no declaration in that revision. Every historical or current revision may assign at most one gate meaning to a given npm script. The current revision covers exactly the active terms in `gateTerms`, each mapped to a distinct, existing npm script. Its evidence names the gate-runner test file. The integration test compares the active settings with the runner and package scripts. Running Stryker supplies the mutation score.

**Local CI readiness.** Each `cases` key resolves in `localCi.cases`. A revision may assign one common outcome, `required` or `may-skip`, to any number of named cases. Matching any one of those cases selects that outcome. The mandatory `otherwise` gives the outcome when none matches. ADR-019 documented Local CI as the readiness baseline. ADR-025 allowed qualifying documentation-only edits to skip it. ADR-046 required Local CI for GitHub Actions workflows, package metadata or installation, build or container setup, browser CI setup, or an explicit request for full PR or release readiness. ADR-086 permits skipping Local CI for every change. Omit `localCi.script` when replay is absent. Any current requirement for replay needs a declared, installed command. Historical requirements remain readable. Its evidence links a plain-text heading in the written contributor instructions, such as `AGENTS.md#verification`. Use the GitHub section anchor, including its numeric suffix when a heading repeats. Contributors judge which cases apply to their change. [Verification policy](../../AGENTS.md#verification)

### Reviewing a proposal

Run `node scripts/adr-rules.mjs --check-draft <file>` with one typed ADR under `docs/adrs/proposed/`. For each rule it declares, the command validates the draft against the existing schema and glossary and compares it with that rule's latest implemented revision. A successor must name that revision in `replaces`. A supported rule with no implemented history can start without a predecessor. The review reports missing proposal evidence as pending and validates any evidence reference supplied. Evidence is required when the revision becomes current.

For Local CI, the report shows additions and removals of named cases separately from changes to the `otherwise` fallback. A named match takes precedence even for mixed work. An ordinary source edit that also changes browser CI meets the named browser CI condition.

Mutation proposals normally use the active gate IDs in the quality-gate glossary. To preview a new meaning for an existing npm command, add the optional top-level `gateTermReplacements` map. Give the proposed term a fresh ID, identify the active term it would replace, and define the new scope. The proposed term inherits its predecessor's npm script. Include the new ID and the other active gates in the draft's complete mutation revision. [Record schema](record.schema.json)

To try the example against ADR-043, save it as `docs/adrs/proposed/ADR-079-narrow-local-gate.yaml` and pass that path to `--check-draft`.

```yaml
adrSchema: 1
id: ADR-079
title: Narrow the local readiness gate
status: proposed
context: The ordinary readiness gate currently covers tooling changes as well as deployed Worker source.
decision: Limit the ordinary readiness gate to Worker source.
gateTermReplacements:
  worker-source-local-gate:
    replaces: baseline-local-gate
    definition: The local readiness check for changes to deployed Worker source.
rules:
  - id: local-mutation-testing
    replaces: ADR-043
    gates:
      worker-source-local-gate: none
      deep-local-gate: incremental
```

Draft review is read-only. Published queries, JSON, and the index continue to use the canonical glossary and implemented revisions. At implementation, mark the old term `retired: true` in the quality-gate glossary and add the new term with the inherited script and reviewed definition. Remove `gateTermReplacements` from the ADR, keep the new ID in `gates`, and cite the test that verifies the implemented gate in `evidence`.

### Query and verification

`--history <rule-id>` compares every published revision in predecessor order and marks the current decision. Each row represents a gate scope, a readiness condition, or a project-owned question. An absent value means that revision made no explicit declaration for the row. For Local CI, the fallback supplies the outcome when none of the named conditions matches. The table links to the source decisions and the command includes the current evidence. Each published rule in the generated index also has a collapsible comparison.

| Command                                                   | Result                                                                                                                                     |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `node scripts/adr-rules.mjs`                              | Show current typed rules.                                                                                                                  |
| `node scripts/adr-rules.mjs --history <rule-id>`          | Print a Markdown comparison of published revisions and their current evidence.                                                             |
| `node scripts/adr-rules.mjs --related ADR-020`            | Find direct amendments and full or partial replacements declared from either end.                                                          |
| `node scripts/adr-rules.mjs --term "Agent CI"`            | Find the concept by name and see which decisions mention its current label or aliases.                                                     |
| `node scripts/adr-rules.mjs --term baseline-local-gate`   | Read a policy term's definition and see its explicit uses across revisions.                                                                |
| `node scripts/adr-rules.mjs --evidence <file> [file ...]` | Find current rules that cite the supplied paths and show their expectations.                                                               |
| `node scripts/adr-rules.mjs local-mutation-testing`       | Show which gates run mutation testing and trace their revisions.                                                                           |
| `node scripts/adr-rules.mjs local-ci-readiness`           | Show when Local CI is required or may be skipped and trace the decisions that changed this guidance.                                       |
| `node scripts/adr-rules.mjs --json`                       | Emit `terms` and a `rules` array. Each rule has an `id` and ordered `history`. When the Local CI glossary is present, also emit `localCi`. |
| `node scripts/adr-rules.mjs --check`                      | Validate records, rule evidence, concept definitions and names, and the generated index section without writing files.                     |
| `node scripts/adr-rules.mjs --write-index`                | Refresh only the section between the `adr-rules:start` and `adr-rules:end` comments in the ADR index.                                      |
| `node --test scripts/run-quality-gate.test.mjs`           | Exercise baseline and deep gate selection through the runner.                                                                              |
| `node --test scripts/adr-rules.test.mjs`                  | Verify the portable validator and queries against disposable projects.                                                                     |

The CLI reads the repository from the current working directory. Normal commands validate the records in all lifecycle directories. Draft review checks the named proposal against the implemented history. Text queries show the gate scope alongside its command. JSON `terms` preserves both active and retired definitions. Each revision takes its rationale from the first paragraph of `context`.

The index's lifecycle tables retain their human-written summaries. For published rules, place `<!-- adr-rules:start -->` and `<!-- adr-rules:end -->` on separate lines around the generated section. The index displays HTML in glossary labels literally and keeps each description in one list item. Projects with zero published rules can omit the glossary, npm scripts, and index markers. The template's own policy regression tests live in `scripts/template-adr-policy.test.mjs`. Downstream teams can use the portable fixtures with their own decision numbers and add tests for their own policies.
