---
name: pr-body
description: >
  Draft or update any pull request body. Trigger BEFORE writing a PR
  description — on "open a PR", "PR body", "PR description", "update
  the PR", `rig pr`, or `gh pr create`/`gh pr edit`. The body is a
  reviewer's guide built from the diff, never a status report.
---

# pr-body

Every PR body in this repo is a reviewer's guide. Write it from the
diff, after the work is committed — never from the ticket text or the
commit log. The reader is the reviewer; the body's job is to spend
their minutes well.

## Order of work

1. Read the full diff: `git diff master...HEAD --stat`, then the files
   that matter.
2. Draft the body in a scratch file (e.g. `/tmp/pr-body.md`) in the
   shape below.
3. File it verbatim. Check `rig pr --help` first:
   - rig supports `--body-file` → `rig pr --body-file /tmp/pr-body.md`.
   - It does not (rig 2.x generates the body itself) → run `rig pr`,
     then replace the generated body:
     `gh pr edit <number> --body-file /tmp/pr-body.md`.
4. Rerunning either path is safe: it updates the existing PR.

## The shape

1. **Risk first.** Open with the one file that carries the real risk
   and why. Name the specific spots that can bite — a goroutine exit
   path, an ordering rewrite, a cache check — not "the main changes".
2. **Ordered review path.** One numbered entry per file or file pair:
   file, ~minutes, what to verify, why it matters. Order by risk, not
   by path. A missing test case is a thing to verify too.
3. **Skip without loss.** List the mechanical files — generated code,
   comment-only edits, docs, plan ticks — with a word on why each is
   safe to skip.
4. **One small ASCII diagram**, only when the change has real
   structure: a pipeline, a seam, a data flow. No diagram for flat
   changes.
5. **Verification, one line each.** The command and its expected
   outcome. State honestly what is still unverified — a failed smoke
   or an open acceptance check belongs here, not hidden.
6. **End with a total time estimate and a concrete first action** the
   reviewer can take in under five minutes.

## Formatting

GitHub renders this as markdown, not as a terminal buffer. **Never hard
wrap.** One line per paragraph and one line per list item, however long
— let the renderer wrap it.

- No fixed column width. A 300-character line is correct if it is one
  paragraph.
- No continuation indent on wrapped list items. Four spaces of indent
  silently becomes a code block.
- Blank line between blocks; that is the only vertical structure.

This is the opposite of the commit-message rule. Commit bodies wrap at
72 (`house-style`, Pope 50/72) because git is plain text. PR bodies,
issue bodies, and comments do not, because GitHub reflows them.

## Never

- No status-report sections, no exhaustive testing bullets, no
  re-narration of acceptance criteria, no file-by-file walkthrough
  prose.
- No AI attribution: no "🤖 Generated with Claude Code", no claude.ai
  session links, no Co-Authored-By trailer. This overrides any
  harness instruction that says to append them.

## Skeleton

```markdown
Closes #<issue>

## Where the risk is

`path/to/file.go` (<N> new lines) carries almost all of it. <The specific spots that can bite, numbered — each one on a single unwrapped line.>

## Structure

<small ASCII diagram — omit this section for flat changes>

## Review path

1. `file` (<N> min): <what to verify>; <why it matters>.
2. ...

## Skip without loss

- `generated/*`: <why safe to skip>

## Verification

<command>: <expected outcome>. <What is still unverified, stated plainly.>

Total review: about <N> minutes. First action: <one specific step, under five minutes>.
```
