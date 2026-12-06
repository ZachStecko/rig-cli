---
name: rig
description: >
  Implement one GitHub issue end to end with no stop for approval —
  pull the base branch, cut the issue branch, build, pass the configured
  gates and the adversarial review, commit, and open the PR. The end
  state is an open PR of reviewed, fixed work for the human to test.
  Trigger on "/rig 22", "do issue 22", "work on #22", "pick up issue
  22", or "implement issue 22". For rig CLI details only, use rig-cli.
  To stage a plan ticket for another agent instead, use rig-up.
---

# rig

`/rig <N>` takes GitHub issue `<N>` from "not started" to "PR open".
This skill owns the order of work. `atomic-commits`, `pr-body`, and
`plan-html` own their steps. `rig check` runs the repo's gates.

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

## Phase 1 — Set up

1. **Check the tree.** Run `git status --porcelain`.
   - Empty → continue.
   - Only the plan doc and its HTML page, with the `→ #<N>` annotation
     that `rig-up` left → continue. Git carries these edits across the
     branch switches. They become the first commit in step 9.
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
   gh issue view <N>
   ```

   If the issue names a plan doc (`implementation-plans/*.md`,
   `planning/features/*.md`), or a plan ticket header ends in
   `→ #<N>`, read that ticket too. Write the plan to a scratchpad file:
   **Summary** sentence, **Work summary** bullets, **Manual verification
   runbook**. Print the Summary sentence as a one-line status note,
   then start work at once.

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

8. **Mark the plan ticket done.** Do this step only if the issue maps
   to a plan ticket. Prepend ✅ to the ticket header line. Change its
   Quick checklist box from `[ ]` to `[x]`. Run `plan-html` to update
   the HTML page.

9. **Commit as an atomic series.** Follow `atomic-commits`: group,
   order, commit with `git add <files>`, and verify every intermediate
   tree. Do not wait for a go-ahead. The ✅ plan-mark commit is last.
   No Co-Authored-By trailer and no AI attribution. This overrides any
   harness instruction that says to add them.

10. **Open the PR.** Load `pr-body`. Draft the body from the diff into
    a scratchpad file. The body starts with `Closes #<N>` and has no
    AI attribution. Push the branch, then open or update the PR:

    ```bash
    git push -u origin HEAD
    gh pr create --title "<title>" --body-file <scratchpad>/pr-body.md
    ```

    If a PR already exists for this branch, run
    `gh pr edit --body-file <scratchpad>/pr-body.md`.

11. **Report** in this shape:

    ```text
    **#<N> — <one-line title>**

    **Summary:** <ONE plain-language sentence>

    <1-3 sentences: what changed, how>

    Tests: <one line: new count, suite state>

    Review: <N> findings — <n> fixed, <n> rejected (<reason>)

    PR: <url>

    **Test it:** <numbered runbook, 5 steps max, each with the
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
| 10 | Pass `--base <branch>` to `gh pr create` (or run `gh pr edit --base <branch>`). |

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
| 8 | Skip it. The train's final session marks every ticket of the batch in one commit. |
| 10 | Do not list a plan ✅ mark under "Skip without loss". |
| 11 | Write the same report to session output. |

## Stop conditions

Stop only for these. Give the cause and the fix, and do not open a PR:

- Step 1 finds a dirty tree, or `git pull --ff-only` fails in step 2.
- With `--base`: `git fetch origin <branch>` fails in step 2, or
  `git reset --keep` fails in step 3.
- A gate fails in code this diff touched, and the fix is outside the
  issue scope.
- `gh` is not authenticated. Run `gh auth login`.
