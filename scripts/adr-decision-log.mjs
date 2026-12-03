import { lstatSync, readFileSync, readdirSync, realpathSync, statSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { parseAdrRecord, validateAdrRelations } from "./adr-record.mjs";

const stages = ["implemented", "accepted", "proposed"];

function readDecision(source, ids) {
  const record = parseAdrRecord(readFileSync(source, "utf8"), source);
  validateAdrRelations(record, ids, source);
  const adr = record.id;
  const rationale = record.context.trim().split(/\r?\n[ \t]*\r?\n/, 1)[0];
  const { partiallySupersedes, partiallySupersededBy } = record;
  const revisions = (record.rules ?? []).map((rule) => ({ ...rule, adr, source, rationale, partiallySupersedes, partiallySupersededBy }));
  return { ...record, revisions, source };
}

function decisionFiles(recordsDir, stage, { draftFile, sourceId } = {}) {
  const dir = join(recordsDir, stage);
  const entry = lstatSync(dir, { throwIfNoEntry: false });
  if (!entry) return [];
  if (!entry.isDirectory()) throw new Error(`${dir}: expected a lifecycle directory`);
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (sourceId && !entry.name.startsWith(sourceId + "-")) return [];
    if (!/\.(md|ya?ml)$/i.test(entry.name)) return [];
    const source = join(dir, entry.name);
    // A focused review only needs the IDs of other unimplemented records.
    if (draftFile && stage !== "implemented" && source !== draftFile) {
      return entry.isFile() && /^ADR-\d{3,}-.+\.yaml$/.test(entry.name) ? [source] : [];
    }
    if (/\.md$/i.test(entry.name)) throw new Error(`${source}: migrate Markdown ADRs with node scripts/migrate-adrs.mjs`);
    if (!entry.isFile() || !entry.name.endsWith(".yaml")) throw new Error(`${source}: expected a standalone .yaml decision file`);
    return [source];
  });
}

export function readRecords(recordsDir, draftFile) {
  const files = stages.flatMap((stage) => decisionFiles(recordsDir, stage, { draftFile }));
  const inScope = (path) => !draftFile || dirname(path) === join(recordsDir, "implemented") || path === draftFile;
  const ids = new Map();
  for (const source of files) {
    const id = /^(ADR-\d{3,})-/.exec(basename(source))?.[1];
    if (!id) throw new Error(`${source}: expected ADR-<number>-<name>.yaml`);
    if (ids.has(id) && (inScope(source) || inScope(ids.get(id))))
      throw new Error(`${source}: duplicate ${id}, already present in ${ids.get(id)}`);
    ids.set(id, source);
  }
  return files.filter(inScope).map((source) => readDecision(source, ids));
}

export function findPrimaryDecision(sourceId) {
  // A pilot can cite a rename in the primary log before migrating its other decisions.
  const files = stages.flatMap((stage) => decisionFiles("docs/adrs", stage, { sourceId }));
  if (files.length > 1) throw new Error(`Duplicate ${sourceId} in ${files.join(", ")}`);
  const [file] = files;
  return file && parseAdrRecord(readFileSync(file, "utf8"), file);
}

export function selectRecordsDir(args) {
  if (args[0] !== "--records") return "docs/adrs";
  const [, path] = args.splice(0, 2);
  if (!path || !statSync(path, { throwIfNoEntry: false })?.isDirectory())
    throw new Error("--records requires an existing decision directory");
  const directory = relative(realpathSync("."), realpathSync(path));
  if (!directory || directory.split("/")[0] === "..") throw new Error("--records must select a directory inside the repository");
  if (!stages.some((stage) => lstatSync(join(directory, stage), { throwIfNoEntry: false })?.isDirectory()))
    throw new Error(`${directory}: --records must contain a proposed, accepted, or implemented directory`);
  return directory;
}
