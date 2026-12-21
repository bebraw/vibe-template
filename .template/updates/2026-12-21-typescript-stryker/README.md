# Update TypeScript and Stryker

Review `patch.diff` and try `git apply --check` first. If your project has diverged:

1. Update `typescript-7` to `npm:typescript@7.1.2` for typechecking and browser builds. Keep `typescript` at `npm:@typescript/typescript6@6.0.2` for the default Stryker checker and browser fixtures using `ts.transpileModule`.
2. Update Stryker core, TypeScript checker and Vitest runner together to `10.2.0`. Mirror the pins in any copied kit manifests and recipes.
3. Regenerate the lockfile, run the applicable checks in `update.json` and record this update ID. Review the full audit separately: Stryker and Local CI still require `minimatch` 10, which has open moderate advisories at 10.2.6.
