import { posix } from "node:path";
import { evidenceReferences } from "./adr-rule-history.mjs";
import { decisionRows } from "./adr-rule-output.mjs";

function repositoryFile(path) {
  const segments = path.split("/");
  if (posix.isAbsolute(path) || path.includes("\0") || segments.includes("..") || ["", "."].includes(segments.at(-1)))
    throw new Error(`Expected a repository-relative file path, got ${JSON.stringify(path)}.`);
  return posix.normalize(path);
}

export function describeEvidenceImpact(paths, histories, definitions) {
  if (!paths.length) throw new Error("--evidence requires at least one repository-relative file path.");
  const files = new Set(paths.map(repositoryFile));
  const unmatched = new Set(files);
  const sections = [];
  for (const { id, history } of histories) {
    const current = history.at(-1);
    const matches = [];
    for (const reference of evidenceReferences(current)) {
      const [file] = reference.split("#", 1);
      if (files.has(file)) {
        matches.push(reference);
        unmatched.delete(file);
      }
    }
    if (!matches.length) continue;
    const lines = [`${current.adr} · ${id}`, ...matches.map((ref) => `  Matching evidence  ${ref}`)];
    for (const expectation of decisionRows(current, definitions[id], false)) lines.push(`  ${expectation}`);
    sections.push(lines.join("\n"));
  }
  if (unmatched.size) sections.push(["Files without current rule evidence", ...Array.from(unmatched, (file) => `  ${file}`)].join("\n"));
  return sections.join("\n\n");
}
