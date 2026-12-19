---
name: pr-body
description: >
  Draft or update a pull request title and description. Use before
  opening a PR, editing its body, or running gh pr create or gh pr edit.
  Explain the change, show verification results, and flag review risks.
---

# pr-body

Read the issue, final diff, and actual check results. Give the PR a short,
imperative title that names the behavior that changes. Follow the repository's
PR template when present. Otherwise use the structure below.

## Template

```markdown
Closes #<issue>

## Summary

<What problem did this change solve? What happens now?>

## Changes

- <Describe a behavior change and why it matters.>
- <Point to a file or design choice that deserves review.>

## Verification

- `<command>` — <observed result, including any failures>
- <Skipped or pending check and the reason>

## Risks and rollback

<Who could be affected, how to detect a problem, and how to recover.>

## Open decisions

- <Decision for the reviewer, current choice, and supporting evidence>
```

## Writing rules

- Keep **Summary** and **Verification**. Omit other sections when they add nothing. Remove placeholders. Use a closing keyword only for an issue this PR resolves.
- Keep each bullet to one point. Never hard-wrap paragraphs or list items. Use a small table for comparisons and a screenshot for a visible UI change when available.
- Show concrete results. Separate completed checks from skipped, failed, and pending checks. If nothing ran, explain why. Give one reproducible check with its expected outcome when useful.
- Keep the verification runbook in the issue. Do not copy, shorten, or change its steps. If a step appears wrong, explain the discrepancy and evidence under **Open decisions**.
- Flag breaking changes, migrations, irreversible operations, and rollout requirements near the top. State what a revert cannot undo.
- Omit AI attribution, session links, and co-author trailers. On updates, preserve relevant reviewer notes and replace stale claims.

## Publishing

Return the title and Markdown body to the main agent when drafting. The
main agent saves the body to a scratchpad file and follows the workflow's
draft and base branch settings. Use `gh pr create --title "<title>" --body-file <file>`
for a new PR or `gh pr edit <number> --body-file <file>` for an update.
