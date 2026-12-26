import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deploy, buildConfig, validateTarget } from "./deploy-worker.mjs";

const settings = { account_id: "a".repeat(32), pin: "c".repeat(64) };
const target = {
  worker: "example-worker",
  zone: "example.org",
  hostname: "app.example.org",
  paths: ["/"],
  access: null,
  database: null,
  pin: settings.pin,
};
const base = { name: target.worker, main: "src/worker.ts", workers_dev: false, preview_urls: false };
const db = { name: "catalog", binding: "DB", migrationsDir: "migrations" };
const binding = { database_name: db.name, binding: db.binding, migrations_dir: "migrations" };
const privateTarget = { ...target, access: { application: "Private" }, database: db };
const privateSettings = {
  ...settings,
  ACCESS_ISSUER: "https://team.cloudflareaccess.com",
  ACCESS_AUD: "d".repeat(64),
  database_id: "11111111-2222-3333-4444-555555555555",
};

test("refuses incomplete targets, paths that could leave the host and implicit public access", () => {
  for (const change of [
    { worker: "" },
    { hostname: "notexample.org" },
    { paths: [] },
    { paths: ["//third.party"] },
    { access: undefined },
    { database: { ...db, binding: "--remote" } },
    { database: { ...db, migrationsDir: "../data" } },
    { access: {} },
    { pin: "" },
  ]) {
    assert.throws(() => validateTarget({ ...target, ...change }));
  }
  assert.doesNotThrow(() => validateTarget(privateTarget));
  assert.doesNotThrow(() => validateTarget({ ...target, pin: "" }, { pinOnly: true }));
});

test("rejects mismatched Worker configuration, route mutations and unexpected migrations", () => {
  for (const change of [
    { name: "other" },
    { account_id: "b".repeat(32) },
    { workers_dev: true },
    { preview_urls: undefined },
    { routes: [] },
    { route: "example.org/*" },
    { assets: { directory: "." } },
    { assets: { directory: "public/../" } },
    { env: {} },
    { triggers: { crons: [] } },
    { d1_databases: [binding] },
    { migrations: [] },
  ]) {
    assert.throws(() => buildConfig(target, { ...base, ...change }, settings));
  }
  for (const change of [
    { d1_databases: [] },
    { d1_databases: [binding, binding] },
    { assets: { directory: "./public" } },
    { d1_databases: [{ ...binding, database_name: "different" }] },
    { d1_databases: [{ ...binding, binding: "OTHER" }] },
    { d1_databases: [{ ...binding, migrations_dir: "other" }] },
    { d1_databases: [{ ...binding, database_id: "other" }] },
  ]) {
    assert.throws(() => buildConfig(privateTarget, { ...base, d1_databases: [binding], ...change }, privateSettings));
  }
});

test("keeps app variables, omits custom builds and binds verified D1 and Access settings", () => {
  const config = buildConfig(
    privateTarget,
    {
      ...base,
      build: { command: "npm run build" },
      vars: { APP: "example" },
      d1_databases: [binding],
      assets: { directory: "./public", run_worker_first: true },
    },
    privateSettings,
  );
  assert.equal(config.account_id, settings.account_id);
  assert.equal("build" in config, false);
  assert.deepEqual(config.vars, { APP: "example", ACCESS_ISSUER: privateSettings.ACCESS_ISSUER, ACCESS_AUD: privateSettings.ACCESS_AUD });
  assert.equal(config.d1_databases[0].database_id, privateSettings.database_id);
  assert.equal("pin" in config, false);
});

test("reads the adopter's JSONC, verifies the fingerprint before writes and supports read-only inspection", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "worker-adopter-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await writeFile(join(root, "wrangler.jsonc"), "// Keep local build rules\n" + JSON.stringify(base));
  const commands = [];
  const opts = {
    root,
    target,
    inspect: async () => settings,
    smoke: async () => commands.push("probe"),
    run: async (args) => {
      const cfg = JSON.parse(await readFile(args[args.indexOf("--config") + 1], "utf8"));
      assert.deepEqual(cfg, { ...base, account_id: settings.account_id });
      commands.push(args.includes("--dry-run") ? "dry" : args[0]);
    },
  };
  const wrong = { ...target, pin: "f".repeat(64) };
  await assert.rejects(deploy({ ...opts, target: wrong }), /fingerprint/);
  assert.equal(await deploy({ ...opts, pinOnly: true, target: { ...target, pin: "" } }), settings.pin);
  assert.deepEqual(commands, []);
  await deploy(opts);
  assert.deepEqual(commands, ["dry", "probe", "deploy", "probe"]);
  assert.deepEqual(await readdir(root), ["wrangler.jsonc"]);
  await writeFile(join(root, "wrangler.jsonc"), JSON.stringify({ ...base, build: { command: "npm run build:css" } }));
  await writeFile(join(root, "package.json"), "{}");
  await assert.rejects(deploy(opts), /build:deploy/);
  await writeFile(join(root, "package.json"), JSON.stringify({ scripts: { "build:deploy": "npm run build:css" } }));
  await deploy(opts);
  assert.deepEqual(commands, ["dry", "probe", "deploy", "probe", "dry", "probe", "deploy", "probe"]);
});
