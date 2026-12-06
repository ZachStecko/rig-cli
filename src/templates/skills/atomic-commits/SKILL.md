---
name: atomic-commits
description: Split finished work into a series of atomic commits — one logical change each, every intermediate tree builds and passes. Trigger on "commit this", "atomic commits", "split into commits", or any ask to turn a working-tree diff into git history. Also applies whenever a ticket's diff is ready to commit.
---

# atomic-commits

Turn one working-tree diff into a series of commits Zach can review,
revert, and bisect one logical change at a time. Never one squash
commit for multi-part work; never a commit that mixes concerns.

The no-auto-commit rule still applies: show the planned series and
wait for a go-ahead before the first commit. One go-ahead covers the
whole series.

## What "atomic" means here

1. **One logical change per commit.** A reader can state the commit's
   purpose in one sentence. If the sentence needs "and", split it —
   unless the parts are mutually dependent (see rule 3).
2. **Every intermediate tree builds and passes.** Each commit must
   compile and keep the suite green on its own, not just the final
   one. A test that the code change breaks rides WITH the code change
   that breaks it, in the same commit.
3. **Mutual dependencies merge.** When two files reference each
   other's new symbols, they are one commit. Do not split them and
   break the build; say why in the commit body ("One commit because
   the risk and checklist files share those helpers").
4. **Generated code rides with its source.** A sqlc query change and
   its regenerated Go land together, never separately.
5. **Docs and plan marks come last.** Plan hardening or staging edits
   go first; the ✅ done-mark commit is always the final one — the
   history then reads: plan, build, test, document, done.

## Ordering template for a ticket

1. Plan or scope edits (`docs:`) — without done marks.
2. New shared plumbing (`go:`/`feat:`) — packages, queries, helpers.
3. Call-site wiring, one domain per commit, dependency order.
4. Tests that span the domains (`test:`) — after all wired domains.
5. Learning/architecture docs (`docs:`).
6. Plan done marks (`docs:`) — ✅ header, `[x]` checkbox, HTML page.

## Procedure

1. Group the changed files into commits with the rules above. Watch
   for one file that belongs to two commits (a plan file with both
   staging and done marks): un-edit the later part, commit, re-apply.
2. Present the series — subject, files, one-line what — and wait for
   the go-ahead.
3. Commit in order with `git add <files>` (never `git add -A`).
4. **Verify every intermediate tree**, not just HEAD:

   ```bash
   git worktree add /tmp/atomic-check --detach HEAD
   for c in <hashes>; do
     git -C /tmp/atomic-check checkout -q $c
     (cd /tmp/atomic-check/<module> && go build ./... && go vet ./...) \
       && echo "$c OK" || echo "$c FAIL"
   done
   git worktree remove --force /tmp/atomic-check
   ```

   On FAIL: `git reset -q <last-good>` and re-commit from there with
   the failing pair merged. Rewriting is safe only while unpushed —
   check `git status -sb` for ahead/behind first.
5. Report the series with `git log --oneline`.

## Messages

Per the `house-style` commit rules: subject ≤50 chars, imperative,
repo prefix style (`go:` / `docs:` / `test:` / `feat:` / `fix:`), no
period. Blank line, then a body wrapped at 72 explaining what and
why — never how. No Co-Authored-By, no AI attribution, no session
links.

## Failure modes

- A commit needs a symbol from a later commit → merge the two (rule
  3) or reorder; never commit a tree that does not build.
- `git add -p` unavailable (no interactive input) → un-edit /
  re-apply with a scripted edit instead, as in step 1.
- Series already pushed → stop rewriting; append fixup commits and
  tell Zach why the history is not clean.
