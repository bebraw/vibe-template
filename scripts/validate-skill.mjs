import { existsSync, globSync, readFileSync, realpathSync } from "node:fs";
import { join, sep } from "node:path";
import { isMap, parseDocument } from "yaml";

function validate(content) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(content);
  if (!match) throw new Error("Invalid or missing YAML frontmatter");
  const document = parseDocument(match[1], { version: "1.1" });
  const issue = document.errors[0] ?? document.warnings[0];
  if (issue) throw new Error(`Invalid YAML: ${issue.message}`);
  if (!isMap(document.contents)) throw new Error("Frontmatter must be a YAML dictionary");
  const header = document.toJS({ mapAsMap: true });
  const allowed = new Set(["name", "description", "license", "allowed-tools", "metadata"]);
  for (const key of header.keys()) {
    if (!allowed.has(key)) throw new Error(`Unexpected frontmatter key: ${String(key)}`);
  }
  for (const key of ["name", "description"]) {
    if (!header.has(key)) throw new Error(`Missing ${key}`);
    if (typeof header.get(key) !== "string") throw new Error(`${key} must be a string`);
  }
  const name = header.get("name").trim();
  if (name && (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) || name.length > 64)) {
    throw new Error("Name must be hyphen-case and at most 64 characters");
  }
  const description = header.get("description").trim();
  if (description.length > 1024 || /[<>]/.test(description)) {
    throw new Error("Description must be at most 1024 characters without angle brackets");
  }
  if (description.startsWith("[TODO:")) throw new Error("Description contains an unfinished TODO placeholder");
  validateBody(content.slice(match[0].length));
}

function validateBody(body) {
  let fenceMarker;
  let fenceLength = 0;
  for (const line of body.split(/\r?\n/)) {
    const fence = /^[ \t]*(?:(?:[-+*]|\d+[.)])[ \t]+)?(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      const marker = fence[1][0];
      if (!fenceMarker) {
        fenceMarker = marker;
        fenceLength = fence[1].length;
      } else if (marker === fenceMarker && fence[1].length >= fenceLength && !fence[2].trim()) {
        fenceMarker = undefined;
      }
      continue;
    }
    if (!fenceMarker && /^ {0,3}\[TODO:[^\n]*\][ \t]*$/.test(line)) {
      throw new Error("Skill instructions contain an unfinished TODO placeholder");
    }
  }
}

async function validateCatalog(skills) {
  const { parsers } = await import("prettier/plugins/markdown");
  const { children } = parsers.markdown.parse(readFileSync("README.md", "utf8"), {});
  const definitions = new Map(children.filter((node) => node.type === "definition").map((node) => [node.identifier, node.url]));
  const linked = new Set();
  let inCatalog = false;

  function visit(node) {
    if (node.type === "link" || node.type === "linkReference") {
      const url = node.url ?? definitions.get(node.identifier);
      const path = url?.split("#")[0].replace(/^\.\//, "");
      const label = node.children.length === 1 ? node.children[0].value : "";
      if (/^\$[a-z0-9-]+$/.test(label) && path !== `.codex/skills/${label.slice(1)}/SKILL.md`) {
        throw new Error(`README.md skill catalog entry ${label} links to ${url}`);
      }
      if (path?.startsWith(".codex/skills/")) {
        if (!skills.has(path)) throw new Error(`README.md skill catalog has an invalid destination: ${url}`);
        linked.add(path);
      }
    }
    node.children?.forEach(visit);
  }

  for (const node of children) {
    if (node.type === "heading" && node.depth <= 2) {
      inCatalog = node.depth === 2 && node.children[0]?.value === "Agent Skills";
    } else if (inCatalog) {
      visit(node);
    }
  }
  for (const path of skills) {
    if (!linked.has(path)) throw new Error(`README.md skill catalog must link to ${path}`);
  }
}

async function validateRepository() {
  const skills = new Set(globSync(".codex/skills/*/SKILL.md"));
  for (const file of skills) {
    try {
      validate(readWithin(".codex/skills", file).toString("utf8"));
    } catch (error) {
      throw new Error(`${file}: ${error.message}`);
    }
  }
  await validateCatalog(skills);
  for (const name of ["web-perf", "workers-best-practices", "wrangler"]) {
    const canonical = `.codex/skills/${name}/SKILL.md`;
    const mirror = `.github/skills/${name}/SKILL.md`;
    if (skills.has(canonical) || existsSync(mirror)) compareCopy(canonical, mirror, ".github/skills");
  }

  for (const kit of [".capabilities/engineering-quality-skills", ".capabilities/local-ci"]) {
    if (!existsSync(kit)) continue;
    const manifest = JSON.parse(readWithin(".capabilities", join(kit, "manifest.json")).toString("utf8"));
    for (const { source, target } of manifest.files) {
      if (!target.startsWith(".codex/skills/")) continue;
      if (kit === ".capabilities/local-ci" && !skills.has(target)) {
        validate(readWithin(kit, join(kit, source)).toString("utf8"));
      } else {
        compareCopy(target, join(kit, source), kit);
      }
    }
  }
}

function compareCopy(canonical, mirror, mirrorRoot) {
  if (!readWithin(".codex/skills", canonical).equals(readWithin(mirrorRoot, mirror))) {
    throw new Error(`${mirror} differs from ${canonical}`);
  }
}

function readWithin(root, file) {
  const path = realpathSync.native(file);
  if (!path.startsWith(realpathSync.native(root) + sep)) throw new Error(`${file} resolves outside ${root}`);
  return readFileSync(path);
}

if (process.argv.length !== 3) {
  console.error("Usage: node scripts/validate-skill.mjs <skill_directory> | --repo");
  process.exitCode = 1;
} else {
  try {
    if (process.argv[2] === "--repo") {
      await validateRepository();
      console.log("Repository skills are valid!");
    } else {
      validate(readFileSync(join(process.argv[2], "SKILL.md"), "utf8"));
      console.log("Skill is valid!");
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
