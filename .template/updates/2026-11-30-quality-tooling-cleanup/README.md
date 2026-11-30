# Run quality commands from checkouts with spaces

The previous entry-point check could report success without running a command when the checkout path contained spaces. This update also simplifies coverage discovery, affected-test selection, and capability fixture setup.

## Apply

Review `patch.diff` and run `git apply --check <path-to-pack>/patch.diff` in the target checkout. If it applies cleanly, run `git apply <path-to-pack>/patch.diff`.

For a project that kept only some template tools, port the changes that apply.

- On the template's Node 24.22.3 baseline, use `import.meta.main` for the quality gate, source-shape check, capability verifier, and deployment wrapper. If the deployment kit was already installed, apply the same change to the project's copy of `scripts/run-deployment-safety.mjs`.
- Walk the coverage source tree once and check the resulting paths for runtime and unit test files using the project's existing filters.
- Move the test-environment file list into the affected-file helper shared by the guardrail and test runners. Keep project-specific entries that trigger full coverage.
- Pass the composed capability manifest to the fixture dependency checker. Projects that supplied their own dependency or Wrangler overrides should retain those customizations.

## Verify

Run `node --test scripts/run-quality-gate.test.mjs` to exercise a failing phase from a path with spaces. Run `npm run quality:gate` for coverage, browser checks, and capability verification.
