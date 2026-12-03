import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parseFeatureConcepts } from "./adr-record.mjs";

function normalize(name) {
  return name.trim().replace(/\s+/gu, " ").toLowerCase();
}

export function readFeatureConcepts(resolveSource) {
  const concepts = new Map();
  const sourceDecisions = new Map();
  if (!lstatSync("specs", { throwIfNoEntry: false })?.isDirectory()) return concepts;
  for (const domain of readdirSync("specs", { withFileTypes: true })) {
    if (!domain.isDirectory()) continue;
    const source = join("specs", domain.name, "spec.md");
    if (!lstatSync(source, { throwIfNoEntry: false })?.isFile()) continue;
    for (const [id, fields] of Object.entries(parseFeatureConcepts(readFileSync(source, "utf8"), source))) {
      const aliases = (fields.aliases ?? []).map((alias) => {
        if (typeof alias === "string") return { name: alias };
        const decision = sourceDecisions.get(alias.source) ?? resolveSource(alias.source);
        if (!decision) throw new Error(`${source}: alias ${alias.name} cites unknown ${alias.source} in docs/adrs`);
        sourceDecisions.set(alias.source, decision);
        return { name: alias.name, decision };
      });
      const concept = { id, ...fields, source, aliases };
      const names = [concept.label, ...aliases.map(({ name }) => name)];
      if (new Set(names.map(normalize)).size !== names.length) throw new Error(`${source}: duplicate label or alias for ${id}`);
      for (const name of [id, ...names]) {
        const key = normalize(name);
        const previous = concepts.get(key);
        if (previous && previous !== concept)
          throw new Error(`${source}: term "${name}" also identifies ${previous.id} in ${previous.source}`);
        concepts.set(key, concept);
      }
    }
  }
  return concepts;
}

function mentionedNames(record, patterns) {
  const prose = [
    record.title,
    record.preamble,
    record.context,
    record.trigger,
    record.decision,
    record.consequences,
    record.alternatives,
    ...(record.extraSections ?? []).flatMap(({ heading, body }) => [heading, body]),
  ];
  return patterns.filter(({ regex }) => prose.some((field) => field && regex.test(field))).map(({ name }) => name);
}

function findFeatureConcept(query, concepts) {
  const key = normalize(query);
  if (key.startsWith("rule:")) return undefined;
  if (!key.startsWith("concept:")) return concepts.get(key);
  const id = key.slice("concept:".length);
  const concept = concepts.get(id);
  return concept?.id === id ? concept : undefined;
}

function describeFeatureConcept(concept, records) {
  const names = [concept.label, ...concept.aliases.map(({ name }) => name)];
  const patterns = names.map((name) => {
    const phrase = name.trim().split(/\s+/u).map(RegExp.escape).join("\\s+");
    return { name, regex: new RegExp(`(?<![\\p{L}\\p{M}\\p{N}\\p{Pc}])${phrase}(?![\\p{L}\\p{M}\\p{N}\\p{Pc}])`, "iu") };
  });
  const mentions = [];
  for (const record of records.toSorted((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }))) {
    const matched = mentionedNames(record, patterns);
    if (matched.length) mentions.push(`  ${record.id} — ${record.title} [${record.status}] (${matched.join(", ")})`);
  }
  return [
    `${concept.label} (${concept.id})`,
    concept.definition,
    ...(concept.aliases.length ? [`Aliases: ${names.slice(1).join(", ")}`] : []),
    ...concept.aliases.flatMap(({ name, decision }) =>
      decision ? [`Alias source for ${name}: ${decision.id} — ${decision.title} (${decision.date ?? "undated"}, ${decision.status})`] : [],
    ),
    `Source: ${concept.source}`,
    "",
    "Name mentions in ADR titles and prose",
    ...(mentions.length ? mentions : ["  No matching ADRs."]),
  ].join("\n");
}

export function describeTerm(query, concepts, records, policyTerms) {
  const concept = findFeatureConcept(query, concepts);
  const matches = policyTerms.map(({ qualifiedId }) => qualifiedId);
  if (concept) matches.unshift(`concept:${concept.id}`);
  if (!matches.length) throw new Error(`Unknown term: ${query}`);
  if (matches.length > 1) throw new Error(`Ambiguous term: ${query}. Choose one of ${matches.join(", ")}`);
  return concept ? describeFeatureConcept(concept, records) : policyTerms[0].description;
}
