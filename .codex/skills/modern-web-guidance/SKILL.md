---
name: modern-web-guidance
description: Retrieve pinned, Baseline-aware browser guidance for platform choices and fallbacks, or scan for legacy patterns during an explicit modernization audit.
---

# Modern Web Guidance

Use focused web-platform guidance as implementation input while keeping repository architecture, specs, source conventions, and verification authoritative.

## Retrieve

Search for one browser capability with a short action-oriented English query (for example, "light dismiss dialog"). Omit framework and application names; split distinct concerns into separate queries. If results are weak, rephrase once with the concrete UI or platform term.

```bash
npm run --silent web:guidance -- search "<query>"
```

Retrieve only the most relevant guide IDs:

```bash
npm run --silent web:guidance -- retrieve "<id>"
```

Multiple IDs are appropriate only when the task crosses distinct concerns. Do not retrieve unrelated guides to fill a search gap. When retrieval returns an operating-system temporary file path, read the complete guide there before applying it.

Use the repository command for search, retrieval, and scanning. It pins the reviewed CLI and disables telemetry and file logging. If the package is unavailable or the topic is uncovered, use current primary web-platform documentation and state the fallback. Use the template’s update process for changes to this adapted skill. Upstream installation, update, and configuration commands can overwrite it. Normal invocations use npm’s existing cache and may create temporary guide files. Use a disposable npm cache for upgrade verification.

## Modernization Audit

Use the scanner only for an explicit broad modernization or legacy-pattern audit of a repository or directory. For a specific feature or component, use focused retrieval instead.

```bash
npm run --silent web:guidance -- legacy-scan "<path>" --json
```

Inspect each candidate in context against its `keepWhen` / `dropWhen` rubric. Drop false positives, vendor code, and intentional fallbacks. For an audit-only request, stop after reporting the verified findings and intended changes. When modernization is authorized, pass the finding’s guide ID to the repository’s retrieve command. Ignore the unpinned `retrieveCommand` emitted in JSON. Preserve browser fallbacks, implement within scope, and rerun the scan plus relevant project checks.

The scanner covers only a subset of guides and skips docs and tests by default. No findings is not a comprehensive audit, and exit status 0 does not mean no findings. Do not add it as a CI gate or change safe code merely to clear retained matches.

## Missing Browser Types

When a justified browser API lacks TypeScript declarations, consider [modern-web-types](https://philipwalton.com/articles/modern-web-types/) as an opt-in alternative to handwritten declarations or type suppression. It is not a default template dependency. Before adoption, read its current installation documentation, obtain dependency approval, pin the reviewed version, and verify library replacement with the project’s active TypeScript toolchains. Keep adoption scoped to browser typing; do not replace Cloudflare runtime types. Available declarations do not establish browser support: preserve feature detection and the usable fallback required below.

## Apply

- Use Baseline Widely available features for core behavior unless the project records a narrower target.
- Treat newer features as progressive enhancements with a usable core path.
- Prefer feature detection and small local fallbacks; ask before adding a polyfill or dependency.
- Adapt retrieved examples to the typed-client boundary in `ARCHITECTURE.md`; never restore inline handlers or scripts.
- Treat Chromium Playwright or Lighthouse output as Chromium evidence, not cross-browser proof.
- Use `frontend-design` for visual direction and `web-perf` for measured performance diagnosis.

Skip this skill for copy-only work, routine changes that apply established repository patterns, backend-only Worker code, CI, and general tooling.

Provenance and current package coordinates are recorded in `docs/adrs/implemented/ADR-072-adopt-modern-web-guidance-v1.yaml` and `specs/agent-skills/spec.md`; `ADR-052` records the original scoped integration.
