# Trim skill routing

Review `patch.diff` before applying it. Skip removals for customized workflows or names used by automation. Check with `git apply --check` first.

## Manual migration

1. Replace named requests for `brainstorming`, `review`, `correctness-review`, `security`, and `debug` with direct requests. Keep review evidence, trust boundaries, toolchain checks, and regression proof in agent guidance.
2. Remove the corresponding catalog entries and unmodified skill directories. Keep licenses with any retained copies.
3. If you distribute the engineering quality kit, update its manifest, checks, and documentation together with its copies. The template retains `test-review` and its MIT license.
4. Update local contracts and run the applicable checks in `update.json`. Record the update ID.
