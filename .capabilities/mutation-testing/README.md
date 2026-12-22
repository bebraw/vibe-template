# Mutation Testing Capability Kit

Use this kit to add the template's Stryker mutation testing setup to another npm TypeScript project.

## Adds

- Stryker mutation testing with the Vitest runner.
- TypeScript checker integration so type-invalid mutants are rejected before tests run.
- Full and incremental mutation scripts suitable for CI and an explicit deep local gate.
- Runtime-source mutation globs that exclude declarations, colocated unit tests, end-to-end tests, and test support.
- HTML and JSON mutation reports under `reports/mutation/`.

## Good Fit

- The target repo uses npm, TypeScript, and Vitest.
- Runtime code lives under `src/` or can be adapted to that convention.
- The repo already has meaningful unit tests and wants to measure assertion strength.
- Mutation testing can run as a clean CI gate with optional deep local feedback.

## Poor Fit

- The target repo does not have stable unit tests yet.
- The target repo uses a different test runner and the user does not want a translated Stryker setup.
- Runtime source does not live under `src/` and the target source boundaries are unclear.
- The repo needs a very fast pre-push-only check; mutation testing is intentionally heavier.

## Apply

1. Read `manifest.json`.
2. Confirm the target repo has TypeScript and Vitest, or apply equivalent setup first.
3. Follow `recipes/npm.md`.
4. Copy or merge `files/stryker.config.mjs` into `stryker.config.mjs`.
5. Adapt `mutate`, `tsconfigFile`, and `vitest.configFile` if the target repo uses different source or config paths.
6. Document `reports/mutation/` and `.stryker-tmp/` as workflow write targets in the target repo.
7. Run the checks in `checks.md`.

## Optional: test a specific failure mode

When asked to verify a high-risk guarantee that automated mutations may miss, start with a passing focused test in a disposable local copy. Introduce one plausible defect there, such as repeating a write on retry while returning the original response. Rerun the same test. Only a failure at the intended assertion demonstrates detection. Discard the copy afterward. This experiment leaves the working tree, Stryker score and gates unchanged.

If the test stays green, check whether the change actually violates the guarantee, whether the test reaches the affected state, and whether the assertion distinguishes the outcomes. If the guarantee has no observable failure at this boundary, flag that limitation for clarification before adding tests.
