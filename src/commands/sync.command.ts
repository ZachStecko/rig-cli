import { readdir, readFile, writeFile } from 'fs/promises';
import { dirname, join, relative, resolve } from 'path';
import { fileURLToPath } from 'url';
import { Logger } from '../services/logger.service.js';
import { ConfigManager } from '../services/config-manager.service.js';
import { ensureDir, readFileIfExists } from '../utils/file.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export interface SyncOptions {
  /** Report drift without writing files; exit non-zero if any file differs */
  check?: boolean;
  /** Preview changes without writing files */
  dryRun?: boolean;
  /** Override bundled templates root (used in tests) */
  templatesDir?: string;
}

interface SyncFilePlan {
  sourcePath: string;
  targetPath: string;
  relativeTarget: string;
  status: 'created' | 'updated' | 'unchanged';
  content: string;
}

const DEFAULT_SKILL_DIRS = ['.claude/skills', '.agents/skills'];
const DEFAULT_AGENT_DIRS = ['.claude/agents'];

/**
 * SyncCommand installs or verifies the canonical workflow skills and agents
 * bundled with rig-cli into the current repository.
 */
export class SyncCommand {
  constructor(
    private logger: Logger,
    private config: ConfigManager,
    private projectRoot: string = process.cwd()
  ) {}

  async execute(options: SyncOptions = {}): Promise<void> {
    const syncConfig = this.config.get().sync ?? {};
    const templatesDir = options.templatesDir ?? resolve(__dirname, '../templates');
    const skillDirs = syncConfig.skillDirs ?? DEFAULT_SKILL_DIRS;
    const agentDirs = syncConfig.agentDirs ?? DEFAULT_AGENT_DIRS;

    const plans: SyncFilePlan[] = [];

    const skillsRoot = join(templatesDir, 'skills');
    const skillEntries = await this.listDirectories(skillsRoot);
    const selectedSkills = this.filterByAllowlist(skillEntries, syncConfig.skills, 'skill');

    for (const skillName of selectedSkills) {
      const files = await this.walkFiles(join(skillsRoot, skillName));
      for (const sourcePath of files) {
        const innerPath = relative(join(skillsRoot, skillName), sourcePath);
        for (const targetBase of skillDirs) {
          const targetPath = resolve(this.projectRoot, targetBase, skillName, innerPath);
          plans.push(await this.planFile(sourcePath, targetPath));
        }
      }
    }

    const agentsRoot = join(templatesDir, 'agents');
    const agentFiles = await this.listFiles(agentsRoot);
    const selectedAgents = this.filterAgentFiles(agentFiles, syncConfig.agents);

    for (const agentFile of selectedAgents) {
      const sourcePath = join(agentsRoot, agentFile);
      for (const targetBase of agentDirs) {
        const targetPath = resolve(this.projectRoot, targetBase, agentFile);
        plans.push(await this.planFile(sourcePath, targetPath));
      }
    }

    const created = plans.filter((p) => p.status === 'created');
    const updated = plans.filter((p) => p.status === 'updated');
    const unchanged = plans.filter((p) => p.status === 'unchanged');
    const drifted = [...created, ...updated];

    if (options.check) {
      if (drifted.length === 0) {
        this.logger.success(`All ${unchanged.length} workflow files are up to date.`);
        return;
      }
      for (const item of drifted) {
        this.logger.warn(`${item.status}: ${item.relativeTarget}`);
      }
      throw new Error(
        `Workflow drift detected: ${created.length} missing, ${updated.length} outdated. Run 'rig sync' to update.`
      );
    }

    if (options.dryRun) {
      this.logger.header('Workflow sync (dry run)');
      for (const item of drifted) {
        this.logger.info(`would ${item.status === 'created' ? 'create' : 'update'}: ${item.relativeTarget}`);
      }
      if (drifted.length === 0) {
        this.logger.success(`All ${unchanged.length} workflow files are up to date.`);
      }
      return;
    }

    for (const item of drifted) {
      await ensureDir(dirname(item.targetPath));
      await writeFile(item.targetPath, item.content, 'utf-8');
    }

    this.logger.header('Synced workflow files');
    if (created.length > 0) {
      this.logger.success(`Created ${created.length} files`);
    }
    if (updated.length > 0) {
      this.logger.info(`Updated ${updated.length} files`);
    }
    if (unchanged.length > 0) {
      this.logger.dim(`Unchanged ${unchanged.length} files`);
    }
  }

  private async planFile(sourcePath: string, targetPath: string): Promise<SyncFilePlan> {
    const content = await readFile(sourcePath, 'utf-8');
    const existing = await readFileIfExists(targetPath);
    let status: SyncFilePlan['status'];
    if (existing === null) {
      status = 'created';
    } else if (existing !== content) {
      status = 'updated';
    } else {
      status = 'unchanged';
    }
    return {
      sourcePath,
      targetPath,
      relativeTarget: relative(this.projectRoot, targetPath),
      status,
      content,
    };
  }

  private async listDirectories(dir: string): Promise<string[]> {
    try {
      const entries = await readdir(dir, { withFileTypes: true });
      return entries
        .filter((e) => e.isDirectory())
        .map((e) => e.name)
        .sort();
    } catch {
      return [];
    }
  }

  private async listFiles(dir: string): Promise<string[]> {
    try {
      const entries = await readdir(dir, { withFileTypes: true });
      return entries
        .filter((e) => e.isFile())
        .map((e) => e.name)
        .sort();
    } catch {
      return [];
    }
  }

  private async walkFiles(dir: string): Promise<string[]> {
    const entries = await readdir(dir, { withFileTypes: true });
    const results: string[] = [];
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      const fullPath = join(dir, entry.name);
      if (entry.isDirectory()) {
        results.push(...(await this.walkFiles(fullPath)));
      } else if (entry.isFile()) {
        results.push(fullPath);
      }
    }
    return results;
  }

  private filterByAllowlist(available: string[], allowlist: string[] | undefined, kind: string): string[] {
    if (!allowlist || allowlist.length === 0) {
      return available;
    }
    const availableSet = new Set(available);
    for (const name of allowlist) {
      if (!availableSet.has(name)) {
        throw new Error(`Unknown ${kind} '${name}' in .rig.yml sync config. Available: ${available.join(', ')}`);
      }
    }
    const allowed = new Set(allowlist);
    return available.filter((name) => allowed.has(name));
  }

  private filterAgentFiles(available: string[], allowlist: string[] | undefined): string[] {
    if (!allowlist || allowlist.length === 0) {
      return available;
    }
    const normalized = new Set(allowlist.map((name) => (name.endsWith('.md') ? name : `${name}.md`)));
    const availableSet = new Set(available);
    for (const file of normalized) {
      if (!availableSet.has(file)) {
        throw new Error(`Unknown agent '${file}' in .rig.yml sync config. Available: ${available.join(', ')}`);
      }
    }
    return available.filter((file) => normalized.has(file));
  }
}
