# Verification

## Without an account

- Run `npm run types:check`, `npm run test:access` and the target's type check and quality gate.
- Verify the tests use only temporary local signing keys and a mocked issuer. They cover separate users, key reuse and recovery, missing assertions, invalid configuration, incorrect signatures, wrong team or application, expired and premature tokens, and non-user subjects.
- Test the actual entry point. Missing credentials must stop requests before storage, private assets and mutation handlers. A valid user without resource permissions must still be denied.
- Run a Wrangler dry run with automatic provisioning disabled. Confirm that no private route falls through to public assets.

The template's `npm run capabilities:verify` installs the kit into an isolated fixture, checks generated types, runs the signed-token tests and bundles a Worker without deploying it.

## On an authorized deployment

- Confirm the Access app covers all paths. Check the home page, a known static asset, a deep link and an API as a signed-out visitor. Each should prompt for authentication or deny access. Check any alternate hostnames.
- Sign in as an allowed user. Confirm a second device reaches the same account. Verify a different user cannot see private resources. Test session expiry during a read and a write.
- Confirm that removing access blocks new sessions. Revoke active sessions when immediate removal is required. Check that logs exclude assertions and personal identifiers.
