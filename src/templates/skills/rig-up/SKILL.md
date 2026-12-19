---
name: rig-up
description: Stage a plan ticket for external implementation — file a GitHub issue with rig, write the issue number into the plan, cut the branch, and copy the issue to the clipboard for Zach's own coding agent. Also files every unfiled ticket in a block, issues only, when a block of work starts. Trigger on "rig up <ticket title>", "stage this ticket", "file the next block", or any ask to turn a plan ticket into an issue + branch + clipboard handoff. Do NOT implement the ticket — this skill ends at the handoff.
---

# rig-up

Turn one ticket from a plan doc into: a filed GitHub issue, a pushed
branch, and the issue text on the clipboard. Zach pastes the clipboard
into his own coding agent. You do not write the implementation.

This skill has a hard session boundary. After the clipboard handoff,
report the result and end the turn. Do not inspect implementation files,
write code, run implementation tests, review a diff, or open a PR in this
session. Tell Zach to run `/clear`, then paste the issue into the fresh
session. If Zach asks to implement in this session, ask him to run
`/clear` first.

Because you do not implement, the CLAUDE.md ticket contract
(summary / work plan / runbook, wait for "go") does not apply. Run the
steps and report.

## Steps

1. **Find the ticket.** Read the ticket from its plan doc
   (`implementation-plans/*.md` or `planning/features/*.md`). Confirm
   its header is `### Unfiled — <title>`. A header that starts with
   `#<N>` means the issue exists: skip filing, and go to step 5 with
   that number. An `Unfiled` header can still have an issue, because a
   bulk rig-up files issues without editing the plan. Search first:
   `gh issue list --state all --search "<title words>"`. If one exists,
   write its number into the plan (step 4) and file nothing.

2. **Draft the issue file.** Write the issue body to a scratch file.
   `gh` files it word for word, so you write the final text. The body
   has no title line: `gh` takes the title from `--title` (the plan
   title word for word, with no ticket code). The body has the four
   sections below, in this order. All four are required.
   Follow the `plan-html` "Ids" rules in the body too: name other
   tickets as `#<N>`, state decisions as `Decided: <sentence>`, and use
   no letter-number codes, step numbers, or time estimates.
   - `## Problem / Motivation` — what the ticket accomplishes and the
     plan doc path, so the implementer can read the source.
   - `## Implementation Details` — the full Build content, plus repo
     context the external agent needs: the target directory
     (e.g. `backend/`), the four static gates from CLAUDE.md, and
     any convention the ticket depends on. Only reference file paths
     you have verified exist.
   - `## Acceptance Criteria` — the Accept content as binary
     pass/fail outcomes, plus the Docs deliverables
     (e.g. `docs/architecture/data-access.md`), stated as part of done.
   - `## Verification` — the runbook: the test the finished work must
     pass. Write it now, from the Accept content, before any code
     exists. Use numbered steps, each with one action and its expected
     outcome. Test what a user or an API client can observe (a status
     code, a JSON key, text on a page, a database row), so any correct
     solution passes. Include at least one step for the unhappy path.
     The `verifier` agent runs these steps against the app. The
     session that writes the code must not change them.

3. **File the issue.**

   ```bash
   gh issue create --title "<title>" --body-file <scratch-file>
   ```

   Capture the issue number from the output.

4. **Write the number into the plan.** Replace `Unfiled` with `#NN`
   in the ticket header (`### #NN — <title>`), in its Quick checklist
   line, and in its work order line, if it has one. Change every
   `Needs` that names it by title to `#NN`. Do not touch a checkbox —
   the ticket is staged, not done. Then invoke `plan-html` to update the
   HTML pages (card id, `.tid`, links line, tags, notes targets). Do
   not commit; the edit stays in the working tree.

5. **Cut the branch.**

   ```bash
   git switch -c feat/issue-<NN>-<slug>
   git push -u origin HEAD
   ```

   Use `fix/` for bug tickets and `feat/` for features.

6. **Copy the issue for Zach.**

   ```bash
   gh issue view <NN> | pbcopy
   ```

   The clipboard copy IS the deliverable: Zach pastes it into his own
   coding agent. If `pbcopy` is unavailable, print the output of
   `gh issue view <NN>` directly.

7. **Report and stop.** Give four lines: issue URL, branch name, plan
   doc annotation, and "issue is on your clipboard." Remind Zach the
   repo is now on the issue branch. End with: `Run /clear, then paste
   the issue to start implementation in a fresh session.` Do not do
   more work in this session.

## A whole block at once

When a block of work starts, Zach may ask to file all its unfiled
tickets. Do steps 1 to 4 for each ticket, in plan order, so the numbers
run in build order. Draft a ticket's `Needs` on an earlier ticket after
that earlier issue exists, so it can name the number. Skip steps 5 to 7:
no branch, no clipboard. If another agent uses the tree, file the
issues only and leave the plan edits for later.

## Failure modes

- `gh issue create` fails → read the error, fix the cause, and run it
  again. Search first (step 1), so you do not file the ticket twice.
- The branch exists → run `git switch <branch>` and continue.
- `gh` unauthenticated → stop and tell Zach; suggest he run
  `! gh auth login`.
- `pbcopy` fails (no clipboard in the environment) → print the issue
  body with `gh issue view <NN>` so Zach can copy it manually, and say
  that is what happened.
