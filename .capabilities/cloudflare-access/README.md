# Cloudflare Access Capability Kit

Use this kit when a private Cloudflare Worker needs to identify the person who signed in through Access.

## Adds

- A small TypeScript verifier using `jose` and the configured team's public signing keys.
- Offline tests with real signatures, a mock certificate endpoint and no account credentials.
- A request boundary that returns `{ issuer, subject }` or `null`. The application controls the response and permissions.

## Good Fit

A Worker serves people through a single Access application. This includes Workers with Static Assets, where the [asset router does not forward `ctx.access`](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/).

## Poor Fit

- For simple gating without a per-user account, a complete Access policy may suffice. Workers that receive [`ctx.access`](https://developers.cloudflare.com/workers/configuration/cloudflare-access/) can read the identity directly.
- Public registration, non-Cloudflare issuers, multiple audiences, service credentials and machine clients need a different contract.

## Apply

1. List every private hostname, entry point and asset path. Configure a dedicated Access application and a narrow allow policy before serving private traffic. Disable unused preview and `workers.dev` routes.
2. Follow the [npm recipe](recipes/npm.md) and merge the files listed in [the manifest](manifest.json).
3. Verify every private request before dispatch. Map the verified pair to an application account. Check membership and resource permissions separately.
4. Run the [checks](checks.md). Keep a sign-in path for expired browser sessions and avoid replaying writes automatically.

[Application tokens](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/application-token/) identify a user within the issuer. Removing and re-adding a user can change the subject. Define an account recovery policy before relying on continuity. Keep tokens, claims and sign-in addresses out of logs.
