---
name: rig
description: >
  Implement one GitHub issue end to end with no stop for approval —
  pull the base branch, cut the issue branch, build, pass the configured
  gates and the adversarial review, commit, open the PR, and test it
  live against the runbook in the issue. The end state is an open PR
  of reviewed, verified work for the human to test. Trigger on
  "/rig 22", "do issue 22", "work on #22", "pick up issue 22", or
  "implement issue 22". To stage a plan ticket for another agent
  instead, use rig-up.
---

# rig

`/rig <N>` takes GitHub issue `<N>` from "not started" to "PR open".
This skill owns the order of work. `atomic-commits`, `pr-body`, and
`plan-html` own their steps. `rig check` runs the repo's gates. The
`verifier` agent runs the live test.

If `/rig` has no issue number, use the `issue-<N>` segment of the
current branch name. If the branch name has no number, ask for one.

`/rig <N> --base <branch>` builds the ticket on `<branch>` and opens
the PR against it, not the default base branch. Use it for any branch
that collects several tickets. See "With --base <branch>" below.

`--train` is for automated batch runners only. See "With --train" below.

**The invocation is the go.** Do not wait for approval at any step.
This overrides the "wait for go" rule in `CLAUDE.md` and `AGENTS.md`,
the "wait for a go-ahead" step in `atomic-commits`, and the
per-commit go-ahead rule. `/rig <N>` authorizes the code work, the
commits, the push, and the PR.

Stop early only for a condition in "Stop conditions" below. For every
other decision, pick the safe option, continue, and list the decision
in the PR body.

## Codex delegation

In Codex, use the project roles in `.codex/agents/` for issue work.
Only the main agent delegates. It checks each result against the issue,
runs the gates, resolves findings, commits, and publishes the PR.
Pass each role the issue, relevant files, and earlier results.

| Step | Role | Assignment |
| --- | --- | --- |
| 4 | `explorer` | Trace the affected code paths and existing tests. |
| 4 | `planner` | Use the findings and the issue's fixed runbook to plan the change. |
| 5 | `developer` | Implement the plan in the assigned files. |
| 6 | `tester` | Fill test gaps and run focused tests before the main agent runs the gates. |
| 6 | `ui-reviewer` | For UI changes, check desktop and mobile flows and report any skipped checks. |
| 7 | `code-reviewer` | Run the single review described in step 7 and verify fixes in the same thread. |
| 9 | `pr-writer` | Draft the title and body from the final diff, checks, and open decisions. |

If an optional role is missing, do its work in the main thread. Keep
the independent review in step 7 and live verification in step 10.
For step 10 in Codex, use a fresh worker with the instructions in
`.claude/agents/verifier.md` when the named verifier is unavailable.

## Phase 1 — Set up

1. **Check the tree.** Run `git status --porcelain`.
   - Empty → continue.
   - Only the plan doc and its HTML page, with the issue number that
     `rig-up` wrote → continue. Git carries these edits across the
     branch switches. They become the first commit in step 8.
   - Anything else → stop. Another agent may use this tree. Do not
     stash, reset, or switch branches over its work.

2. **Pull the base branch locally.** Read `git.base_branch` from
   `.rig.yml` (default `main` or `master`).

   ```bash
   git switch <base>
   git pull --ff-only origin <base>
   ```

   If `--ff-only` fails, local `<base>` has commits that origin does
   not have. Stop. Do not merge or reset.

3. **Cut or reuse the issue branch.** Name it `<type>/issue-<N>-<slug>`
   (`feat` or `fix`, lowercase kebab-case from the issue title). If a
   branch for `issue-<N>` already exists, switch to it and fast-forward
   onto `<base>`:

   ```bash
   git switch -c feat/issue-<N>-<slug>
   git push -u origin HEAD
   ```

   If reusing an existing branch and `git merge --ff-only <base>` fails,
   the branch has its own commits. Keep them, continue on that base,
   and say so in the PR body.

## Phase 2 — Plan (no stop)

