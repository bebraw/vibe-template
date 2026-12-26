# npm Recipe

Use a Worker with TypeScript and a Node version that can execute erasable TypeScript directly (Node 24 or later). Copy `files/src/lib/cloudflare-access.ts` and `files/test/cloudflare-access.test.mjs` to the matching paths below the project root. Retain the application's own route and account code.

```sh
npm install --save-exact jose@6.3.1
```

Merge the scripts in `manifest.json` into the project. Set `ACCESS_ISSUER` to the exact HTTPS team origin, without a trailing slash. Set `ACCESS_AUD` to the application AUD tag from Access. Both are trusted deployment settings. Never derive them from request fields.

For a private Worker with Static Assets, merge these options into the relevant environment of the existing Wrangler configuration. Replace both example values. Keep an existing asset directory and binding if they differ.

```jsonc
{
  "workers_dev": false,
  "preview_urls": false,
  "vars": {
    "ACCESS_ISSUER": "https://example.cloudflareaccess.com",
    "ACCESS_AUD": "replace-with-the-application-audience",
  },
  "assets": { "directory": "./public", "binding": "ASSETS", "run_worker_first": true },
}
```

For an API-only Worker omit `assets`. Generate types with `npm run types`. Route private assets through the verifier when they require the same protection. This invokes the Worker for each asset. The edge Access policy must also cover the entire hostname.

```ts
import { createAccessVerifier, type AccessVerifier } from "./lib/cloudflare-access";

const verifiers = new WeakMap<Env, AccessVerifier>();

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    let verify = verifiers.get(env);
    if (!verify) {
      verify = createAccessVerifier(env);
      verifiers.set(env, verify);
    }

    const identity = await verify(request);
    if (!identity) {
      return new Response(null, { status: 401, headers: { "Cache-Control": "no-store" } });
    }
    // Insert the application's authorized API routes here.
    return env.ASSETS.fetch(request);
  },
};
```

The verifier follows Cloudflare's [signed assertion validation](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/). It only uses `Cf-Access-Jwt-Assertion`, pins RS256, checks issuer, one audience, time constraints, application type and user subject, and denies requests if keys are unavailable. Keep only the reusable verifier in the cache. Never retain a request or user identity there.

Choose sign-in methods in Access. For [email PINs](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/), restrict the application to that provider and include only the approved addresses in its allow policy. Do not mix an unrestricted login-method selector into the same Include list. Review existing apps before changing account-wide providers.
