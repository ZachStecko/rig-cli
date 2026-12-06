import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm, readFile, writeFile, mkdir } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { SyncCommand } from '../../src/commands/sync.command.js';
import { Logger } from '../../src/services/logger.service.js';
import { ConfigManager } from '../../src/services/config-manager.service.js';
import { GitService } from '../../src/services/git.service.js';
import { GitHubService } from '../../src/services/github.service.js';
import { GuardService } from '../../src/services/guard.service.js';
import { RigConfig } from '../../src/types/config.types.js';

describe('SyncCommand', () => {
  let tempRoot: string;
  let mockLogger: Logger;
  let mockConfig: ConfigManager;
  let mockGit: GitService;
  let mockGitHub: GitHubService;
  let mockGuard: GuardService;

  const createCommand = (configValue: Partial<RigConfig> = {}) => {
    mockConfig = {
      load: vi.fn(),
      get: vi.fn().mockReturnValue({ git: {}, ...configValue }),
    } as unknown as ConfigManager;

    return new SyncCommand(mockLogger, mockConfig, mockGit, mockGitHub, mockGuard, tempRoot);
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
      step: vi.fn(),
    } as unknown as Logger;
    mockGit = {} as GitService;
    mockGitHub = {} as GitHubService;
    mockGuard = {} as GuardService;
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
    expect(agentsSkill).toContain('Never hard');
    expect(reviewer).toContain('name: code-reviewer');
    expect(verifier).toContain('name: verifier');
  });

  it('passes --check after sync and fails --check on drift', async () => {
    const command = createCommand();
    await command.execute();

    await expect(command.execute({ check: true })).resolves.toBeUndefined();

    const target = join(tempRoot, '.claude/agents/code-reviewer.md');
    await writeFile(target, 'drifted content', 'utf-8');

    await expect(command.execute({ check: true })).rejects.toThrow('Workflow drift detected');
  });

  it('does not write files during --dry-run', async () => {
    const command = createCommand();
    await command.execute({ dryRun: true });

    await expect(readFile(join(tempRoot, '.claude/agents/code-reviewer.md'), 'utf-8')).rejects.toThrow();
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
