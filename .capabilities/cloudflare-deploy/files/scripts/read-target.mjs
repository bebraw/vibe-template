import { createHash } from "node:crypto";

function ensure(condition, message) {
  if (!condition) throw new Error(message);
}

// This client has no provisioning path. Never echo the upstream body or request headers.
function reader(token, fetchImpl) {
  ensure(typeof token === "string" && token.trim(), "Set CLOUDFLARE_API_TOKEN.");
  async function get(path) {
    let response, body;
    try {
      response = await fetchImpl("https://api.cloudflare.com/client/v4" + path, {
        method: "GET",
        redirect: "error",
        signal: AbortSignal.timeout(20000),
        headers: { authorization: "Bearer " + token },
      });
      body = await response.json();
    } catch {
      throw new Error("Cloudflare read failed. Check connectivity and the API response.");
    }
    const endpoint = path
      .split("?")[0]
      .replace(/^\/(accounts|zones)\/[a-f0-9]{32}/, "")
      .replace(/\/access\/apps\/[^/]+/, "/access/apps/:id");
    ensure(
      response.ok && body?.success === true && body.result != null,
      "Cloudflare GET " + endpoint + " failed (" + response.status + ").",
    );
    return body;
  }
  async function list(path) {
    const rows = [];
    for (let page = 1; page <= 100; page++) {
      const suffix = page === 1 ? "" : (path.includes("?") ? "&" : "?") + "page=" + page;
      const { result, result_info: info } = await get(path + suffix);
      ensure(Array.isArray(result) && (!info?.page || info.page === page), "Invalid Cloudflare list response.");
      rows.push(...result);
      if (!(page < info?.total_pages || rows.length < info?.total_count)) return rows;
      ensure(result.length, "Incomplete Cloudflare list response.");
    }
    throw new Error("Too many pages to verify the complete Cloudflare list.");
  }
  return { list, read: async (path) => (await get(path)).result };
}

