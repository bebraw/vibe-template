# Refresh development and CI dependencies

Check `patch.diff` with `git apply --check` first. The patch assumes the Node 26 update. For a customized project, apply only the relevant changes:

1. Pair Playwright 1.66.1 with `mcr.microsoft.com/playwright:v1.66.1-noble` and Lighthouse 13.9.1. Update adopted kit pins. Run screenshot tracing and both full Lighthouse audits in the matching Linux ARM64 image.
2. Pin [setup-node 7.2.0](https://github.com/actions/setup-node/releases/tag/v7.2.0) to `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` in each job. Keep existing cache settings and the Node version source.
3. Use Fallow 3.59.1, Oxlint 1.99.0, pnpm 12.30.1, Wrangler 4.177.0 and, for Room State, `@cloudflare/vitest-plugin` 1.13.2.
4. Update Modern Web Guidance to 1.0.5 with both privacy flags. Copy the [artifact provenance](../../../specs/agent-skills/spec.md) and verify search, retrieval and scanning with a disposable npm cache.
5. Regenerate the project lockfile if needed. Run the checks in `update.json` and review `npm audit` separately. Stryker 10.2.0 still requires an affected minimatch release.
