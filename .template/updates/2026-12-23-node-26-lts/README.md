# Upgrade to Node 26 LTS

[Node 26.15.1](https://nodejs.org/en/blog/release/v26.15.1) includes npm 11.21.3. CI that reads `package.json` picks up the new runtime automatically.

Try `patch.diff` first. For a manual migration, set `engines.node` to `26.15.1` and `.nvmrc` to `v26.15.1`. Pin `@types/node` to `26.6.12` in the root and any retained TypeScript kit manifest and npm recipe. Run `nvm install`, then `npm install --package-lock-only` to refresh a customized lockfile.

Select the pinned runtime with `nvm use` after installation. Run `npm ci` to reinstall native modules and `npm run quality:gate` to check compatibility.
