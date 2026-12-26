# Verification and recovery

## Offline

- Run `npm run test:deploy` and `npm run quality:gate`. The copied tests use fixtures. They never need real credentials.
- Confirm the release job installs the locked tools in a fresh checkout, the build succeeds without secrets and the workflow pins actions to reviewed commits. Confirm verification must succeed first. Inspect the stale-commit, branch and repository guards.
- Exercise incorrect host, extra route, preview, policy change, unexpected binding and failed probe cases. A failed preflight must prevent publication. The release runner must clean up its temporary config after failure.
- Review every migration against a disposable local database and the previous application version.

## First approved release

Record the current Worker version and recovery procedure. Check that the release ran for the intended SHA and that Cloudflare shows the new version on the existing domain. A successful signed-out probe proves only the configured HTTP response. For a private app, test a real signed-in flow separately. Check that previews and alternate hostnames cannot serve content.

## If a check fails

1. Identify the last completed operation. A failed post-deployment check can mean the new version is already serving traffic. A migration can succeed even when publication fails.
2. Pause releases by disabling the workflow or removing its secret. Inspect the Worker version, Access policy and database migration history. Investigate changed fingerprints before approving replacements.
3. Restore a compatible version by reverting the affected commit and releasing the reviewed fix, or use the project's approved rollback process. Reverting code leaves applied database changes in place. Plan a compatible forward migration when necessary.
4. Recheck the intended hostname and access boundaries before resuming releases. Rotate an exposed token immediately.
