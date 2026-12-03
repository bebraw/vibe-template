# Query decision relationships, policy history, terminology and evidence

Apply this pack to a project using the template's standalone YAML decision records. It adds read-only queries for decision relationships, policy revisions, vocabulary and the policies that cite a changed file. Projects adopting YAML for the first time can use the [migration pack](../2026-11-25-typed-adr-rules/README.md) at this revision.

## Apply

From the destination root, run `git apply --check <path-to-pack>/patch.diff`, review the diff, then run `git apply <path-to-pack>/patch.diff`. The patch carries the reader, CLI, view modules, schemas and portable tests. Existing decisions can immediately supply relationships and typed rule revisions.

For a diverged checkout, port the changes in `scripts/adr-record.mjs`, `scripts/adr-rules.mjs`, `scripts/adr-rule-output.mjs` and `specs/adr-rules/gate-terms.schema.json` together with the new `concepts.schema.json` in the same schema directory. Copy the new decision-log reader, view and vocabulary modules with their tests from the patch. Port the new CLI and index cases in the existing ADR tests. Adapt the [query instructions](../../../specs/adr-rules/spec.md) to use the project's own decisions and policies.

To look up a renamed concept, add a `concepts` map to the YAML frontmatter of the owning `specs/<domain>/spec.md`. Give each entry a stable ID, a label, a definition and any useful former names in `aliases`. A plain string records an alias. An entry such as `{ name: Agent CI, source: ADR-053 }` also identifies the decision that documents the rename. Use an ADR from the destination project's primary `docs/adrs/` log. With `--records <pilot-directory>`, the CLI still resolves alias sources in the primary log and searches mentions in the selected log. [Template glossary](../../../specs/quality-gate/spec.md)

Use the vocabulary already defined for typed policies. For example, `node scripts/adr-rules.mjs --term rule:local-ci-readiness/otherwise` shows the fallback condition and the revisions that used it. If a short name has multiple meanings, select its qualified ID from the reported matches. Feature concepts use `concept:<id>`. Policy terms and project questions use `rule:<rule-id>/<term-id>`, project answers use `rule:<rule-id>/<question-id>/<option-id>`, and built-in outcomes use `rule:<rule-id>/outcomes/<outcome-id>`.

## Verify

- Run `node --test scripts/adr-*.test.mjs scripts/migrate-adrs.test.mjs`. For projects with published typed rules, run `node scripts/adr-rules.mjs --write-index` and inspect the resulting diff. Each rule gains an expandable history table in the generated index section. Run `node scripts/adr-rules.mjs --check` to validate the log and index.
- Use `node scripts/adr-rules.mjs --related <adr-id>` on a known decision and check the directions against the referenced records.
- For a project with a typed policy, run `node scripts/adr-rules.mjs --history <rule-id>` and compare the latest column with the current evidence.
- For a project with feature vocabulary, run `node scripts/adr-rules.mjs --term "<former name>"` and check its definition and mentions.
- Run `node scripts/adr-rules.mjs --evidence <changed-path> [more-paths...]` with repository-relative filenames. On this template, `scripts/run-quality-gate.test.mjs` identifies the policy for local mutation testing and `AGENTS.md` finds the cited verification heading. The lookup can identify a current citation after its target file or heading was removed. Use it during review to find the expectation, then run `--check` to validate the evidence.

Run the destination's quality gate and record `2026-12-03-adr-views` in its applied update history.
