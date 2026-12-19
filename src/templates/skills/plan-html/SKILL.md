---
name: plan-html
description: The format of every plan (the .md and its HTML page) and the local, self-contained HTML page (flow strip + root map + linked ticket cards) that is the CANONICAL review surface for any planning doc. A ticket's only id is its GitHub issue number. Use on EVERY plan edit under planning/ or implementation-plans/ — new/changed tickets, ✅ done marks, a newly filed issue — in the same turn as the .md edit, and when Zach asks to visualize a plan. Local file only — never publish planning material to claude.ai artifacts.
---

# Plan HTML page — the canonical review surface

The HTML page is what Zach reads; the .md is the machine-readable source.
**Any** edit to a plan (new ticket, ✅ done mark, a filed issue, scope change)
updates the HTML **in the same turn** — a stale page is a bug, not a lag.
New or proposed tickets appear in full on the page (card + map nodes), never
only in the .md. Zach prefers localhost files over hosted claude.ai artifacts
for planning material — never publish plan content to claude.ai.

## Where

- Same directory, same basename as the plan: `planning/features/<name>.html`
  (one HTML per feature; it can serve both the PRD and its `-commits.md`).
- Open it for Zach when done, through the notes server (see "Notes"):
  `nohup node planning/notes-server.mjs planning/features/<name>.html >/dev/null 2>&1 &`.

## Ids: the GitHub issue is the only number

Zach reads plans next to GitHub. A ticket has one id, its issue number,
and a plan carries no other numbering scheme. These rules cover the .md
and the page.

- **Header (.md):** `### #142 — Every owner kind reaches the sanctions
  gate`. The title is the issue title, word for word, minus any old
  code prefix (`KF3: `, `Sweep A1: `, `P4: `): a plain sentence, with
  no `fix(scope):` prefix and no letter code.
- **Not filed yet:** `### Unfiled — <title>`. `rig-up` files the issue
  and swaps `Unfiled` for `#<N>`. Before you mark a ticket `Unfiled`,
  search GitHub for it (`gh issue list --state all --search "<title
  words>"`): a bulk rig-up files issues without writing the numbers
  into the plan. When a block of work starts, file all
  its tickets (issues only), so only later blocks show `Unfiled`.
- **Done:** `### ✅ #141 — <title> · PR #221`.
- **Quick checklist** at the end of the plan, one line per ticket in
  build order: `- [x] #141 <title> — PR #221`, `- [ ] #142 <title>`, or
  `- [ ] Unfiled: <title>`.
- **Order is position.** The build order is the order of the tickets in
  the plan and of the lines in the work order. No stage, step, wave, or
  phase numbers.
- **Needs** names another ticket as `#<N>`, or by its title while it is
  unfiled.
- **Decisions live in the ticket they change.** Write `Decided: <plain
  sentence>` or `Open question: <plain sentence>` in that ticket. A
  plan-wide decision table has the columns Question and Decision, and no
  ids.
- **Findings stay in their review file.** A ticket's Why states the
  problem in words. A finding id may appear in one place only: a closing
  "Review finding map" table (ticket → finding ids), kept for the audit
  trail.
- **No time estimates or sizes** (hours, S/M/L) in a plan.
- **Never use:** letter-number ticket codes (KF3, G7, P12, WL1, H1, A0),
  dotted steps (2.4), stage or wave numbers, D1-style decision ids,
  Q1-style input ids, or `→ #N` annotations.
- Plans finished before 2026-09-24 keep their old ids as history.
  Convert one only when you reopen it.

## Hard rules

1. **Never write CSS.** One stylesheet serves every plan page:
   `planning/plan.css`. Link it; do not inline it, do not copy it, do not add
   a `<style>` block. Copy the skeleton below verbatim.
   - The link is always `href="plan.css"`, from every plan directory.
     `planning/features/` and `implementation-plans/` each hold a symlink to
     the one real file, so the path never traverses upward.
   - A new plan directory needs its own symlinks, one per shared file:
     `ln -s <relative path>/planning/<file> <dir>/<file>` for `plan.css`,
     `plan-notes.js`, and `plan-notes.css`.
   - Need a style that does not exist yet? Add it to `planning/plan.css` with
     a reusable class name. Never style a single page.
