# Engineering Quality Skills Capability Kit

Use `test-review` when a project needs help identifying lost protections, negative tests that pass for the wrong reason, or fixtures that depend on real user state. The skill guides an agent's review without adding runtime dependencies or automated checks.

## Apply

1. Review `manifest.json` and the target's existing review guidance. Skip the kit if the project already covers these checks.
2. Copy or merge `files/.codex/skills/test-review/` into `.codex/skills/test-review/`. Preserve the MIT license and [`cniska/skills`](https://github.com/cniska/skills) revision `2c83858f1d801369355a761ce3ba9b492f5c642f` in the skill metadata.
3. Register `test-review` in the target's agent instructions for test coverage reviews. Preserve stronger local rules.
4. Follow [checks.md](checks.md) and run the target's usual documentation checks.