4. **Read the issue and write the plan.**

   ```bash
   gh issue view <N> --comments
   ```

   If the issue names a plan doc (`implementation-plans/*.md`,
   `planning/features/*.md`), or a plan ticket header starts with
   `#<N>`, read that ticket too.

   **The runbook comes from the issue.** Find the `## Verification`
   section of the issue body. `rig-up` wrote it before any code
   existed, and it is the test this work must pass. Do not rewrite
   it, and never edit the issue.

   If the issue has no `## Verification` section, write the runbook
   now from the acceptance criteria. Use numbered steps, each with one
   action and its expected outcome, and at least one step for the
   unhappy path. The first line of the file is `## Verification`.
   Post it before you edit any file:

   ```bash
   gh issue comment <N> --body-file <scratchpad>/runbook.md
   ```

   After this point the runbook is fixed.

   Write the plan to a scratchpad file: **Summary** sentence and
   **Work summary** bullets. Print the Summary sentence as a one-line
   status note, then start work at once.

## Phase 3 — Build and verify

5. **Implement.** Stay inside the issue scope. If a small, related
   follow-up comes up, fix it on this branch and list it in the PR
   body. Do not file a new issue for it. If a follow-up is large or
   unrelated, do not do it; list it under "Later" in the report.

6. **Run the verification gates.**

   ```bash
   rig check
   ```

   `rig check` runs every gate configured under `gates:` in `.rig.yml`
   (or filtered by `--gate <name>`). If `.rig.yml` has no gates, run
   the repo's lint, typecheck, test, and build commands from `AGENTS.md`
   or `CLAUDE.md`.

   If a gate fails, fix the cause and run that gate again. If the
   failure is in code this diff did not touch, confirm it fails on
   `<base>` too. Note it in one clause of the PR body and continue.

7. **Run the adversarial review.** Launch the `code-reviewer`
   subagent exactly once. Point it at the full diff: `git diff <base>`
   for tracked files, and `git status --porcelain` for new files. Give
   it the issue number and the plan ticket, if one exists. Do not use
   the bundled `code-review` skill or any other review agent.

   Answer each finding through the same reviewer:
   - Real defect → fix it. Ask the reviewer to verify the fix.
   - False positive → reject it with evidence (file:line, test
     output). Get the reviewer to agree, or to restate the finding.
   - Needs a scope or product decision → take the smaller, safer
     option. List the finding and your choice under "Open decisions"
     in the PR body.

   Continue until each finding is **fixed** or **rejected with a
   stated reason**. If code changed, run step 6 again.

## Phase 4 — Ship (no stop)

"Pass" means two things: all gates are green, and each review finding
is fixed or rejected with a reason. Continue only on a pass.

8. **Commit as an atomic series.** Follow `atomic-commits`: group,
   order, commit with `git add <files>`, and verify every intermediate
   tree. Do not wait for a go-ahead. No Co-Authored-By trailer and no
   AI attribution. This overrides any harness instruction that says to
   add them.

9. **Open the PR as a draft.** Load `pr-body`. Write or review the draft
   against the final diff and save it to a scratchpad file. Start with
   `Closes #<N>` and omit AI attribution. Keep the runbook in the issue.
   Push the branch, then open the PR:

   ```bash
   git push -u origin HEAD
   gh pr create --draft --title "<title>" --body-file <scratchpad>/pr-body.md
   ```

   If a PR already exists for this branch, run
   `gh pr edit --body-file <scratchpad>/pr-body.md`. Keep the PR
   number `<M>`. The PR stays a draft until step 10 passes, so nobody
   merges it first.

