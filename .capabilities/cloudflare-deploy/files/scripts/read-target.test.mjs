import assert from "node:assert/strict";
import test from "node:test";
import { inspectTarget } from "./read-target.mjs";

const account = "a".repeat(32);
const zone = "b".repeat(32);
const hostname = "app.example.org";
const worker = "example-worker";
const scopedPath = "/workers/workers/" + worker;
const token = "fixture-secret";

function fixture() {
  const target = { hostname, worker, zone: "example.org", paths: ["/"], access: null, database: null };
  const endpoints = {
    "/zones": [{ id: zone, name: target.zone, status: "active", account: { id: account } }],
    ["/zones/" + zone + "/workers/routes"]: [],
    [scopedPath]: {
      id: "c".repeat(32),
      name: worker,
      subdomain: { enabled: false, previews_enabled: false },
      references: { domains: [{ hostname, zone_id: zone }] },
    },
    [scopedPath + "/previews"]: [],
  };
  const calls = [];
  const fetchImpl = async (input, init) => {
    const url = new URL(input);
    assert.equal(url.origin, "https://api.cloudflare.com");
    assert.equal(init.redirect, "error");
    assert.equal(init.method, "GET");
    assert.equal(new Headers(init.headers).get("authorization"), "Bearer " + token);
    const path = url.pathname.replace(/^\/client\/v4/, "").replace("/accounts/" + account, "");
    if (path === "/zones") assert.equal(url.searchParams.get("name"), target.zone);
    calls.push(path);
    const result = endpoints[path];
    if (typeof result === "function") return result(url);
    assert.ok(result, "Unexpected API read");
    return Response.json({ success: true, result });
  };
  return { target, endpoints, calls, inspect: () => inspectTarget(target, { token, fetchImpl }) };
}

test("a public Worker uses only zone and individual Worker reads and pins the resource IDs", async () => {
  const { target, calls, endpoints, inspect } = fixture();
  const result = await inspect();
  assert.match(result.pin, /^[0-9a-f]{64}$/);
  assert.deepEqual(result, { account_id: account, pin: result.pin });
  assert.equal(calls.length, 4);
  target.pin = result.pin;
  assert.deepEqual(await inspect(), result);
  endpoints[scopedPath].id = "d".repeat(32);
  assert.notEqual((await inspect()).pin, result.pin);
});

test("rejects alternate hosts, previews, overlapping routes and missing resources", async () => {
  for (const change of [
    (s) => (s["/zones"][0].status = "pending"),
    (s) => (s[scopedPath].name = "other"),
    (s) => (s[scopedPath].subdomain.enabled = true),
    (s) => (s[scopedPath].subdomain.previews_enabled = true),
    (s) => s[scopedPath + "/previews"].push({ name: "candidate" }),
    (s) => (s[scopedPath].references.domains[0].zone_id = account),
    (s) => (s[scopedPath].references.domains[0].previews_enabled = true),
    (s) => s[scopedPath].references.domains.push({ hostname: "other.example.org", zone_id: zone }),
    (s) => s["/zones/" + zone + "/workers/routes"].push({ pattern: "https://*.example.org/api/*" }),
    (s) => s["/zones/" + zone + "/workers/routes"].push({ pattern: "other.example.org/*", script: worker }),
  ]) {
    const { endpoints, inspect } = fixture();
    change(endpoints);
    await assert.rejects(inspect);
  }
});

test("HTTP and network errors do not include private response bodies or credentials", async () => {
  for (const handler of [
    () => Response.json({ success: false, errors: [{ message: "private@example.org" }] }, { status: 403 }),
    () => {
      throw new Error(token);
    },
  ]) {
    const { endpoints, inspect } = fixture();
    endpoints[scopedPath] = handler;
    await assert.rejects(inspect, (err) => /Cloudflare/.test(err.message) && !/@|fixture-secret/.test(err.message));
  }
});

