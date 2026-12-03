import { basename, dirname } from "node:path";
import Ajv from "ajv";
import { parseDocument } from "yaml";
import conceptsSchema from "../specs/adr-rules/concepts.schema.json" with { type: "json" };
import projectSchema from "../specs/adr-rules/project-rules.schema.json" with { type: "json" };
import recordSchema from "../specs/adr-rules/record.schema.json" with { type: "json" };
import termsSchema from "../specs/adr-rules/gate-terms.schema.json" with { type: "json" };

const ajv = new Ajv({ strict: true, ownProperties: true });
function compile(name, schema) {
  return ajv.compile({ ...schema, $id: new URL(`../specs/adr-rules/${name}`, import.meta.url).href });
}
const checkConcepts = compile("concepts.schema.json", conceptsSchema);
const checkTerms = compile("gate-terms.schema.json", termsSchema);
const checkRecord = compile("record.schema.json", recordSchema);
const checkProjectRules = compile("project-rules.schema.json", projectSchema);

function yamlDocument(source) {
  return parseDocument(source, { stringKeys: true });
}

function readYaml(document, path, validate, decode = (options) => document.toJS(options)) {
  const issue = document.errors[0] ?? document.warnings[0];
  if (issue) throw new Error(`${path}: ${issue.message}`);
  let value;
  try {
    value = decode({ maxAliasCount: 0 });
  } catch (error) {
    throw new Error(`${path}: ${error.message}`);
  }
  if (!validate(value)) throw new Error(`${path}: ${ajv.errorsText(validate.errors)}`);
  return value;
}

function frontmatter(source) {
  const match = /^---[ \t]*\r?\n([\s\S]*?)^---[ \t]*\r?$/m.exec(source);
  return match?.index === 0 ? match[1] : undefined;
}

export function parseGlossary(source, path) {
  const yaml = frontmatter(source);
  if (yaml === undefined) throw new Error(`${path}: expected YAML glossary frontmatter`);
  return readYaml(yamlDocument(yaml), path, checkTerms);
}

export function parseOptionalPolicyTerms(source, path) {
  const yaml = frontmatter(source);
  if (yaml === undefined) return {};
  const document = yamlDocument(yaml);
  const fields = ["gateTerms", "localCi"].filter((field) => document.has(field));
  if (!fields.length) return {};
  return readYaml(document, path, checkTerms, (options) =>
    Object.fromEntries(fields.map((field) => [field, document.get(field, true).toJS(document, options)])),
  );
}

export function parseFeatureConcepts(source, path) {
  if (!/^---[ \t]*\r?\n/.test(source)) return {};
  const yaml = frontmatter(source);
  // Only an explicit top-level declaration opts a feature into glossary validation.
  if (!/^(?:concepts|"concepts"|'concepts')[ \t]*:(?=\s|$)/m.test(yaml ?? source)) return {};
  if (yaml === undefined) throw new Error(`${path}: unterminated concepts frontmatter`);
  const document = yamlDocument(yaml);
  return readYaml(document, `${path}: concepts`, checkConcepts, (options) => document.get("concepts", true)?.toJS(document, options));
}

export function parseProjectRules(source, path) {
  return readYaml(yamlDocument(source), path, checkProjectRules);
}

export function parseAdrRecord(source, path) {
  const record = readYaml(yamlDocument(source), path, checkRecord);
  const id = /^(ADR-\d{3,})-.+\.yaml$/.exec(basename(path))?.[1];
  if (record.id !== id) throw new Error(`${path}: record ID ${record.id} must match its filename`);
  const stage = record.status === "superseded" ? "implemented" : record.status;
  if (basename(dirname(path)) !== stage) throw new Error(`${path}: status ${record.status} belongs in ${stage}/`);
  if (record.date) {
    const date = new Date(record.date);
    if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== record.date)
      throw new Error(`${path}: invalid date ${record.date}`);
  }
  return record;
}

export function validateAdrRelations(record, ids, source) {
  for (const field of ["amends", "amendedBy", "supersedes", "supersededBy", "partiallySupersedes", "partiallySupersededBy"]) {
    for (const id of record[field] ?? []) {
      if (id === record.id || !ids.has(id)) throw new Error(`${source}: invalid related ADR ${id} in ${field}`);
    }
  }
}
