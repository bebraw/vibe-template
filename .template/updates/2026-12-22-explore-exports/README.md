# Explore symbols with TypeScript and Fallow

Use `git apply --check` on `patch.diff` before applying it. The command uses the existing Node 24 and Fallow 3.58.0 installation. It adds no dependencies. Verify `.fallow/` is ignored before enabling the optional index.

For manual adoption, copy the four `scripts/explore-*.mjs` files listed in `update.json` and the `diagnostics:explore` and `diagnostics:index` npm scripts. Adapt the navigation examples and agent instructions to symbols in the project. Merge the architecture and quality guidance. Renumber ADR-088 and adapt its links if necessary.

Queries use the TypeScript 6 compiler API available as `typescript` in the template. Run the checks in `update.json`. Try a fragment, a local helper and an exported symbol with `npm run diagnostics:explore -- symbol`. Compare the reported lines with the source. Check the list and trace JSON fields before adopting with a different Fallow version.

Leave indexing disabled unless requested. `npm run diagnostics:index` creates a disposable SQLite database in `.fallow/` and enables automatic refresh. `npm run diagnostics:index -- --clear` returns to live lookup.
