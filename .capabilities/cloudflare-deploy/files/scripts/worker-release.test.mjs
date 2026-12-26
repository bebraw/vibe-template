import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { releaseWorker, probeRoutes } from "./worker-release.mjs";

async function setup(t) {
  const root = await mkdtemp(join(tmpdir(), "worker-release-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const calls = [];
  const config = { name: "example", workers_dev: false, preview_urls: false };
  const settings = { account_id: "a".repeat(32) };
  const options = {
    root,
    config,
    settings,
    verify: async () => {
      calls.push("verify");
      return { ...settings };
    },
    smoke: async () => {
      calls.push("smoke");
    },
    run: async (args) => {
      const path = args[args.indexOf("--config") + 1];
      assert.deepEqual(JSON.parse(await readFile(path, "utf8")), config);
      assert.equal((await stat(path)).mode & 0o777, 0o600);
      calls.push(args.map((x) => (x === path ? "<config>" : x)));
    },
  };
  return { calls, options };
}

const publish = ["deploy", "--config", "<config>", "--experimental-provision=false", "--experimental-auto-create=false"];
const dry = [...publish, "--dry-run"];
const migrate = ["d1", "migrations", "apply", "APP_DB", "--remote", "--force", "--config", "<config>"];

test("checks live routes before writing and after publishing, without D1 by default", async (t) => {
  const { calls, options } = await setup(t);
  await releaseWorker(options);
  assert.deepEqual(calls, [dry, "smoke", "verify", publish, "verify", "smoke"]);
  assert.deepEqual(await readdir(options.root), []);
});

test("uses the reviewed database binding and checks policy again before publishing", async (t) => {
  const { calls, options } = await setup(t);
  await releaseWorker({ ...options, migration: "APP_DB" });
  assert.deepEqual(calls, [dry, "smoke", migrate, "verify", publish, "verify", "smoke"]);
});

test("aborts on drift before publish or after publication and removes scratch files", async (t) => {
  for (const phase of [1, 2]) {
    const { calls, options } = await setup(t);
    let count = 0;
    await assert.rejects(
      releaseWorker({ ...options, migration: "APP_DB", verify: async () => (++count === phase ? {} : options.settings) }),
      /target changed/i,
    );
    assert.deepEqual(calls, phase === 1 ? [dry, "smoke", migrate] : [dry, "smoke", migrate, publish]);
    assert.deepEqual(await readdir(options.root), []);
  }
});

test("a failed dry run, live probe or migration stops publication", async (t) => {
  for (const fail of ["dry", "smoke", "d1"]) {
    const { calls, options } = await setup(t);
    const run = async (args) => {
      await options.run(args);
      if (fail === "dry" || args[0] === "d1") throw Error("stop");
    };
    const smoke = async () => {
      await options.smoke();
      if (fail === "smoke") throw Error("stop");
    };
    await assert.rejects(releaseWorker({ ...options, run, smoke, migration: "APP_DB" }), /stop/);
    assert.deepEqual(calls, fail === "dry" ? [dry] : fail === "smoke" ? [dry, "smoke"] : [dry, "smoke", migrate]);
    assert.deepEqual(await readdir(options.root), []);
  }
});

test("public and private probes reject one another's responses and unrelated redirects", async () => {
  const hostname = "app.example.org",
    paths = ["/", "/api/games"];
  const issuer = "https://team.cloudflareaccess.com";
  const request = (response) => async (url, options) => {
    assert.equal(new URL(url).hostname, hostname);
    assert.equal(options.redirect, "manual");
    assert.equal(options.credentials, "omit");
    return new Response(null, { status: response.status, headers: response.headers });
  };
  const page = new Response("ok");
  const login = Response.redirect(issuer + "/cdn-cgi/access/login/" + hostname + "?redirect_url=/");
  await probeRoutes({ hostname, paths }, request(page));
  await probeRoutes({ hostname, paths, issuer }, request(login));
  await assert.rejects(probeRoutes({ hostname, paths }, request(login)), /200/);
  for (const response of [page, Response.redirect(issuer + "/cdn-cgi/access/login/other"), Response.redirect("https://elsewhere.test/")]) {
    await assert.rejects(probeRoutes({ hostname, paths, issuer }, request(response)), /Access/);
  }
  await assert.rejects(probeRoutes({ hostname, paths: ["//elsewhere.test"] }, request(page)), /path/i);
});
