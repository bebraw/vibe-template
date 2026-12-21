import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const kit = ".capabilities/mutation-testing";
test("optional mutation feedback isolates runner writes even on failure", { skip: !existsSync(kit) }, (t) => {
  const repo = mkdtempSync(join(tmpdir(), "mutation-project-"));
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", args, { cwd: repo });
  git("init", "--quiet");
  writeFileSync(join(repo, ".gitignore"), "node_modules/\n.dev.vars\n");
  writeFileSync(join(repo, "source.js"), "staged content");
  writeFileSync(join(repo, "deleted.js"), "");
  git("add", ".");
  writeFileSync(join(repo, "source.js"), "working content");
  rmSync(join(repo, "deleted.js"));
  writeFileSync(join(repo, "new test.js"), "new test");
  symlinkSync(join(repo, "source.js"), join(repo, "source-link.js"));
  writeFileSync(join(repo, ".dev.vars"), "ignored");

  const bin = join(repo, "node_modules/.bin");
  mkdirSync(bin, { recursive: true });
  writeFileSync(
    join(bin, "oxmutate"),
    `#!/usr/bin/env node
const { existsSync, readFileSync, writeFileSync } = require("node:fs");
console.log(JSON.stringify({
  directory: process.cwd(),
  tracked: readFileSync("source.js", "utf8"),
  untracked: readFileSync("new test.js", "utf8"),
  deleted: existsSync("deleted.js"),
  ignored: existsSync(".dev.vars"),
  args: process.argv.slice(2),
}));
writeFileSync("source-link.js", "runner edit");
writeFileSync("new test.js", "runner edit");
process.exitCode = 7;
`,
    { mode: 0o755 },
  );
  const helper = "scripts/run-mutation-feedback.mjs";
  mkdirSync(join(repo, "scripts"));
  copyFileSync(join(kit, "files", helper), join(repo, helper));
  const { optionalScripts } = JSON.parse(readFileSync(join(kit, "manifest.json"), "utf8"));
  const result = spawnSync("sh", ["-c", optionalScripts["mutation:feedback"]], {
    cwd: repo,
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}` },
    encoding: "utf8",
  });

  assert.equal(result.status, 7, result.stderr);
  assert.equal(readFileSync(join(repo, "source.js"), "utf8"), "working content");
  assert.equal(readFileSync(join(repo, "new test.js"), "utf8"), "new test");
  const { directory, ...inputs } = JSON.parse(result.stdout);
  assert.equal(existsSync(directory), false, "removed the disposable project");
  assert.deepEqual(inputs, {
    tracked: "working content",
    untracked: "new test",
    deleted: false,
    ignored: false,
    args: ["run", "--stryker-compat", "--concurrency", "2", "--reporter", "clear-text"],
  });
});
