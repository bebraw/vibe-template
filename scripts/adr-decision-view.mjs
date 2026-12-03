const relationKinds = [
  ["amends", "amendedBy", "Amends", "Amended by"],
  ["supersedes", "supersededBy", "Supersedes", "Superseded by"],
  ["partiallySupersedes", "partiallySupersededBy", "Partially supersedes", "Partially superseded by"],
];
const idOrder = new Intl.Collator("en", { numeric: true });

function label(record) {
  return `${record.id} · ${record.title} [${record.status}]`;
}

export function describeRelatedDecision(records, id) {
  const selected = records.find((record) => record.id === id);
  if (!selected) throw new Error(`Unknown ADR: ${id}`);
  const rows = [label(selected)];
  for (const peer of records.toSorted((a, b) => idOrder.compare(a.id, b.id))) {
    for (const [direct, inverse, directLabel, inverseLabel] of relationKinds) {
      if (selected[direct]?.includes(peer.id) || peer[inverse]?.includes(id)) rows.push(`  ${directLabel} ${label(peer)}`);
      if (selected[inverse]?.includes(peer.id) || peer[direct]?.includes(id)) rows.push(`  ${inverseLabel} ${label(peer)}`);
    }
  }
  if (rows.length === 1) rows.push("  No declared relationships.");
  return rows.join("\n");
}