function covers(hostname, uri) {
  const pattern = uri
    ?.toLowerCase()
    .replace(/^https?:\/\//, "")
    .split(/[/:]/)[0];
  return (
    !!pattern &&
    new RegExp(
      "^" +
        pattern
          .split("*")
          .map((part) => RegExp.escape(part))
          .join(".*") +
        "$",
    ).test(hostname)
  );
}

async function inspectWorker(api, root, zoneId, { worker, hostname }) {
  const routes = await api.list("/zones/" + zoneId + "/workers/routes");
  ensure(!routes.some((route) => route.script === worker || covers(hostname, route.pattern)), "Overlapping Worker route.");
  const path = root + "/workers/workers/" + encodeURIComponent(worker);
  const service = await api.read(path);
  ensure(service.name === worker && /^[a-f0-9]{32}$/.test(service.id), "Unexpected Worker identity.");
  ensure(service.subdomain?.enabled === false && service.subdomain.previews_enabled === false, "Disable workers.dev and preview URLs.");
  const domains = service.references?.domains;
  const domain = domains?.[0];
  ensure(
    Array.isArray(domains) &&
      domains.length === 1 &&
      domain.hostname === hostname &&
      domain.zone_id === zoneId &&
      domain.enabled !== false &&
      !domain.previews_enabled &&
      (domain.environment ?? "production") === "production",
    "Expected one production custom domain.",
  );
  // The domain reference may omit its preview toggle. Also reject any deployed previews.
  ensure(!(await api.list(path + "/previews")).length, "Unexpected Worker previews.");
  return service.id;
}

async function inspectAccess(api, root, { hostname, access }) {
  const { auth_domain } = await api.read(root + "/access/organizations");
  ensure(/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.cloudflareaccess\.com$/.test(auth_domain), "Unexpected Access issuer.");
  const providers = (await api.list(root + "/access/identity_providers")).filter((provider) => provider.type === "onetimepin");
  const otp = providers[0]?.id;
  ensure(providers.length === 1 && otp, "Expected one Access PIN provider.");

  const apps = (await api.list(root + "/access/apps")).filter(
    (app) =>
      app.name === access.application ||
      covers(hostname, app.domain) ||
      app.destinations?.some((d) => covers(hostname, d.uri)) ||
      app.self_hosted_domains?.some((domain) => covers(hostname, domain)),
  );
  ensure(apps.length === 1 && apps[0].id && apps[0].name === access.application, "Expected one matching Access application.");
  const path = root + "/access/apps/" + encodeURIComponent(apps[0].id);
  const app = await api.read(path);
  const destination = app.destinations?.[0];
  ensure(
    app.id === apps[0].id &&
      app.type === "self_hosted" &&
      app.name === access.application &&
      app.destinations?.length === 1 &&
      destination.type === "public" &&
      destination.uri === hostname &&
      !destination.overrides?.length &&
      !app.options_preflight_bypass &&
      !app.allow_authenticate_via_warp &&
      !app.oauth_configuration?.enabled &&
      app.allowed_idps?.length === 1 &&
      app.allowed_idps[0] === otp &&
      app.session_duration &&
      /^[a-f0-9]{64}$/.test(app.aud),
    "Expected one Access hostname with PIN login and no bypasses.",
  );

  const policies = await api.list(path + "/policies");
  const [policy] = policies;
  ensure(
    policies.length === 1 &&
      policy.id &&
      policy.decision === "allow" &&
      !policy.exclude?.length &&
      policy.require?.length === 1 &&
      Object.keys(policy.require[0]).length === 1 &&
      policy.require[0].login_method?.id === otp &&
      Array.isArray(policy.include) &&
      policy.include.length,
    "Expected a single Access allow policy requiring a PIN.",
  );
  const emails = policy.include.map((rule) => {
    const email = rule.email?.email?.trim().toLowerCase();
    ensure(Object.keys(rule).length === 1 && /^[^\s*@]+@[^\s*@]+\.[^\s*@]+$/.test(email), "Expected explicit Access email rules.");
    return email;
  });
  ensure(new Set(emails).size === emails.length, "Duplicate Access email rules.");
  return {
    issuer: "https://" + auth_domain,
    aud: app.aud,
    identity: [app.id, app.name, app.session_duration, otp, policy.id, policy.session_duration, emails.sort()],
  };
}

export async function inspectTarget(target, { token, fetchImpl = fetch }) {
  const api = reader(token, fetchImpl);
  const zones = await api.list("/zones?name=" + encodeURIComponent(target.zone));
  const [zone] = zones;
  const account = zone?.account?.id;
  ensure(
    zones.length === 1 &&
      zone.name === target.zone &&
      zone.status === "active" &&
      /^[a-f0-9]{32}$/.test(zone.id) &&
      /^[a-f0-9]{32}$/.test(account),
    "Expected one active Cloudflare zone.",
  );
  const root = "/accounts/" + account;
  const workerId = await inspectWorker(api, root, zone.id, target);
  const settings = { account_id: account };
  const identity = ["worker-v1", target.zone, zone.id, target.hostname, target.worker, workerId];
  if (target.database) {
    const { name, binding, migrationsDir } = target.database;
    const databases = (await api.list(root + "/d1/database?name=" + encodeURIComponent(name))).filter((db) => db.name === name);
    ensure(
      databases.length === 1 && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(databases[0].uuid),
      "Expected one existing D1 database.",
    );
    settings.database_id = databases[0].uuid;
    identity.push([name, binding, migrationsDir]);
  }
  if (target.access) {
    const access = await inspectAccess(api, root, target);
    settings.ACCESS_ISSUER = access.issuer;
    settings.ACCESS_AUD = access.aud;
    identity.push(access.identity);
  }
  // Only a fingerprint of the complete installation leaves this function with its bindings.
  const pin = createHash("sha256")
    .update(JSON.stringify([identity, settings]))
    .digest("hex");
  return { ...settings, pin };
}
