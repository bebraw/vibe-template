import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { parse } from "yaml";

const workflow = parse(
  await readFile(new URL("../.capabilities/cloudflare-deploy/files/.github/workflows/deploy.yml", import.meta.url), "utf8"),
);
const { verify, deploy } = workflow.jobs;

test("the deploy kit verifies the approved repository's main revision before serialized publication", () => {
  assert.deepEqual(workflow.on, { push: { branches: ["main"] }, workflow_dispatch: null });
  assert.deepEqual(workflow.permissions, { contents: "read" });
  assert.equal(workflow.concurrency, undefined);
  assert.equal(deploy.needs, "verify");
  assert.equal(
    deploy.if,
    "github.repository == 'OWNER/REPOSITORY' && github.ref == 'refs/heads/main' && (github.event_name == 'push' || github.event_name == 'workflow_dispatch')",
  );
  assert.deepEqual(deploy.concurrency, { group: "cloudflare-production", "cancel-in-progress": false, queue: "max" });
  for (const job of [verify, deploy]) {
    assert.equal(job.permissions, undefined);
    const [checkout, setup] = job.steps;
    assert.match(checkout.uses, /^actions\/checkout@[a-f0-9]{40}$/);
    assert.equal(checkout.with["persist-credentials"], false);
    assert.equal(checkout.with.ref, undefined);
    assert.match(setup.uses, /^actions\/setup-node@[a-f0-9]{40}$/);
    assert.equal(setup.with["node-version-file"], "package.json");
    assert.equal(setup.with["package-manager-cache"], false);
  }
  assert.deepEqual(
    verify.steps.slice(2).map((step) => step.run),
    ["npm ci", "npm run playwright:install --if-present -- --with-deps", "npm run test:deploy", "npm run quality:gate"],
  );
});

test("the deployment credential is scoped to the release step after a fresh install and build", () => {
  const [install, build, guard, release] = deploy.steps.slice(2);
  assert.equal(install.run, "npm ci --ignore-scripts --no-audit --no-fund");
  assert.equal(build.run, "npm run build:deploy --if-present");
  assert.equal(guard.id, "target");
  assert.deepEqual(guard.env, { GH_TOKEN: "${{ github.token }}" });
  assert.equal(release.if, "steps.target.outputs.deploy == 'true'");
  assert.deepEqual(release.env, { CLOUDFLARE_API_TOKEN: "${{ secrets.CLOUDFLARE_DEPLOY_TOKEN }}" });
  assert.equal(JSON.stringify(workflow).match(/secrets\./g)?.length, 1);
  assert.match(release.run, /\nnode scripts\/deploy-worker\.mjs\n$/);
  const missing = spawnSync("/bin/bash", ["-ec", release.run], { encoding: "utf8", env: { PATH: "" } });
  assert.notEqual(missing.status, 0);
  assert.match(missing.stderr, /CLOUDFLARE_DEPLOY_TOKEN/);
});

test("only the current main SHA can enable the release step, and a failed lookup stops the job", async (context) => {
  const dir = await mkdtemp(join(tmpdir(), "deploy head check "));
  context.after(() => rm(dir, { recursive: true, force: true }));
  const output = join(dir, "outputs");
  const guard = deploy.steps.find((step) => step.id === "target");
  const gh = `gh() {
    [[ "$*" == "api repos/example/project/git/ref/heads/main --jq .object.sha" ]] || return 42
    [[ -n "$HEAD_SHA" ]] || return 1
    printf '%s\\n' "$HEAD_SHA"
  }`;
  const run = (head) =>
    spawnSync("/bin/bash", ["-ec", gh + "\n" + guard.run], {
      cwd: dir,
      encoding: "utf8",
      env: {
        PATH: "",
        HEAD_SHA: head,
        GITHUB_REPOSITORY: "example/project",
        GITHUB_SHA: "a".repeat(40),
        GITHUB_OUTPUT: output,
        GITHUB_STEP_SUMMARY: join(dir, "summary"),
      },
    });
  assert.notEqual(run("").status, 0);
  assert.equal(run("b".repeat(40)).status, 0);
  await assert.rejects(readFile(output), { code: "ENOENT" });
  assert.equal(run("a".repeat(40)).status, 0);
  assert.equal(await readFile(output, "utf8"), "deploy=true\n");
});
