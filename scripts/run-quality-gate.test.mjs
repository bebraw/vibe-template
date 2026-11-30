import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFile, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { deepQualityGateSteps, formatDuration, runQualityGate, selectQualityGateSteps, startHeartbeat } from "./run-quality-gate.mjs";

test("the CLI returns a failing phase's exit code in a checkout with spaces", async (context) => {
  const root = await mkdtemp(join(tmpdir(), "quality gate "));
  context.after(() => rm(root, { recursive: true, force: true }));
  await copyFile(new URL("./run-quality-gate.mjs", import.meta.url), join(root, "run-quality-gate.mjs"));
  await writeFile(join(root, "package.json"), JSON.stringify({ scripts: { "quality:gate:fast": 'node -e "process.exit(7)"' } }));

  const result = spawnSync(process.execPath, ["run-quality-gate.mjs"], { cwd: root, encoding: "utf8" });

  assert.equal(result.status, 7, result.stderr);
});

test("selects baseline and deep quality-gate phases", () => {
  assert.deepEqual(selectQualityGateSteps([]), [
    { label: "fast checks", script: "quality:gate:fast" },
    { label: "browser tests", script: "e2e" },
    { label: "capability kit verification", script: "capabilities:verify" },
  ]);
  assert.equal(selectQualityGateSteps(["--deep"]), deepQualityGateSteps);
});

test("runs every quality-gate phase with visible transitions", async () => {
  const logs = [];
  const scripts = [];
  let timestamp = 0;

  const exitCode = await runQualityGate({
    heartbeatMs: 60_000,
    log: (message) => logs.push(message),
    now: () => {
      timestamp += 1_000;
      return timestamp;
    },
    run: async (script) => {
      scripts.push(script);
      return 0;
    },
  });

  assert.equal(exitCode, 0);
  assert.deepEqual(scripts, ["quality:gate:fast", "e2e", "capabilities:verify"]);
  assert.match(logs[0], /1\/3 Starting fast checks/);
  assert.match(logs.at(-1), /Completed all 3 phases/);
});

test("adds incremental mutation to the deep quality gate", async () => {
  const scripts = [];

  const exitCode = await runQualityGate({
    heartbeatMs: 60_000,
    log: () => {},
    run: async (script) => {
      scripts.push(script);
      return 0;
    },
    steps: deepQualityGateSteps,
  });

  assert.equal(exitCode, 0);
  assert.deepEqual(scripts, ["quality:gate:fast", "e2e", "capabilities:verify", "mutation:incremental"]);
});

test("stops after the first failing phase", async () => {
  const scripts = [];

  const exitCode = await runQualityGate({
    heartbeatMs: 60_000,
    log: () => {},
    run: async (script) => {
      scripts.push(script);
      return script === "e2e" ? 7 : 0;
    },
  });

  assert.equal(exitCode, 7);
  assert.deepEqual(scripts, ["quality:gate:fast", "e2e"]);
});

test("formats elapsed quality-gate time compactly", () => {
  assert.equal(formatDuration(29_999), "29s");
  assert.equal(formatDuration(90_000), "1m 30s");
});

test("reports elapsed time while a phase is still running", () => {
  const logs = [];
  const timer = { unrefCalled: false, unref: () => (timer.unrefCalled = true) };
  let heartbeat;
  let clearedTimer;

  const stopHeartbeat = startHeartbeat({
    clearIntervalFn: (value) => (clearedTimer = value),
    heartbeatMs: 30_000,
    label: "browser tests",
    log: (message) => logs.push(message),
    now: () => 91_000,
    position: "2/3",
    setIntervalFn: (callback, delay) => {
      assert.equal(delay, 30_000);
      heartbeat = callback;
      return timer;
    },
    stepStartedAt: 1_000,
  });

  heartbeat();
  stopHeartbeat();

  assert.equal(timer.unrefCalled, true);
  assert.equal(clearedTimer, timer);
  assert.deepEqual(logs, ["[quality:gate] 2/3 browser tests still running (1m 30s elapsed)."]);
});
