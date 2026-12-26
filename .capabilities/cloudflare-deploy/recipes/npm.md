# npm recipe

## Choose the release boundary

Use the project's supported Node 24 or 26 release, a committed npm lockfile and the repository's existing quality checks. Review the [Wrangler commands](https://developers.cloudflare.com/workers/wrangler/commands/workers/) against the adopted version. The runner uses Wrangler's experimental raw configuration reader and explicit flags that disable provisioning. The tested pin is `wrangler@4.177.0`. If Wrangler is missing, agree on the dependency and run `npm install --save-dev --save-exact wrangler@4.177.0`.

Before adding a workflow or changing an existing release path, ask the owner “Should a successful check of the latest main commit publish directly to this Worker, including any D1 migrations you select?” Keep the workflow outside the active workflows directory until the release is approved.

1. Copy the scripts and `deployment.json` from [the manifest](../manifest.json). Merge the two npm scripts. Add `.wrangler-deploy-*.json` to the root ignore rules. The runner creates a private temporary config beside the original for relative paths and removes it on exit.
2. Use one top-level `wrangler.jsonc`, `wrangler.json` or `wrangler.toml` with `name`, `main`, `workers_dev: false` and `preview_urls: false`. Use a dedicated subdirectory for assets. Keep the existing custom domain in Cloudflare. Omit `route`, `routes`, named environments and triggers. Check the supported fields in `scripts/deploy-worker.mjs` before using other bindings. Disable custom-domain previews in Cloudflare as well.
3. If Wrangler runs a custom build, add an equivalent `build:deploy` npm script. For the starter, use `"build:deploy": "npm run build:css"`. The workflow runs this on a fresh checkout after `npm ci --ignore-scripts`. The runner removes `build` from the temporary config to keep custom commands outside the credentialed step.
4. In `deployment.json`, replace the example Worker, zone, hostname and probe paths. Use canonical paths that already work before release, including a representative asset and API where possible. Paths must be absolute, without queries or fragments. Choose the options below explicitly.

## Configure access and data

- **Public site** — Set `"access": null`. Every probe must respond directly with HTTP 200. Choose a stable health or home path.
- **Private site** — Use `"access": { "application": "Team portal" }` with the exact existing self-hosted application name. It must cover the entire hostname with one explicit email allowlist and require the one-time PIN provider. Other allow, bypass and exception rules stop the release. Set `assets.run_worker_first` to `true` for static assets. Reject other hostnames, verify Access assertions before handling requests and enforce application permissions. The runner injects `ACCESS_ISSUER` and `ACCESS_AUD` from the checked application.
- **No database** — Leave `"database": null` and omit D1 bindings.
- **D1 migrations** — Use `"database": { "name": "team-data", "binding": "DB", "migrationsDir": "migrations" }`. Match the Wrangler binding, database name and migration directory. Use the correct database ID or the all-zero UUID placeholder. The runner resolves and verifies the ID before applying [pending migrations](https://developers.cloudflare.com/d1/reference/migrations/). Review SQL for compatibility with the current live version.

## Approve the target

Use a dedicated [scoped API token](https://developers.cloudflare.com/workers/authorization/workers/) for the existing installation. Limit zone reads to the selected zone.

| Scope                  | Permission                                                                                 |
| ---------------------- | ------------------------------------------------------------------------------------------ |
| Selected Worker        | Individual Workers Editor                                                                  |
| Selected zone          | Zone Read and Workers Routes Read                                                          |
| Only for private sites | Account read access to Access applications, policies, organizations and identity providers |
| Only for D1 migrations | Account D1 Write, which can affect other databases in the account                          |

Review the active zone, exact Worker and custom domain, database and intended policy members in Cloudflare. Supply `CLOUDFLARE_API_TOKEN` locally through a secret manager or hidden prompt. Run `npm run deploy:pin` outside CI. This makes read-only API calls and prints a fingerprint. Review and copy the digest to `pin` in `deployment.json`, then clear the local token. The check binds resource IDs and the private policy, including normalized addresses and session durations, without storing addresses. Review the actual configuration independently before trusting the first pin or a change. Never generate an accepted pin during deployment.

## Enable the workflow

1. Review [the checks](../checks.md) and keep the deployment tests in the normal pull request gate. Copy the example workflow or merge the release job into an existing CI workflow. Replace `OWNER/REPOSITORY` with the exact GitHub repository. Adapt the Node version source and required verification jobs. Keep workflow-wide cancellation away from the release job. Retain the main-branch and latest-revision checks for manual runs.
2. Protect the release branch. Restrict changes to deployment scripts, workflows, builds and dependencies to trusted contributors. Configure `CLOUDFLARE_DEPLOY_TOKEN` as a GitHub Actions secret. For a protected environment, put the secret there and set the job's `environment` accordingly.
3. With authorization, run the workflow on `main`. Confirm that the release step ran and verify the live Worker version. Remove competing publishers for this Worker before enabling automatic pushes.
