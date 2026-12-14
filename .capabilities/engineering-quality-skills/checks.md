# Checks

Run these after applying the engineering quality skills kit to a target repo.

## Required

```bash
test -f .codex/skills/test-review/SKILL.md
test -f .codex/skills/test-review/LICENSE
```

Run the target repo's normal formatting or documentation checks after registering the skill.

## Sanity Checks

```bash
rg "^name: test-review$" .codex/skills/test-review/SKILL.md
rg "2c83858f1d801369355a761ce3ba9b492f5c642f" .codex/skills/test-review/SKILL.md
rg "test-review" AGENTS.md
```

## Expected Results

- Each skill directory contains `SKILL.md` and the upstream `LICENSE`.
- Each skill name matches its directory.
- Each skill records the reviewed upstream repository and revision.
- `test-review` names protection lost through weakened checks, verifies negative tests reach the intended guard, and checks isolation from real user state and services.
- The target repo's agent guidance explains when to invoke the skill.
- Existing project-specific authorization and verification rules remain authoritative.
