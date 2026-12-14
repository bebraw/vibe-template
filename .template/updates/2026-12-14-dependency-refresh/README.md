# Refresh the Node 24 toolchain

Inspect `patch.diff` and try `git apply --check` before applying it. For projects that diverged, update only the tools they use:

1. Align `package.json` and `.nvmrc` on [Node 24.24.0](https://nodejs.org/en/blog/release/v24.24.0), with npm 11.21.3 and `@types/node` 24.19.5.
2. Pair Playwright 1.66.0 with `mcr.microsoft.com/playwright:v1.66.0-noble` and install the matching Chromium binaries. Use Lighthouse 13.8.0. Verify screenshot tracing and both full Lighthouse audits in the matching image. The template collected eight frames and a final screenshot in each mode on Linux ARM64.
3. Use Fallow 3.58.0, Oxlint 1.97.0, oxmutate 2.19.6, pnpm 12.29.0, Prettier 3.10.3, Wrangler 4.173.1 and the Cloudflare Vitest plugin 1.11.3 where applicable.
4. For Modern Web Guidance, use 1.0.4 with both privacy flags. Copy the [reviewed provenance](../../../specs/agent-skills/spec.md) and check search, retrieval and scanning in a disposable npm cache.
5. Regenerate the target lockfile, retaining the Local CI override where applicable. Check the full audit: `typed-rest-client` 2.3.1 pins vulnerable `qs` 6.15.1. The template resolves 2.3.0 with shared `qs` 6.17.2. Verify a clean install, run the applicable checks in `update.json`, and record this update ID.