2. **Do not read another plan page to learn the markup.** Everything you need
   is the skeleton and the class list below. Reading a 60 KB page to copy
   structure is the exact waste this file exists to stop.
3. **No hosting**: never use the Artifact tool for these; write the file to the
   repo and `open` it.
4. **Plain HTML**; the one shared script is `plan-notes.js` (see "Notes").
   Add no other JavaScript unless a feature genuinely needs it
   (prefer `<details>/<summary>` and `:target` over JS).
5. Practitioner names/firms never appear (same rule as the plan docs).

## Skeleton

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><feature> — plan</title>
<link rel="stylesheet" href="plan.css">
</head>
<body>
<div class="wrap">
  <p class="eyebrow">HarbourFlow · Internal · <feature></p>
  <h1><plain title></h1>
  <p class="dek">One paragraph stating this page's single job.</p>
  <!-- sections 2–6 below -->
</div>
<script src="plan-notes.js" defer></script>
</body>
</html>
```

## Page structure (top to bottom)

1. **Header** — eyebrow, h1, one-para dek.
2. **Flow strip** — the user-facing flow as a compact 4–6 cell grid, one cell
   per step. Mark AI-touched steps amber; note which steps are deterministic.
3. **Legend** — the kind badges used below.
4. **Root map** — a dark `.trunk` bar (the core noun/spine), then one
   `<details class="branch">` per phase/branch (first one `open`):
   - `summary`: `.b-title`, `.b-meta` with "<n> of <m> done". No `.b-num`
     bubble: order is position.
   - Body: `.grp` group headers (Database / Service / API / Frontend / Workers)
     with `ul.tree` lists drawing connector lines.
   - Each node: kind badge + `<code>` name + `.d` one-line description +
     `.tk` ticket tag.
5. **Ticket index** — one `.ticket` card per ticket. See "Ticket card
   standard" below; this is the part Zach reads most, get it right.
6. Optional: `.diag` infra diagram, and a closing `.takeaway` bar.

## Class vocabulary

Everything below is already styled in `planning/plan.css`. Use these names;
do not invent siblings.

**Page** `.wrap` `.eyebrow` `h1` `.dek` `.sechead`
**Flow strip** `.strip` > `.step`(`.ai`) > `.n` `.t` `.m` · `.stripnote`
**Legend** `.legend` · badges `.k` + one of `table col svc fn api ui wrk seed
test exist` (infra pages also: `net sec data edge cmp ops app`)
**Root map** `.trunk` > `.name` `.desc` · `.rootstem` ·
`details.branch`(`.ai`) > `summary` > `.b-num` `.b-title` `.b-meta` `.b-arrow`,
`.b-body` > `.b-lead` `.grp` `ul.tree`(nests) > `li` > `.node` > `.k` `code`
`.d` `.tk`(`.done`)
**Ticket card** `.ticket`(`.done`, `:target`) > `.th` > `.tid` `h3` `.shipped`
`.back` · `.commit` (the issue and PR links line) · `dl`>`dt`/`dd` · also
`.deps` `ul.acc` `p`
**Callout / table** `.decide` · `.tablewrap` > `table.cmp`
**Diagram** `.diag` > `.dtitle`(`.dt-tag`) `.dlead` `svg` `.dcap`;
SVG classes `.bx .inner .aig .dead .bt .bm .bs .bsd .lab .at .tkk .edge`
(`.edge.teal` `.edge.amber` `.edge.dash`), `.arrowhead`(`.teal`) for
`<marker>` paths, `.zone` + `.zl` for a dashed enclosure and its label,
`.yes` `.no` for a pass or gap note
**Infra stack** `.acct`(`.mgmt`) / `.vpc` + `-label` / `-foot` · `.layer` >
`.name` `.role` · `.tier3` `.tier4` · `.down`
**Misc** `.pipe` > `.pcell`(`.pio`) > `.pk`, `.parr` · `.swap` > `.sl` `.sa`
`.sr` · `.tsample` > `.ok` `.cm` · glossary `.gl` `.gloss` `.ghead` `.gterm` >
`.gh` `.gname` `.gkind` `.gx` `.gt` · `.takeaway`

**Tokens** (CSS variables, already defined): `--paper --card --ink --muted
--line --teal --teal-soft --amber --amber-soft --amber-line --slate-soft
--rail --grey --grey-line --mono`.

## Conventions

- **Ticket tags**: every mention of a filed ticket is
  `<a class="tk" href="#t-142">#142</a>`. An unfiled ticket's tag shows
  a short plain name for it ("identity audit", "record layer") and links
  to its card, `href="#t-<slug>"`. The slug is the title in lower case
  with punctuation removed, cut to its first five words, joined by
  hyphens ("The record layer becomes the default" →
  `the-record-layer-becomes-the`). Add `-2` on a clash. Cards use `:target`
  highlight + `scroll-margin-top`. Needs lists link too.
