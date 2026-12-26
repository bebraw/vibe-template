# Publish verified main revisions to an existing Worker

Use this update when a project wants automatic releases or already publishes through GitHub Actions. Keep the existing manual preview path where a person approves releases.

## Apply

1. Review [ADR-091](../../../docs/adrs/implemented/ADR-091-automate-existing-worker-releases.yaml). Identify the authorized repository, current publisher, Worker, host, probes and any data migrations.
2. Run `git apply --check` with this pack's `patch.diff`. Apply it if appropriate. It records the release rule without activating a workflow.
3. For first adoption use the [kit recipe](../../../.capabilities/cloudflare-deploy/recipes/npm.md). Review access and token scope before enabling publication.

## Fallback

If the target uses a different architecture document, record the rule there. Integrate the missing checks with the existing release job. Keep any stricter application policy checks, migration restrictions and approval requirements.

## Verify

Run the project's quality gate and the kit's offline tests. Confirm that superseded commits, failed verification, unexpected domains and policy changes prevent publication. Perform a live release only with authorization for the intended target.
