# Check guarantees across state transitions

Run `git apply --check` on `patch.diff` before applying. For manual adoption, merge the scenario guidance into `to-spec`, the sequence guidance into `tdd` and the read-only review questions into `test-review`. Sync any distributed review copies and update the skill spec. Include the optional failure experiment if you maintain the mutation testing kit.

Run the applicable checks in `update.json`. Walk through a retry that returns success twice but incorrectly writes twice: the review should identify the missing effect check. A simple formatting function should need no extra workflow. No additional tools or gates are required.
