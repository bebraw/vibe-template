# Add interaction layout checks

Use this update when localized copy, asynchronous results or optional controls can move an action. Projects with no browser interface can skip it.

## Apply

1. Read [ADR-092](../../../docs/adrs/implemented/ADR-092-check-layout-stability-in-browser-tests.yaml). Identify a real interaction, a readiness signal and the controls that should stay still.
2. Run `git apply --check` with this pack's `patch.diff`. Apply it if appropriate. It records the testing convention and leaves test installation optional.
3. For first adoption follow the [npm recipe](../../../.capabilities/layout-stability/recipes/npm.md). Merge the helper and an example into the existing browser suite. Preserve application-specific checks and stricter tolerances.

## Fallback

If the target uses a different architecture document, record the convention alongside its browser tests. Retain the project's launcher, file pattern, locale fixtures and authentication setup. Use the same before and after measurements within a single viewport.

## Verify

Run the [kit checks](../../../.capabilities/layout-stability/checks.md) and the project's quality gate. Confirm a known jump fails with a control name and signed delta. Confirm the corrected layout passes and intended scrolling still works.
