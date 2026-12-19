import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm, readdir, readFile, writeFile, mkdir } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { SyncCommand } from '../../src/commands/sync.command.js';
import { Logger } from '../../src/services/logger.service.js';
import { ConfigManager } from '../../src/services/config-manager.service.js';
import { RigConfig } from '../../src/types/config.types.js';

describe('SyncCommand', () => {
  let tempRoot: string;
  let mockLogger: Logger;

  const createCommand = (configValue: Partial<RigConfig> = {}) => {
    const mockConfig = {
      load: vi.fn(),
      get: vi.fn().mockReturnValue({ git: {}, ...configValue }),
    } as unknown as ConfigManager;

    return new SyncCommand(mockLogger, mockConfig, tempRoot);
  };

  beforeEach(async () => {
    tempRoot = await mkdtemp(join(tmpdir(), 'rig-sync-test-'));
    mockLogger = {
      header: vi.fn(),
      info: vi.fn(),
      success: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
      dim: vi.fn(),
      debug: vi.fn(),
    } as unknown as Logger;
  });

  afterEach(async () => {
    await rm(tempRoot, { recursive: true, force: true });
    vi.clearAllMocks();
  });

  it('installs bundled skills and agents into default directories', async () => {
    const command = createCommand();
    await command.execute();

    const claudeSkill = await readFile(join(tempRoot, '.claude/skills/house-style/SKILL.md'), 'utf-8');
    const agentsSkill = await readFile(join(tempRoot, '.agents/skills/pr-body/SKILL.md'), 'utf-8');
    const reviewer = await readFile(join(tempRoot, '.claude/agents/code-reviewer.md'), 'utf-8');
    const verifier = await readFile(join(tempRoot, '.claude/agents/verifier.md'), 'utf-8');

    expect(claudeSkill).toContain('# house-style');
    expect(agentsSkill).toContain('## Verification');
    expect(agentsSkill).toContain('## Open decisions');
    expect(reviewer).toContain('name: code-reviewer');
    expect(verifier).toContain('name: verifier');
  });

  it('keeps Codex roles and Claude agents in their respective formats', async () => {
    await createCommand().execute();
    const roles = ['code-reviewer', 'developer', 'explorer', 'planner', 'pr-writer', 'tester', 'ui-reviewer'];
    const codex = join(tempRoot, '.codex/agents');
    expect((await readdir(codex)).sort()).toEqual(roles.map((role) => `${role}.toml`));
    expect((await readdir(join(tempRoot, '.claude/agents'))).sort()).toEqual(['code-reviewer.md', 'verifier.md']);
    const skill = await readFile(join(tempRoot, '.agents/skills/rig/SKILL.md'), 'utf-8');
    for (const role of roles) {
      const content = await readFile(join(codex, `${role}.toml`), 'utf-8');
      expect(content).toContain(`name = "${role}"`);
      expect(skill).toContain('`' + role + '`');
    }
    expect(skill).not.toContain('--local');
  });

  it.each(['.claude/agents/code-reviewer.md', '.codex/agents/code-reviewer.toml'])(
    'detects drift in %s without overwriting it',
    async (file) => {
      const command = createCommand();
      await command.execute();
      await command.execute({ check: true });

      const target = join(tempRoot, file);
      await writeFile(target, 'drifted content', 'utf-8');
      await expect(command.execute({ check: true })).rejects.toThrow('Workflow drift detected');
      expect(await readFile(target, 'utf-8')).toBe('drifted content');
      await command.execute();
      await command.execute({ check: true });
    }
  );

  it('allows projects to disable agent installation while keeping an allowlist', async () => {
    const command = createCommand({ sync: { agentDirs: [], agents: ['code-reviewer'] } });
    await command.execute();
    expect(await readdir(join(tempRoot, '.claude'))).toEqual(['skills']);
    await expect(readdir(join(tempRoot, '.codex'))).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('does not write files during --dry-run', async () => {
    const command = createCommand();
    await command.execute({ dryRun: true });

    await expect(readFile(join(tempRoot, '.claude/agents/code-reviewer.md'), 'utf-8')).rejects.toThrow();
    await expect(readdir(join(tempRoot, '.codex'))).rejects.toMatchObject({ code: 'ENOENT' });
    expect(mockLogger.info).toHaveBeenCalledWith(`would create: ${join('.codex', 'agents', 'developer.toml')}`);
  });

  it('respects skill and agent allowlists in .rig.yml', async () => {
    const command = createCommand({
      sync: {
        skillDirs: ['.claude/skills'],
        skills: ['house-style'],
        agents: ['code-reviewer'],
      },
    });
    await command.execute();

    const style = await readFile(join(tempRoot, '.claude/skills/house-style/SKILL.md'), 'utf-8');
    expect(style).toContain('house-style');
    await expect(readFile(join(tempRoot, '.claude/skills/pr-body/SKILL.md'), 'utf-8')).rejects.toThrow();
    await expect(readFile(join(tempRoot, '.claude/agents/verifier.md'), 'utf-8')).rejects.toThrow();
    expect(await readdir(join(tempRoot, '.claude/agents'))).toEqual(['code-reviewer.md']);
    expect(await readdir(join(tempRoot, '.codex/agents'))).toEqual(['code-reviewer.toml']);
  });

  it('selects individual formats by filename and respects custom destinations', async () => {
    await createCommand({
      sync: {
        agentDirs: ['custom', 'nested/.codex/agents/'],
        agents: ['code-reviewer.md', 'tester.toml'],
      },
    }).execute();
    expect(await readdir(join(tempRoot, 'custom'))).toEqual(['code-reviewer.md']);
    expect(await readdir(join(tempRoot, 'nested/.codex/agents'))).toEqual(['tester.toml']);
    await expect(readdir(join(tempRoot, '.codex'))).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('rejects agents unavailable in the selected directories before writing', async () => {
    const command = createCommand({ sync: { agentDirs: ['.claude/agents'], agents: ['developer'] } });
    await expect(command.execute()).rejects.toThrow("Unknown agent 'developer'");
    expect(await readdir(tempRoot)).toEqual([]);
  });

  it('throws on unknown skill in allowlist', async () => {
    const command = createCommand({
      sync: { skills: ['nonexistent-skill'] },
    });

    await expect(command.execute()).rejects.toThrow("Unknown skill 'nonexistent-skill'");
  });

  it('uses custom templatesDir when provided', async () => {
    const customTemplates = await mkdtemp(join(tmpdir(), 'rig-templates-'));
    try {
      await mkdir(join(customTemplates, 'skills/demo'), { recursive: true });
      await writeFile(join(customTemplates, 'skills/demo/SKILL.md'), '# demo\n', 'utf-8');

      const command = createCommand({ sync: { skillDirs: ['.claude/skills'] } });
      await command.execute({ templatesDir: customTemplates });

      const copied = await readFile(join(tempRoot, '.claude/skills/demo/SKILL.md'), 'utf-8');
      expect(copied).toBe('# demo\n');
    } finally {
      await rm(customTemplates, { recursive: true, force: true });
    }
  });
});
