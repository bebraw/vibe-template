import { join } from "node:path";

function revisionRows(history, describeSelection) {
  const rows = [];
  for (const revision of history) {
    const selection = describeSelection(revision);
    if (selection) rows.push(`  ${revision.adr} · ${selection}${revision === history.at(-1) ? " (current revision)" : ""}`);
  }
  return ["Explicit rule revisions", ...(rows.length ? rows : ["  No published revision explicitly uses this term."])];
}

function explicitUsages(history, field, key, meanings, selected) {
  return revisionRows(history, (revision) => {
    const snapshot = revision[field];
    if (!Object.hasOwn(snapshot, key)) return;
    const choice = snapshot[key];
    if (selected === undefined || choice === selected) return `${choice} — ${meanings[choice]}`;
  });
}

function describeOutcome(qualifiedId, outcome, definition, history, source) {
  const condition = Object.hasOwn(definition.outcomes, "may-skip");
  const usages = revisionRows(history, (revision) =>
    Object.entries(revision.cases ?? revision.gates)
      .filter(([, choice]) => choice === outcome)
      .map(([key]) => (condition && key === "otherwise" ? "otherwise (fallback)" : key))
      .join(", "),
  );
  return [
    qualifiedId,
    condition ? "Local CI outcome" : "Mutation testing outcome",
    definition.outcomes[outcome],
    `${condition ? "Condition" : "Gate"} vocabulary: ${source}`,
    "",
    ...usages,
  ].join("\n");
}

function describeBuiltin(qualifiedId, key, term, definition, history, source) {
  const condition = Object.hasOwn(definition.outcomes, "may-skip");
  const kind = condition
    ? key === "otherwise"
      ? "Local CI fallback when no named condition matches"
      : "Local CI condition"
    : `Mutation gate (${term.retired ? "retired" : "active"})`;
  const script = term.script ?? definition.script;
  const rows = [qualifiedId, kind, term.definition];
  if (script) rows.push(`Command: npm run ${script}`);
  rows.push(`Source: ${source}`);
  if (condition && key !== "otherwise" && history.length) {
    const current = history.at(-1);
    const fallback = current.cases.otherwise;
    rows.push(`Current fallback when no named condition matches (${current.adr}): ${fallback} — ${definition.outcomes[fallback]}`);
  }
  return [...rows, "", ...explicitUsages(history, condition ? "cases" : "gates", key, definition.outcomes)].join("\n");
}

function describeProject(qualifiedId, key, option, term, history, source) {
  const rows = [qualifiedId];
  if (option === undefined) {
    rows.push(term.question, "Allowed answers");
    for (const [id, meaning] of Object.entries(term.options)) rows.push(`  ${id} — ${meaning}`);
  } else {
    rows.push(`Answer to “${term.question}”`, term.options[option]);
  }
  rows.push(`Source: ${source}`, "", ...explicitUsages(history, "answers", key, term.options, option));
  return rows.join("\n");
}

export function findPolicyTerms(query, definitions, rules, recordsDir, glossaryPath) {
  const name = query.trim().toLowerCase();
  const matches = [];
  for (const [ruleId, definition] of Object.entries(definitions)) {
    const history = rules.find(({ id }) => id === ruleId)?.history ?? [];
    for (const [key, term] of Object.entries(definition.questions ?? definition.cases)) {
      for (const option of [undefined, ...Object.keys(term.options ?? {})]) {
        const qualifiedId = `rule:${ruleId}/${key}` + (option === undefined ? "" : "/" + option);
        if (name !== (option ?? key) && name !== qualifiedId) continue;
        const description = definition.questions
          ? describeProject(qualifiedId, key, option, term, history, join(recordsDir, "project-rules.yaml"))
          : describeBuiltin(qualifiedId, key, term, definition, history, glossaryPath);
        matches.push({ qualifiedId, description });
      }
    }
    if (definition.outcomes && (Object.keys(definition.cases).length || history.length)) {
      for (const outcome of Object.keys(definition.outcomes)) {
        const qualifiedId = `rule:${ruleId}/outcomes/${outcome}`;
        if (name === outcome || name === qualifiedId) {
          matches.push({ qualifiedId, description: describeOutcome(qualifiedId, outcome, definition, history, glossaryPath) });
        }
      }
    }
  }
  return matches;
}
