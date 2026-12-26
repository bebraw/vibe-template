# Cloudflare Deploy Capability Kit

Publish a tested commit on `main` to an existing Cloudflare Worker. A push or manual GitHub Actions run starts verification. The example stays inactive until an adopter chooses a repository, records a deployment fingerprint and configures a secret.

## Good fit

A project uses npm, GitHub Actions and a single Worker on one custom domain. The production version should follow the latest verified commit. Choose a public site with HTTP 200 probes or a private site with Cloudflare Access email PIN login. Either can use a single existing D1 database.

## What runs

1. Test the checked-out revision without deployment credentials. Serialize releases and skip superseded commits.
2. Inspect the selected Worker, its host and any configured Access policy and D1 database. Compare their identity with the reviewed fingerprint.
3. Bundle with the project's Wrangler in dry-run mode and check the existing site from outside. For a private site every path must redirect to the expected team's login for that hostname.
4. Apply any opted-in migrations, check for drift, publish the Worker and repeat the identity and HTTP checks.

## Poor fit

- Use [deployment safety](../deployment-safety/README.md) when a person must review a preview and promote a version. Choose one production publisher per Worker.
- Use a separate setup procedure for first deployment, DNS, domain or policy changes. This kit never provisions resources.
- Multiple environments or domains, partial public paths, federated login, specialized bindings, Durable Object migrations and gradual rollouts need a project-specific design. The supplied checks reject unsupported settings.

## Apply

Review the [manifest](manifest.json), follow the [npm recipe](recipes/npm.md) and run the [checks](checks.md). Keep a stronger existing policy checker when adopting the release runner. The [Access kit](../cloudflare-access/README.md) covers per-request identity verification inside the Worker.

The workflow is a copyable file under this kit. Cloning the template or running its checks cannot publish an application.
