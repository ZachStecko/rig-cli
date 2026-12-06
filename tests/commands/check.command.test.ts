import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { CheckCommand } from '../../src/commands/check.command.js';
import { Logger } from '../../src/services/logger.service.js';
import { ConfigManager } from '../../src/services/config-manager.service.js';
import { GitService } from '../../src/services/git.service.js';
import { GitHubService } from '../../src/services/github.service.js';
import { GuardService } from '../../src/services/guard.service.js';
import { RigConfig } from '../../src/types/config.types.js';
import * as shell from '../../src/utils/shell.js';

vi.mock('../../src/utils/shell.js', () => ({
  exec: vi.fn(),
}));

describe('CheckCommand', () => {
  let mockLogger: Logger;
  let mockGit: GitService;
  let mockGitHub: GitHubService;
  let mockGuard: GuardService;

  const createCommand = (configValue: Partial<RigConfig> = {}) => {
    const mockConfig = {
      load: vi.fn(),
      get: vi.fn().mockReturnValue({ git: {}, ...configValue }),
    } as unknown as ConfigManager;

    return new CheckCommand(mockLogger, mockConfig, mockGit, mockGitHub, mockGuard, '/test/project');
  };

  beforeEach(() => {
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

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('throws when no gates are configured', async () => {
    const command = createCommand({ gates: [] });
    await expect(command.execute()).rejects.toThrow('No gates configured in .rig.yml');
  });

  it('runs all configured gates in order and succeeds', async () => {
    vi.mocked(shell.exec).mockResolvedValue({ stdout: 'ok', stderr: '', exitCode: 0 });
    const command = createCommand({
      gates: [
        { name: 'typecheck', cmd: 'npm run typecheck' },
        { name: 'test', cmd: 'npm test' },
      ],
    });

    await command.execute();

    expect(shell.exec).toHaveBeenCalledTimes(2);
    expect(shell.exec).toHaveBeenNthCalledWith(1, 'npm run typecheck', { cwd: '/test/project' });
    expect(shell.exec).toHaveBeenNthCalledWith(2, 'npm test', { cwd: '/test/project' });
    expect(mockLogger.success).toHaveBeenCalledWith('All 2 gates passed.');
  });

  it('filters gates when --gate is provided', async () => {
    vi.mocked(shell.exec).mockResolvedValue({ stdout: '', stderr: '', exitCode: 0 });
    const command = createCommand({
      gates: [
        { name: 'backend', cmd: 'make test' },
        { name: 'ui', cmd: 'yarn test' },
      ],
    });

    await command.execute({ gate: ['ui'] });

    expect(shell.exec).toHaveBeenCalledTimes(1);
    expect(shell.exec).toHaveBeenCalledWith('yarn test', { cwd: '/test/project' });
  });

  it('throws on unknown --gate name', async () => {
    const command = createCommand({
      gates: [{ name: 'test', cmd: 'npm test' }],
    });

    await expect(command.execute({ gate: ['missing'] })).rejects.toThrow("Unknown gate 'missing'");
  });

  it('reports failing gates and throws after running remaining gates', async () => {
    vi.mocked(shell.exec)
      .mockResolvedValueOnce({ stdout: '', stderr: 'lint error', exitCode: 1 })
      .mockResolvedValueOnce({ stdout: 'ok', stderr: '', exitCode: 0 });

    const command = createCommand({
      gates: [
        { name: 'lint', cmd: 'npm run lint' },
        { name: 'test', cmd: 'npm test' },
      ],
    });

    await expect(command.execute()).rejects.toThrow('Verification failed: lint');
    expect(shell.exec).toHaveBeenCalledTimes(2);
    expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('[lint] failed with exit code 1'));
  });
});
