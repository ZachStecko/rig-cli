---
name: pr-body
description: >
  Draft or update any pull request body. Trigger BEFORE writing a PR
  description — on "open a PR", "PR body", "PR description", "update
  the PR", `rig pr`, or `gh pr create`/`gh pr edit`. Built for fast
  human scanning: Summary + Key files + Evidence + Merge danger.
---

# pr-body

Every PR body is a fast-to-scan review card written from the diff.
Skip all preambles and walls of prose.

## Template

```markdown
Closes #<issue>

## Summary

- <1-3 short bullets: what changed and why>

<one small visual: shallow file tree, shaped diff, call tree, or pseudocode — omit if trivial>

## Key files

- `path/to/file` — <what to check in one short clause>
- `path/to/other` — <what to check in one short clause>

## Evidence & how to verify

- **Before:** <failing test, missing behavior, or screenshot>
- **After:** <passing test output, command output, or screenshot>
- **Verify:** `<exact command>` -> <expected result>

## Open decisions

- <a choice the human may reverse, or a runbook step you say is wrong, with evidence — omit this section if there is none>

## Merge danger

- **Door:** `two-way` or `one-way` — <one short phrase why>
- **Blast radius:** <one word or short phrase: what could break>
```

## Rules

1. **Summary first, visual over prose.** Start with 1 to 3 short bullets, then add at most one small visual (a shallow file tree, shaped `diff`, call tree, or pseudocode) that makes the shape obvious before the reviewer opens the diff.
2. **Real bullets, never inline bricks.** Never jam `1. ... 2. ... 3. ...` into a single paragraph. Keep each bullet to one short sentence.
3. **Key files only.** List the 2 to 4 files worth human attention. Skip generated files, lockfiles, and verbatim copies.
4. **Hard evidence, not claims.** "Tests pass" alone is weak. Show a concrete before/after (command output, test result, or screenshot for UI changes) plus the exact command to verify.
5. **State the door and blast radius honestly.** A `two-way` door is cheap to revert. A `one-way` door (destructive DB migration, deleted data, public API removal, external side effects) is not. Slow the reviewer down on one-way doors.
6. **Never hard-wrap.** GitHub reflows markdown. Write each paragraph and each list item on one single line.
7. **No AI attribution.** Never add "Generated with ...", session links, or `Co-Authored-By` trailers.
8. **The runbook stays in the issue.** The issue's `## Verification` section is the test, and it was written before the code. Do not copy, shorten, or change its steps in the PR body. **Verify** is one quick command for the human, not the runbook.

## Filing

Draft the body to a temp file (e.g. `/tmp/pr-body.md`), then open or update the PR with `gh`:

```bash
gh pr create --title "<title>" --body-file /tmp/pr-body.md
```

If updating an existing PR:

```bash
gh pr edit <number> --body-file /tmp/pr-body.md
```
