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

Install or verify the canonical skills (`house-style`, `pr-body`, `atomic-commits`, `plan-html`, `rig`, `rig-up`, `socratic-tutor`) and review agents (`code-reviewer`, `verifier`) into `.claude/` and `.agents/`.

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
  agentDirs: [.claude/agents]
  # skills: [house-style, pr-body]
  # agents: [code-reviewer]
```

## License

MIT
