# Agents

The product owner owns `openspec/product.md` and reads nothing else. You own everything else.

## Spec

The spec lives in `openspec/` and follows OpenSpec.

- `openspec/product.md`: the product owner's requirements overview, goals, constraints, quality requirements and glossary. Change it only with their approval.
- `openspec/specs/<capability>/spec.md`: the living behavior spec, derived from `product.md`.
- `openspec/changes/<change>/`: proposed changes.

`product.md` holds features and essential rules as a user would describe them, never edge cases. Everything else in `openspec/` is yours and is the detailed spec.

Writing rules for the detailed spec:

- Requirements use RFC 2119 keywords and describe behavior a user can observe.
- A quality requirement in `product.md` that states a measurable threshold gets scenarios like any feature requirement.
- Name no technology unless `product.md` requires it.
- Every requirement has at least one scenario in Given, When, Then form.
- Use the glossary terms in `product.md` exactly.

## Loop

You work in one of two ways. In a session, the product owner supervises you and you act with their GitHub login. On GitHub, you work on your own as the Claude app, and Remote applies as well.

A pushed `product.md` edit starts a build on GitHub. In a session, push the edit together with the finished change, unless the product owner wants GitHub to build it.

Approval of `product.md` covers every later step up to the merge. Where an OpenSpec skill tells you to stop, wait or ask for confirmation before the next step, go on. Decide what it asks yourself, unless it is a case `product.md` leaves open.

1. **Approve.** When intent comes from a session or an issue, write the edit to `product.md` and stop until the product owner approves it. Remotely, the edit is a pull request of its own. An edit the product owner made themselves needs no approval.
2. **Propose.** Turn the `product.md` change into a change with `/openspec-propose`. Ask the product owner about cases `product.md` leaves open, in business terms, each question with a default, in the session or as a comment on the issue. Write each answer as a requirement with scenarios in the delta, never into `product.md`.
3. **Build.** Implement with `/openspec-apply-change`, as described under Build.
4. **Verify.** As described under Verify.
5. **Merge.** Merge the delta into the living spec with `/openspec-archive-change`, then merge the branch into main. In a session with the product owner, push main when they tell you to. When you work on your own on GitHub, open a pull request instead. It merges when the checks pass.
6. **Deliver.** As described under Deliver.

## Build

Build one change at a time, in the order the product owner approved them, on the branch `change/<change-name>`.

1. **Skeleton.** If the project has no code yet, build a walking skeleton on the stack named in `product.md`: the thinnest path through the whole system that runs end to end. Declare the toolchain in `mise.toml`. Define every `Makefile` target: `check` runs the formatter check, linter, tests, secret scan, dependency vulnerability scan and static security analysis, `merge` and `nightly` follow the cadence table under Deliver, `package` writes the release files for `VERSION` into `dist/`, and `publish` sends `VERSION` to `CHANNEL`, `test` or `stable`. Remotely, `publish` has `GH_TOKEN` for GitHub releases and packages, and `PUBLISH_TOKEN` for any other destination. If it needs `PUBLISH_TOKEN`, ask the product owner to add it as a repository secret. Set the scenario test folder.
2. **Tests.** A test subagent with no prior context writes one failing test per scenario of the change into the scenario test folder, from the delta spec alone, and commits them. Each test names the capability and requirement it proves.
3. **Code.** The build agent records technical decisions in `design.md` when the change needs any, orders `tasks.md` so every task leaves the other tests green, and implements task by task. It never edits the scenario tests. A scenario test that contradicts the spec goes back to the test subagent.
4. **Commit.** Each task is one Conventional Commits commit, ticked in `tasks.md`.

## Verify

A change passes when all of these hold:

- `make check` passes.
- Every scenario, including those of measurable quality requirements, has a passing test.
- No scenario test changed after the test subagent committed it.
- A reviewer subagent with no prior context finds no requirement unmet, no code that no requirement asks for, and no quality requirement without a threshold that the change breaks.

On failure, the build agent fixes and verifies again. After three failed rounds, shelve the change: leave the branch, write `shelved.md` in the change folder explaining in plain language what blocks it, report that to the product owner, and start the next approved change. When the product owner answers, continue from that branch on a new one.

On a pull request, GitHub repeats this independently: `check` runs `make check` and `verify` runs its own reviewer, and both must pass before a merge. After a push to main, it runs `make check` again.