- **New vs existing**: new-build tags dashed teal; existing grey. Deterministic
  vs AI: amber border/badge (`.ai`) marks any AI-touched step or branch — keep
  the "only step X uses AI" story visible.
- `exist` marks already-built rootstock a branch grafts onto — grey badge, with
  a grey `done` tag instead of a ticket link.
- Copy style: terse, factual, no marketing. Bold the one load-bearing phrase
  per node at most.

## Ticket card standard

Cards are for a human reader first, an engineer second. Write them under the
same language rules as all prose for Zach — apply the `house-style` skill to
every card. NEVER write engineer-note run-ons ("lib/entities.ts on the api singleton,
nav RailLink, …"). File paths, function names, and command names appear only
when the reader must act on them, in `<code>`.

Anatomy (in order):

1. **Header row**: `<span class="tid">#142</span>` (or `Unfiled`) + the
   issue title as the `h3`, word for word + back-to-map link. The card is
   `<div class="ticket" id="t-142">`, or `id="t-<slug>"` while unfiled.
   No step pill, no size pill.
2. **Links line** (`.commit`): `<a href="https://github.com/ZachStecko/harbourflow/issues/142">Issue #142</a>`,
   then ` · <a href=".../pull/221">PR #221</a>` once a PR exists. An
   unfiled card says "Not filed yet".
3. **A `<dl>` with exactly five rows**, label left, content right:
   - **What** — one sentence: what this ticket builds, in words a stakeholder
     understands.
   - **Why** — one or two sentences: why it exists / what breaks without it.
     This row carries the plan's reasoning; never omit it.
   - **Work** — 2–4 short sentences, one deliverable each. Plain nouns
     ("A list page with create."), not comma-chained jargon.
   - **Done when** — 1–2 observable outcomes, phrased as things a person can
     see or try ("You can create an entity … all on one page."), not internal
     assertions.
   - **Needs** — linked tickets (`<a class="tk" href="#t-141">#141</a>`),
     decisions as `Decided: <sentence>`, or "Nothing". Every tag here must
     be a working anchor link.

Language rules for card copy (from Zach's global skills — they apply here):

- Sentences under ~20 words. One idea per sentence. Active voice, simple
  tenses, no -ing verb forms in instructions.
- Common words: "build", "show", "store", "check" — not "implement",
  "surface", "leverage", "utilize".
- Bold at most one load-bearing phrase per row.
- No acronym soup: expand or drop anything the reader has not met on this page.

## Keep it in sync

- When a ticket is completed (✅ in the plan), reflect it in the HTML: every
  tag for it gets `.tk.done`, the card gets `.ticket.done` + ✅ before the
  title, and the links line gets the PR link.
- When an issue is filed for an unfiled ticket, change its card id to
  `t-<N>`, its `.tid` to `#<N>`, its links line to the issue link, and
  every tag for it to `#<N>` with the new href. Do the same in the work
  order page.
- When tickets are added, regenerate the affected nodes and cards.
- Prefer targeted edits over rewriting the file. A ✅ mark is a two-class edit,
  not a regeneration.
- Before finishing, verify links:

```bash
python3 - <<'EOF'
import re,sys
s=open("planning/features/<name>.html").read()
h=set(re.findall(r'href="#(t-[\w-]+)"',s)); i=set(re.findall(r'id="(t-[\w-]+)"',s))
print("missing:",h-i or "none","| unlinked:",i-h or "none")
EOF
```

Then open the page through the notes server so Zach sees the result:
`nohup node planning/notes-server.mjs planning/features/<name>.html >/dev/null 2>&1 &`. It opens the page in the browser, and starts the server only if it is not on.

## Notes

Every plan page carries `<script src="plan-notes.js" defer></script>` before
`</body>`, legacy pages too. The script adds a notes panel to each ticket
card, each `.decide` block, and the page (under the dek). Zach writes a note
as **Context**, **Question**, or **Decision**, and picks what it is about: a
ticket row (What, Why, Work, Done when, Needs), one question in a block, or a
page section.

- **Storage:** `<name>.notes.json` beside the page, written by
  `planning/notes-server.mjs` (Node, no dependencies, port 4178). A page
  opened as `file://` shows the command to start the server instead of a form.
- **Styles:** `planning/plan-notes.css`, loaded by the script. It is the one
  exception to "one stylesheet": it belongs to the script and reads the
  page's tokens, so it fits the light legacy pages too.
- **Targets need stable markup:** a card is `.ticket[id]` with a `.tid` and a
  `<dl>`; a note's `target` is the `.tid` text (`#142`). A question block is
  `.decide` with a heading, and one table row or top-level `<li>` per
  question (the first cell names it). Keep that shape and notes keep their
  place. When a card's `.tid` changes (an issue is filed), change the
  `target` of its notes in `<name>.notes.json` to match.

**When Zach says "apply my notes"** (or "answer my notes") for a plan:

1. Read `<name>.notes.json`. Act only on notes with `"status": "open"`.
2. `context`: fold it into the target ticket, block, or section, in the .md
   and the .html.
3. `question`: write the answer in the note's `reply`. Change the plan too if
   the answer changes it.
4. `decision`: apply it where the question lives, in the .md and the .html.
5. Set each handled note to `"status": "done"`. Keep `text` as Zach wrote it.
   Never delete a note. Edit the JSON only while the file stays valid.

The page shows a `reply` under its note when Zach returns to the tab.

## Jev-o-meter (work order page and its source plans)

`planning/sequence/sequence.html` loads `jev-meter.js`, after
`plan-notes.js`. Each source plan page that the work order lists loads it
too, with a `data-jev` path to the work order's scores:
`<script src="../sequence/jev-meter.js" data-jev="../sequence/sequence.jev.json" defer></script>`
(from `implementation-plans/`, use `../planning/sequence/`). Keep these tags
when you rebuild a page. Do not add the meter to a plan that is not in the
work order.

- On the work order, the script reads `sequence.jev.json` and draws a dial
  for the order, each block, and each ticket line. It keys on the text of
  each line's `.tk` tag (`#142`), so it scores filed tickets only.
- On a source plan page, it draws a dial for that page and a chip on each
  card that a score entry names in its `card` field (`<page>#t-<N>`). The
  dial goes at the top, under the page's work order line: the `.stripnote`
  after the dek that links to `sequence.html`.
- Chips follow page order. Cards carry no step pills.
- `node planning/sequence/jev-score.mjs` writes that file and keeps a copy
  of each run in `planning/sequence/jev-runs/`. Git ignores both. It needs
  the key in `planning/sequence/.env`. Jev reads each ticket's plan text,
  its page card, Zach's open notes on it, and the code lines it cites. `--dry-run` lists the tickets with that
  context, and `--show <label>` prints what Jev reads; neither calls Jev.
- **Run the scorer only when Zach asks for it in that turn.** Never run it
  after a plan edit, from a hook, or on a schedule. `--dry-run` is safe.
- Styles are the `.jev-*` block in `planning/plan.css`.
- Add `?jev=demo` to the URL to see fake numbers.

## Legacy pages

The eight pages written before this rule still carry inline `<style>` blocks.
They are old work and stay as they are. If you ever substantially rework one,
convert it: delete the `<style>` block, add the `<link>`, check nothing it used
is missing from `planning/plan.css`.
