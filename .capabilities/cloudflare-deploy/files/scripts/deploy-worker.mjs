import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { experimental_readRawConfig } from "wrangler";
import { inspectTarget } from "./read-target.mjs";
import { probeRoutes, releaseWorker } from "./worker-release.mjs";

const label = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const keys = new Set([
  "$schema",
  "name",
  "main",
  "account_id",
  "compatibility_date",
  "compatibility_flags",
  "workers_dev",
  "preview_urls",
  "observability",
  "build",
  "rules",
  "assets",
  "vars",
  "d1_databases",
  "placement",
  "limits",
  "minify",
  "upload_source_maps",
]);

function validPath(path) {
  return (
    typeof path === "string" && /^\/(?!\/)/.test(path) && !/[\\?#]/.test(path) && new URL(path, "https://example.org").pathname === path
  );
}

export function validateTarget(target, { pinOnly = false } = {}) {
  const { worker, hostname, zone, paths, access, database, pin } = target;
  if (
    typeof worker !== "string" ||
    !label.test(worker) ||
    typeof hostname !== "string" ||
    typeof zone !== "string" ||
    !hostname.split(".").every((part) => label.test(part)) ||
    !zone.includes(".") ||
    !zone.split(".").every((part) => label.test(part)) ||
    !(hostname === zone || hostname.endsWith("." + zone)) ||
    !Array.isArray(paths) ||
    !paths.length ||
    !paths.every(validPath)
  )
    throw new Error("Review the Worker name, zone, hostname and probe paths in deployment.json.");
  if (access !== null && (typeof access?.application !== "string" || !access.application.trim()))
    throw new Error("Choose a named Access application or explicitly set access to null for a public Worker.");
  if (
    database !== null &&
    (typeof database?.name !== "string" ||
      !database.name.trim() ||
      typeof database.binding !== "string" ||
      !/^[A-Za-z_][A-Za-z0-9_]*$/.test(database.binding) ||
      typeof database.migrationsDir !== "string" ||
      !database.migrationsDir.split("/").every((p) => /^[\w-]+$/.test(p)))
  )
    throw new Error("Specify a single D1 name, binding and migrations directory, or set database to null.");
  if (!pinOnly && (typeof pin !== "string" || !/^[a-f0-9]{64}$/.test(pin))) throw new Error("Missing deployment fingerprint.");
}

export function buildConfig(target, base, settings) {
  if (
    Object.keys(base).some((key) => !keys.has(key)) ||
    base.name !== target.worker ||
    !base.main ||
    (base.account_id !== undefined && base.account_id !== settings.account_id) ||
    base.preview_urls !== false ||
    base.workers_dev !== false
  )
    throw new Error("Unexpected Wrangler fields, target or preview settings. Review the existing-Worker recipe.");
  if (
    base.assets &&
    (!/^(?:\.\/)?[\w-]+(?:\/[\w.-]+)*\/?$/.test(base.assets.directory ?? "") || base.assets.directory.split("/").includes(".."))
  ) {
    throw new Error("Keep static assets in a dedicated subdirectory, outside the temporary deployment file.");
  }
  const config = { ...base, account_id: settings.account_id };
  // Perform custom builds before the release step receives the token.
  delete config.build;
  if (target.access) {
    if (!settings.ACCESS_ISSUER || !settings.ACCESS_AUD || (base.assets && base.assets.run_worker_first !== true))
      throw new Error("Require verified Access bindings and Worker-first private assets.");
    config.vars = { ...base.vars, ACCESS_ISSUER: settings.ACCESS_ISSUER, ACCESS_AUD: settings.ACCESS_AUD };
  }
  const db = target.database;
  const bindings = base.d1_databases ?? [];
  if (!Array.isArray(bindings) || bindings.length !== (db ? 1 : 0)) throw new Error("Unexpected D1 bindings.");
  if (db) {
    const [binding] = bindings;
    if (
      !settings.database_id ||
      binding.database_name !== db.name ||
      binding.binding !== db.binding ||
      (binding.migrations_dir ?? "migrations") !== db.migrationsDir ||
      (binding.database_id &&
        binding.database_id !== "00000000-0000-0000-0000-000000000000" &&
        binding.database_id !== settings.database_id)
    )
      throw new Error("D1 target or migration settings differ from deployment.json.");
    config.d1_databases = [{ ...binding, database_id: settings.database_id }];
  }
  return config;
}

export async function deploy({ root = process.cwd(), target, pinOnly = false, inspect = inspectTarget, run, smoke = probeRoutes } = {}) {
  target ??= JSON.parse(await readFile(join(root, "deployment.json"), "utf8"));
  validateTarget(target, { pinOnly });
  const files = (await readdir(root)).filter((file) => /^wrangler\.(?:toml|jsonc?)$/.test(file));
  if (files.length !== 1) throw new Error("Expected one top-level Wrangler config.");
  const { rawConfig } = experimental_readRawConfig({ config: join(root, files[0]) }, { useRedirectIfAvailable: false });
  if (rawConfig.build?.command) {
    const pkg = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
    if (!pkg.scripts?.["build:deploy"]) throw new Error("Move the custom build into build:deploy before releasing.");
  }
  const verify = () => inspect(target, { token: process.env.CLOUDFLARE_API_TOKEN });
  const settings = await verify();
  const config = buildConfig(target, rawConfig, settings);
  const probe = () => smoke({ hostname: target.hostname, paths: target.paths, issuer: settings.ACCESS_ISSUER });
  if (pinOnly) return settings.pin;
  if (settings.pin !== target.pin) throw new Error("Deployment fingerprint changed. Check the target and policy.");
  if (process.env.GITHUB_ACTIONS === "true") {
    for (const value of Object.values(settings)) console.log("::add-mask::" + value);
  }
  await releaseWorker({ root, settings, config, verify, smoke: probe, run, migration: target.database?.binding });
}

if (import.meta.main) {
  try {
    const args = process.argv.slice(2);
    const pinOnly = args.length === 1 && args[0] === "--pin" && !process.env.CI;
    if (
      !pinOnly &&
      (args.length ||
        process.env.GITHUB_ACTIONS !== "true" ||
        process.env.GITHUB_REF !== "refs/heads/main" ||
        !["push", "workflow_dispatch"].includes(process.env.GITHUB_EVENT_NAME))
    )
      throw new Error("Use --pin locally or the main branch release workflow.");
    const pin = await deploy({ pinOnly });
    console.log(pinOnly ? pin : "Published the existing Worker and verified its routes.");
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
