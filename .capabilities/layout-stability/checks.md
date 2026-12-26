# Layout stability checks

Use the project's equivalent commands if the names differ.

```bash
npm run typecheck
npm run test:layout
npm run e2e
npm run quality:gate
```

- Confirm that the runner discovers the tests. The supplied examples exercise two viewport sizes and include a deliberate 19 px jump. The test passes only when the comparison detects the jump.
- Verify that a missing, duplicated or hidden control fails. Inspect the error for a named control, axis and pixel delta on unexpected movement.
- Test the shortest and longest supported translations at phone and tablet widths. Repeat with larger text. Wait for the new content and check that submission, dismissal and focus still work.
- Check empty, pending, successful and failed results where applicable. Hold asynchronous responses until the pending state has been measured. Avoid sleeps.
- Scroll an allowed pane, assert that its scroll offset changed and compare the surrounding controls again. Verify separately that horizontal overflow and intrusion into reserved screen edges fail.
- Include WebKit for projects targeting Safari when available. Run device checks for the software keyboard and safe areas.

In vibe-template, `npm run capabilities:verify` type-checks the combined fixture. `npm run capabilities:verify:browser` runs the copied examples and checks the navigation link across a real form submission in that disposable app.
