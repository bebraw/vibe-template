# npm recipe

1. Inspect the project's Playwright configuration, test directories, scripts, lockfile and TypeScript test settings. Reuse its test runner and browser installation. If it has no browser tests, ask whether to add Playwright and a browser test command before changing dependencies. A separate CI workflow is optional.
2. With approval, install only missing prerequisites. The template uses the following Playwright pin.

   ```bash
   npm install --save-dev --save-exact @playwright/test@1.66.1
   npx playwright install chromium
   ```

   Use an existing compatible pin where available. Type-check tests with the project's strict TypeScript configuration and DOM types. Keep browser types out of a production server configuration.

3. Merge `files/tests/layout-stability.ts` into `tests/layout-stability.ts`. Copy `files/src/layout-stability.e2e.ts` into the test directory and adjust its relative import. The template discovers `src/**/*.e2e.ts`. For Playwright's default discovery use `tests/layout-stability.spec.ts`, import from `./layout-stability` and update the filter below. Keep the helper and tests out of application bundles.
4. Merge the focused command from the manifest where useful. Preserve any existing `test:layout` command and add the cases to the normal browser suite. The example uses `page.setContent` and needs no server.

   ```json
   {
     "scripts": {
       "test:layout": "playwright test layout-stability.e2e.ts"
     }
   }
   ```

5. Run the example before adapting it. Add a flow from the application with a short and a long state. Verify the state actually changed, then compare the same controls. Use the existing locale switch and viewport fixtures. If changing a viewport or scroll position moves the whole page intentionally, establish the baseline afterwards.
6. Run the [checks](../checks.md) and document the expected stable controls and permitted scroll regions alongside the test.

For an existing Playwright library harness, keep its launcher and assertions. The helper uses only a type import from Playwright Test. Point that type at the project's Playwright package if needed. A Node runner that supports TypeScript directly can import the helper with its `.ts` extension.
