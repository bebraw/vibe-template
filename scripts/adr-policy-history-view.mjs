import { posix } from "node:path";
import { evidenceReferences } from "./adr-rule-history.mjs";

const outcomeLabels = { none: "Skip", full: "Full", incremental: "Incremental", required: "Required", "may-skip": "Optional" };

function tableRow(cells) {
  return "| " + cells.join(" | ") + " |";
}

export function markdownText(value) {
  return value
    .trim()
    .replace(/\s*[\r\n]+\s*/g, " ")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("|", "&#124;")
    .replace(/[\\`*_[\]~]/g, "\\$&");
}

function encodeLinkPart(text) {
  return encodeURIComponent(text).replaceAll("(", "%28").replaceAll(")", "%29");
}

export function markdownLink(fromDir, label, path, fragment) {
  const target = posix.relative(fromDir, path).split("/").map(encodeLinkPart).join("/");
  return `[${markdownText(label)}](${target}${fragment ? "#" + encodeLinkPart(fragment) : ""})`;
}

export function renderHistoryTable(history, definition, fromDir) {
  const current = history.at(-1);
  const [field, heading] = current.answers ? ["answers", "Question"] : current.gates ? ["gates", "Gate and scope"] : ["cases", "Condition"];
  const columns = history.map(({ adr, source }) => markdownLink(fromDir, adr, source) + (adr === current.adr ? " (current)" : ""));
  const rows = [tableRow([heading, ...columns]), tableRow(["---", ...columns.map(() => "---")])];
  const snapshots = history.map((revision) => revision[field]);
  const keys = new Set(snapshots.flatMap(Object.keys));
  if (current.cases) {
    keys.delete("otherwise");
    keys.add("otherwise");
  }
  for (const key of keys) {
    const term = (definition.questions ?? definition.cases)[key];
    const prefix = term.script ? `\`npm run ${term.script}\` · ` : current.cases && key === "otherwise" ? "Fallback · " : "";
    const outcomes = term.options ?? outcomeLabels;
    const settings = snapshots.map((snapshot) => {
      if (Object.hasOwn(snapshot, key)) return markdownText(outcomes[snapshot[key]]);
      return current.answers ? "*No answer recorded*" : "—";
    });
    rows.push(tableRow([prefix + markdownText(term.question ?? term.definition), ...settings]));
  }
  if (current.cases)
    rows.push("", "A dash marks a condition without an explicit setting. The fallback applies when no named condition matches.");
  if (current.gates && snapshots.some((snapshot) => Object.keys(snapshot).length < keys.size))
    rows.push("", "A dash marks a gate scope with no declaration in that revision.");
  return rows.join("\n");
}

export function renderPolicyHistory({ id, history }, definition) {
  const current = history.at(-1);
  const evidence = evidenceReferences(current).map((reference) => {
    const [path, fragment] = reference.split("#");
    return markdownLink(".", reference, path, fragment);
  });
  const sections = [`## ${id}`];
  if (current.cases && definition.script) sections.push(`\`npm run ${definition.script}\``);
  sections.push(renderHistoryTable(history, definition, "."), "Current evidence · " + evidence.join(" · "));
  return sections.join("\n\n");
}