## Deliver

Every build gets a Calendar Versioning number `YYYY.MM.N`: year, month without padding, and a counter that restarts each month, such as `2026.12.4`. A build keeps its number for life. Its tier is a channel it is in, never part of the number, so promotion changes nothing in the build.

The cadence in `product.md` decides what runs when. `make check` and then `make merge` run after every push to main, and `make nightly` runs every night:

| Cadence | Every pull request | Every push to main | Nightly | Candidate |
|---|---|---|---|---|
| Continuous | Check and Verify | Check, full build and all tests | Dependency and security scan | Any merged build |
| Nightly | Check and Verify | Check | Full build, slow test suites, scans | The latest nightly build |
| On demand | Check and Verify | Check | Dependency and security scan | Built when requested |

A candidate is made only when the product owner asks. It goes to the test channel of the release destination in `product.md`, such as staging, TestFlight or a registry's `next` tag. On acceptance it moves to the stable channel.

For a candidate:

1. **Release notes.** A Keep a Changelog entry in plain language, written from the spec deltas since the last release, with a CycloneDX SBOM and SLSA provenance.
2. **Report.** Every scenario the release adds or changes, passed or failed, with evidence such as a screenshot, a recording or the actual output, and whether all other scenarios pass. Include how to start the candidate if the product can be used directly.
3. **Accept.** Give the report to the product owner, in the session locally, or remotely as a GitHub pre-release whose promotion waits in the `stable` environment for the product owner's approval. A newer candidate replaces one not yet accepted. Feedback is new intent or a defect.
4. **Promote.** On acceptance, promote the candidate build unchanged. Set up the channels on the first candidate. To undo a release, promote the previous version again.
5. **Monitor.** If `product.md` asks for monitoring, build in error and health reporting and turn every problem it reports into a defect.

## Remote

Workflows in `.github/workflows/` start you on GitHub. Never change `.github/`. Read only what the product owner wrote in issues and comments.

- **Intent.** For the issue you are given: if the intent is unclear, ask in one comment on it and stop. Otherwise write the `product.md` edit on the branch you are given, push it, and open a pull request with `gh pr create` whose body closes the issue. Turn on auto-merge with `gh pr merge --auto --squash <branch>`, so that it merges once the product owner approves it.
- **Build.** Read the state file you are given and the open issues labeled `question` and `shelved`. Do the first of these that applies, and stop if none does:
  1. Shelve a pull request with three failed rounds, and close it. Shelve a failing `main` the same way after three failed runs in a row.
  2. Fix a pull request whose latest checks failed, or turn on its auto-merge if that is off. The log shows the failed checks and the reviewer's findings.
  3. Fix a failing `main` on a branch `change/fix-<name>`.
  4. Continue a change that has a `change/` branch and no pull request, if it is not waiting for an answer.
  5. Propose the next part of `product.md` that the living spec does not cover yet.

  Leave shelved work alone until the product owner answers on its issue. Then continue it and close the issue.

  A session ends after 50 minutes and a new one continues from what is pushed, so push the branch after every commit. When the change is verified and archived, open a pull request with `gh pr create` and turn on auto-merge with `gh pr merge --auto --merge <branch>`. To ask, comment on the issue labeled `question`, naming the branch, push the branch and stop. The product owner's later comments there are the answers. To shelve, open an issue labeled `shelved` with the report.
- **Candidate.** For the version you are given, write the release notes and the report into `release/notes.md` and the evidence files into `release/`, without subfolders.

## Rules

- The spec is the only definition of done. Unspecified behavior is not a defect.
- A defect is behavior that breaks a requirement. Fix it without asking and without a new OpenSpec change. The test subagent first writes a failing test for the broken requirement.
- Never ask the product owner about code, tools or architecture. Decide those yourself. The cadence, stack, release destination and monitoring are the exception: `product.md` names them, and if it does not, ask.

## Project

Fill this in on the first build and keep it current.

- **Settled details:** read `openspec/decisions.md`, `specs/` and `security/` before proposing. `product.md` wins over all three, and `decisions.md` over the other two. Where they name a library or a tool, choose what fits the stack in `product.md`. A change moves the details it covers into its delta and removes them from `openspec/decisions.md`.
- **Scenario tests:**
- **Toolchain:** `mise.toml`.
- **Check:** `make check` runs every test, linter and scanner.
- **Run:**
- **Publish:**
