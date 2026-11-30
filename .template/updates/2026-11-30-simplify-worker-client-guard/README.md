# Simplify Worker client guard file discovery

Use this pack in projects that adopted the template's Worker client guard. The guard uses Node's recursive directory reader to discover nested views, removing the hand-written traversal it shared with the Node import guard.

## Apply

Review the patch and run `git apply --check <path-to-pack>/patch.diff` from the target repository. If it applies cleanly, run `git apply <path-to-pack>/patch.diff`.

If the guard has diverged, replace its recursive directory walk with `readdir` using `recursive` and `withFileTypes`. Join each matching file's parent path and name. Keep any project-specific scan roots, exclusions, and ordering. The template's pinned Node 24 supports both options and `Dirent.parentPath`.

## Verify

Run `npm run worker:client-guard` for the full scan and `npm run worker:client-guard -- src/views/home.ts` for an explicit file. Run the target's quality gate.
