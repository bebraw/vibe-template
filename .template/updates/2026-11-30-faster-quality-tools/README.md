# Speed up formatting checks, fixture installs and local mutation feedback

## Apply to a full template checkout

1. Review `patch.diff` and run `git apply --check <path-to-pack>/patch.diff` in the target checkout. If the check passes, run `git apply <path-to-pack>/patch.diff`.
2. Regenerate the target's npm lockfile with `npm install --package-lock-only`, then run `npm ci` to install the pinned tools from that lockfile. Commit the updated `package-lock.json` with the manifest changes.

## Adopt selected changes

- **Formatting.** With Prettier 3.10.1, use `prettier --experimental-cli --check . --cache-location .cache/prettier` for a full check with the template's existing cache. The copyable quality kit uses `--no-cache`. Use the standard CLI for writes and affected-file checks. Its explicit-file check reports an error when an input is a symlink.
- **Capability fixtures.** Projects that verify disposable adopters can pin `pnpm@12.25.0` as a root development dependency. Port the verifier and its regression test together. The verifier runs the pinned CLI inside each temporary fixture, suppresses install scripts and lockfile writes, and declares the installer version in the fixture manifest. Keep npm for the root install and CI.
- **Mutation feedback.** Projects that use Stryker can opt into `oxmutate@2.19.1`. Copy `scripts/run-mutation-feedback.mjs`, its regression test, and the `mutation:feedback` package script from the patch. The helper copies current tracked and nonignored untracked files to a temporary directory, runs oxmutate there and prints its report to the terminal. oxmutate can count type-invalid mutants as killed. Keep Stryker as the authority for the full and incremental gates.

For any selected dependency changes, regenerate and verify the target's lockfile as described above.

## Verify

Run `npm run quality:gate` and `npm run ci:local` on a full template checkout. For a subset, exercise the commands it adopted. Use `npm run format:check` for the full formatting check and `npm run capabilities:verify` for the fixtures. Run `npm run mutation:feedback` to inspect its terminal output. Record `2026-11-30-faster-quality-tools` in the target's template update history after verification.
