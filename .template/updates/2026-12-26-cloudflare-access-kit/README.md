# Verify Cloudflare Access user identities

Use this update for a private Worker that already relies on Cloudflare Access. The patch records the identity and authorization rule in `ARCHITECTURE.md`. It changes no deployment settings.

## Apply

1. Review the current policy and list every hostname, preview and asset route that serves private content.
2. Run `git apply --check` on this pack's `patch.diff`. Apply the patch if the rule fits.
3. Compare the existing request handler with the [Cloudflare Access kit](../../../.capabilities/cloudflare-access/README.md). For first adoption, follow the full kit recipe and checks.
4. Confirm the Worker rejects missing, expired and wrong-audience assertions before it reads private data. Confirm the application checks resource permissions for the verified account.

## Fallback

If the target has moved its architecture rules, record the same requirements there. Keep an existing equivalent verifier and add any missing rejection tests.

## Verify

Run the target's normal quality gate and the kit checks. In an authorized environment, verify that a signed-out request cannot retrieve private pages, assets or API responses from any enabled hostname.
