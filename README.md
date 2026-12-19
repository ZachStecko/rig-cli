# rig-cli

Workflow distributor and verification gate runner for coding agents.

`rig` keeps your agent skills, review agents, and verification gates standardized across repositories with zero manual copy-paste drift.

## Install

Requires Node.js 20+.

```bash
npm install -g rig-cli
```

## Commands

### `rig sync`

Install or verify the bundled workflow files. Preview changes before syncing a repository with custom agent definitions. Sync replaces matching files.

| Default destination | Installed files |
| --- | --- |
| `.claude/skills/` and `.agents/skills/` | `house-style`, `pr-body`, `atomic-commits`, `plan-html`, `rig`, `rig-up`, `socratic-tutor` |
| `.claude/agents/` | Markdown for `code-reviewer` and `verifier` |
| `.codex/agents/` | TOML for `explorer`, `planner`, `developer`, `tester`, `ui-reviewer`, `code-reviewer`, and `pr-writer` |

```bash
rig sync            # install or update all workflow files
rig sync --dry-run  # preview changes without writing
rig sync --check    # exit non-zero if any file drifted (for CI)
```

### `rig check`

Run the verification gates configured under `gates:` in `.rig.yml`.

```bash
rig check                  # run all gates in order
rig check --gate backend   # run one named gate (repeatable)
```

## Configuration (`.rig.yml`)

```yaml
git:
  base_branch: main

gates:
  - name: typecheck
    cmd: npm run typecheck
  - name: test
    cmd: npm test

sync:
  skillDirs: [.claude/skills, .agents/skills]
  agentDirs: [.claude/agents, .codex/agents]
  # skills: [house-style, pr-body]
  # agents: [code-reviewer]
```

Setting `agentDirs` replaces the defaults. Directories ending in `.codex/agents` receive TOML. Other directories receive Markdown. In `agents`, use `code-reviewer` for both formats or a filename such as `code-reviewer.toml` for one.

## License

MIT