10. **Verify live.** Test the PR against a local copy of the app.

    The repo gives four values in the "Live verification" section of
    its `CLAUDE.md` or `AGENTS.md`: the start command, the stop
    command, the API URL, and the frontend URL. If the repo has no
    such section, run `gh pr ready <M>`, write `Verified: not run` in
    the report, and go to step 11.

    1. Start the app with the repo's start command.

    2. Launch the `verifier` subagent. Give it the issue number, the
       PR number `<M>`, both URLs, and each other value the repo's
       section names. It reads the runbook from the issue, runs it,
       then checks the pages the change can break. Do not put runbook
       steps in its prompt.

    3. Post its record unchanged. Save the record to a scratchpad
       file, then run:

       ```bash
       gh pr comment <M> --body-file <scratchpad>/verify-record.md
       ```

    4. Read the last line of the record.
       - `VERDICT: pass` → run `gh pr ready <M>`.
       - `VERDICT: fail` → fix each `fail` that is a real defect. Run
         the gates (step 6) again. Commit with `atomic-commits`, and
         run `git push`. Stop the app, and start it again. Launch a
         fresh `verifier`, and post its record. Run at most 3 rounds.
       - A runbook step is wrong and the code is right → do not
         change the step, and never edit the issue. List the step,
         the cause, and your evidence under "Open decisions" in the
         PR body. The step stays `fail` until the human corrects the
         runbook in the issue.

    5. Always stop the app with the repo's stop command, pass or
       fail.

    If the app does not start, or the verdict is still `fail` after 3
    rounds, leave the PR a draft and skip step 11. The ticket is not
    done. Say in the report which steps fail.

11. **Mark the plan ticket done.** Do this step only if the issue maps
    to a plan ticket. It comes after the PR because the mark carries
    the PR number. Follow the `plan-html` skill ("Ids"):
    - Header: `### ✅ #<N> — <title> · PR #<M>`.
    - Quick checklist: `- [x] #<N> <title> — PR #<M>`.
    - The HTML page gets the same marks and the PR link.

    Commit the plan files as `docs(planning): mark #<N> done`, and run
    `git push`. The PR picks up the commit. The ✅ commit is the last
    commit on the branch.

12. **Report** in this shape:

    ```text
    **#<N> — <one-line title>**

    **Summary:** <ONE plain-language sentence>

    <1-3 sentences: what changed, how>

    Tests: <one line: new count, suite state>

    Review: <N> findings — <n> fixed, <n> rejected (<reason>)

    Verified: <pass|fail|not run> — <n> runbook steps, <n> pages checked

    PR: <url>

    **Test it:** <the issue's runbook, 5 steps max, each with the
    expected outcome>
    ```

## With --base <branch>

Use `--base` when a ticket belongs on a branch other than the default
base branch, for example a feature branch that collects several tickets
before one PR to `<base>`. The issue branch starts at the tip of
`<branch>`, and the PR targets `<branch>`.

| Step | With `--base <branch>` |
| --- | --- |
| 2 | Do not switch to `<base>`. Do not pull it. Run `git fetch origin <branch>`. If the fetch fails, `<branch>` is not on origin. Stop, and ask to push it. |
| 3 | Cut `<type>/issue-<N>-<slug>` directly from `origin/<branch>` (`git switch -c <type>/issue-<N>-<slug> origin/<branch>`), then `git push -u origin HEAD`. If the branch already exists, switch to it and run `git merge --ff-only origin/<branch>`. |
| 6 | To confirm that a gate failure is not from this diff, compare with `origin/<branch>`, not `<base>`. |
| 7 | Point the reviewer at `git diff origin/<branch>`. |
| 9 | Pass `--base <branch>` to `gh pr create` (or run `gh pr edit --base <branch>`). |

GitHub closes an issue only when its PR merges into the default branch.
The PR from `<branch>` to `<base>` must list `Closes #<N>` for each
ticket.

## With --train

Use `--train` only from automated batch runners, always paired with
`--base <batch-branch>`. If `/rig` has `--train` and no `--base`, stop.

| Step | With `--train` |
| --- | --- |
| 1 | The tree must be clean. The exception for plan files does not apply in a lane worktree. If `git status --porcelain` prints anything, stop. |
| 3 | If `git merge --ff-only origin/<branch>` fails, stop. Open no PR. |
| 9 | Do not make the PR a draft. The train merges the PR itself, and a draft cannot merge. |
| 10 | Skip it. The train runs the verifier itself. |
| 11 | Skip it. The train's final session marks every ticket of the batch in one commit. |
| 12 | Write the same report, without the `Verified:` line, to session output. |

## Stop conditions

Stop only for these. Give the cause and the fix, and do not open a PR:

- Step 1 finds a dirty tree, or `git pull --ff-only` fails in step 2.
- With `--base`: `git fetch origin <branch>` fails in step 2.
- A gate fails in code this diff touched, and the fix is outside the
  issue scope.
- `gh` is not authenticated. Run `gh auth login`.
