# Make Local CI and oxmutate optional

This patch follows `2026-12-21-typescript-stryker`. Review `patch.diff` and run `git apply --check` first. Preserve any project-specific verification and private environment files.

For a manual migration, remove `run-local-ci`, `dtu-github-actions`, the DTU override and vendor files, the DTU tests, `oxmutate`, `ci:local`, `ci:local:retry`, `mutation:feedback` and its root helper. Remove the root replay skill and example. Retain the optional kits. Update verification instructions and, if present, the typed policy and its index. Regenerate the lockfile and run the checks in `update.json`.

Use GitHub Actions for workflow validation. Keep Stryker and the browser tests. During browser upgrades, verify tracing and Lighthouse in the matching Linux ARM64 Playwright image. Record the update ID after verification.
