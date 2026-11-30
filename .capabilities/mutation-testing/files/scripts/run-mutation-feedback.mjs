import { execFileSync, spawnSync } from "node:child_process";
import { constants, copyFileSync, lstatSync, mkdirSync, mkdtempSync, readlinkSync, realpathSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";

const root = process.cwd();
const files = execFileSync(
  "git",
  ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--deduplicate", "--", ".", ":(exclude)node_modules"],
  {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  },
)
  .split("\0")
  .filter(Boolean);

function projectPath(absolute) {
  const file = relative(root, absolute);
  if (file === ".." || file.startsWith(`..${sep}`) || isAbsolute(file)) {
    throw new Error(`Cannot include a path outside the project: ${absolute}`);
  }
  return file;
}

// oxmutate's disk guard can restore files edited concurrently in a Git checkout.
const snapshot = mkdtempSync(join(tmpdir(), "mutation-feedback-"));
try {
  for (const input of files) {
    const source = join(root, input);
    const target = join(snapshot, input);
    const stat = lstatSync(source, { throwIfNoEntry: false });
    if (!stat) continue; // A tracked file can have a working-tree deletion.
    mkdirSync(dirname(target), { recursive: true });
    if (stat.isSymbolicLink()) {
      const link = readlinkSync(source);
      const linked = join(snapshot, projectPath(isAbsolute(link) ? realpathSync(link) : resolve(dirname(source), link)));
      symlinkSync(relative(dirname(target), linked) || ".", target);
    } else if (stat.isFile()) {
      copyFileSync(source, target, constants.COPYFILE_FICLONE);
    } else {
      throw new Error(`Expected a project file at ${input}`);
    }
  }

  symlinkSync(join(root, "node_modules"), join(snapshot, "node_modules"), "dir");
  const command = join(snapshot, "node_modules/.bin/oxmutate");
  const result = spawnSync(command, ["run", "--stryker-compat", "--concurrency", "2", "--reporter", "clear-text"], {
    cwd: snapshot,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  rmSync(snapshot, { recursive: true, force: true });
}
