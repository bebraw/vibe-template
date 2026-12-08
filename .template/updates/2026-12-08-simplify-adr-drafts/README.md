# Simplify ADR drafts

The proposal template asks for the problem, the decision, and its rationale. Optional fields still work. The patch adds the Simplified Technical English style to the ADR spec. It applies to existing records and new drafts.

Apply the patch to the template and spec, or copy their prompts and style guidance by hand. Record the adoption under a local decision ID. Apply the style to your own log rather than copying the template's historical decisions. Compare each edit with the original. Check commands, measurements, conditions, and requirement strength as well as the YAML fields.

Run `node scripts/adr-rules.mjs --check` if your project uses the template's validator.