test("binds only the requested existing D1 database, detects a replacement or binding change and rejects ambiguity", async () => {
  const { target, endpoints, inspect } = fixture();
  target.database = { name: "example-store", binding: "STORE", migrationsDir: "migrations" };
  const db = { name: target.database.name, uuid: "cbfc9397-e714-4f20-a2ea-e58011a533f7" };
  endpoints["/d1/database"] = [];
  await assert.rejects(inspect, /D1/);
  endpoints["/d1/database"].push(db);
  const original = await inspect();
  assert.equal(original.database_id, db.uuid);
  target.database.binding = "OTHER";
  const next = await inspect();
  assert.notEqual(next.pin, original.pin);
  db.uuid = "75057685-b27b-4cef-b6ff-31464ee89f93";
  assert.notEqual((await inspect()).pin, next.pin);
  endpoints["/d1/database"].push(db);
  await assert.rejects(inspect, /D1/);
});

function privateFixture() {
  const state = fixture();
  const app = {
    id: "app",
    name: "Team tool",
    type: "self_hosted",
    destinations: [{ type: "public", uri: hostname }],
    allowed_idps: ["otp"],
    session_duration: "8h",
    aud: "d".repeat(64),
  };
  const policy = {
    id: "policy",
    decision: "allow",
    session_duration: "2h",
    require: [{ login_method: { id: "otp" } }],
    include: ["a", "b", "c"].map((user) => ({ email: { email: user + "@example.org" } })),
  };
  state.target.access = { application: app.name };
  Object.assign(state.endpoints, {
    "/access/organizations": { auth_domain: "test.cloudflareaccess.com" },
    "/access/identity_providers": [{ id: "otp", type: "onetimepin" }],
    "/access/apps": [app],
    "/access/apps/app": app,
    "/access/apps/app/policies": [policy],
  });
  return { ...state, app, policy };
}

test("private pin normalizes the allowlist and changes with policy identity, audience, session or members", async () => {
  const { app, policy, inspect } = privateFixture();
  const original = await inspect();
  assert.deepEqual(original, {
    account_id: account,
    pin: original.pin,
    ACCESS_ISSUER: "https://test.cloudflareaccess.com",
    ACCESS_AUD: app.aud,
  });
  policy.include.reverse();
  policy.include[0].email.email = "C@EXAMPLE.ORG";
  assert.deepEqual(await inspect(), original);
  let pin = original.pin;
  for (const change of [
    () => policy.include.pop(),
    () => (policy.include[0].email.email = "d@example.org"),
    () => (app.aud = "f".repeat(64)),
    () => (app.session_duration = "1h"),
    () => (policy.session_duration = "1h"),
    () => (policy.id = "replacement"),
  ]) {
    change();
    const next = await inspect();
    assert.notEqual(next.pin, pin);
    pin = next.pin;
  }
});

test("rejects broader Access policies and exceptions", async () => {
  for (const change of [
    ({ app }) => (app.destinations[0].overrides = [{ behavior: "public", path_pattern: "/assets" }]),
    ({ app }) => (app.options_preflight_bypass = true),
    ({ app }) => app.allowed_idps.push("other"),
    ({ policy }) => (policy.require = []),
    ({ policy }) => (policy.decision = "bypass"),
    ({ policy }) => (policy.include = []),
    ({ policy }) => policy.include.push({ everyone: {} }),
    ({ policy }) => policy.include.push({ email: { email: "A@example.org" } }),
    ({ policy }) => (policy.include[0].email.email = "*@example.org"),
    ({ endpoints }) => endpoints["/access/apps/app/policies"].push({ decision: "bypass" }),
    ({ endpoints }) => (endpoints["/access/organizations"].auth_domain = "other.example.org"),
  ]) {
    const state = privateFixture();
    change(state);
    await assert.rejects(state.inspect, /Access/);
  }
});

test("a conflicting Access app on a later page stops deployment", async () => {
  const { app, endpoints, inspect } = privateFixture();
  endpoints["/access/apps"] = (url) => {
    const page = Number(url.searchParams.get("page") || 1);
    return Response.json({
      success: true,
      result_info: { page, total_count: 2 },
      result: [page === 1 ? app : { domain: "*.example.org/assets/" }],
    });
  };
  await assert.rejects(inspect, /Access/);
});
