# Share CI change classification

Review `patch.diff` and try `git apply --check` first. This update follows `2026-12-21-verify-without-replay`. Keep an install step ID if your project still prewarms dependencies.

For a manual migration, use `git diff --no-renames --name-only -z` in the classifier and copy the regression test. Run classification alongside fast checks. Gate both expensive jobs on its result, preserving cancellation and running both on failure or missing output. Remove the server guard if full mutation testing is appropriate during replay.

Run the checks in `update.json`. On GitHub verify a docs-only change skips both jobs and a move from source into docs runs them. Record the update ID after verification.
