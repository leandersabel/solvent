# Tasks

## 1. Undo archive

- [ ] 1.1 Add the scenario tests for the new requirement to `tests/scenarios/holdings.spec.ts` (test subagent, from the spec) and verify they fail before the code exists
- [ ] 1.2 Add `unarchiveHolding` in `web/src/lib/vault.ts` with a unit test in `vault.test.ts` that the archive date is gone and the values are unchanged
- [ ] 1.3 Show "Undo archive" instead of "Archive" on an archived holding in `web/src/App.svelte` and verify the scenario tests pass
