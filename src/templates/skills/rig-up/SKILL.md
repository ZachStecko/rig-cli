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

2. **Draft the issue file.** Write a structured issue file to a
   scratch file — rig 3 files it verbatim, so you author the final
   text. Format: optional `labels: [...]` front matter, one H1 title
   (`# <title>`: the plan title word for word, with no ticket code),
   then these required sections (rig exits nonzero if one is missing).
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

3. **File the issue.**

   ```bash
   rig create-issue --file <scratch-file> --yes
   ```

   Capture the issue number from the output. `--yes` is correct here:
   Zach invoked the skill, so the issue is pre-approved.

4. **Write the number into the plan.** Replace `Unfiled` with `#NN`
   in the ticket header (`### #NN — <title>`), in its Quick checklist
   line, and in its work order line, if it has one. Change every
   `Needs` that names it by title to `#NN`. Do not touch a checkbox —
   the ticket is staged, not done. Then invoke `plan-html` to update the
   HTML pages (card id, `.tid`, links line, tags, notes targets). Do
   not commit; the edit stays in the working tree.

5. **Cut the branch.**

   ```bash
   rig branch <NN>
   ```

   rig names and pushes the branch. Never hand-name it.

6. **Copy the issue for Zach.**

   ```bash
   rig grab <NN>
   ```

   The rig-cli skill says `rig grab` is for humans, not you — this skill
   is the exception. The clipboard copy IS the deliverable: Zach
   pastes it into his own coding agent.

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

- `rig create-issue` hangs → you omitted `--file` or `--yes`. Kill it
  and rerun with both.
- `rig create-issue` exits nonzero naming a missing section → add the
  named `## Problem / Motivation`, `## Implementation Details`, or
  `## Acceptance Criteria` section and rerun.
- `rig branch` says a branch exists → it switched to it; that is fine,
  continue.
- `gh` unauthenticated → stop and tell Zach; suggest he run
  `! gh auth login`.
- `rig grab` fails (no clipboard in the environment) → print the issue
  body with `gh issue view <NN>` so Zach can copy it manually, and say
  that is what happened.
