#!/usr/bin/env node
import { Command } from 'commander';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { Logger } from './services/logger.service.js';
import { ConfigManager } from './services/config-manager.service.js';
import { SyncCommand } from './commands/sync.command.js';
import { CheckCommand } from './commands/check.command.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const packageJson = JSON.parse(readFileSync(join(__dirname, '../package.json'), 'utf-8'));

const program = new Command();

program
  .name('rig')
  .description('Workflow distributor and verification gate runner for coding agents')
  .version(packageJson.version);

const projectRoot = process.cwd();
const logger = new Logger();
const config = new ConfigManager(projectRoot);

async function loadConfig(): Promise<void> {
  await config.load();
  logger.setVerbose(config.get().verbose || false);
}

program
  .command('sync')
  .description('Install or verify canonical workflow skills and agents in this repo')
  .option('--check', 'Exit non-zero if any synced file is missing or outdated')
  .option('--dry-run', 'Preview files that would be created or updated')
  .action(async (options: { check?: boolean; dryRun?: boolean }) => {
    await loadConfig();
    const syncCommand = new SyncCommand(logger, config, projectRoot);
    await syncCommand.execute(options);
  });

program
  .command('check')
  .description('Run verification gates configured in .rig.yml')
  .option(
    '--gate <name>',
    'Run only the named gate (repeatable)',
    (value: string, previous: string[]) => [...previous, value],
    [] as string[]
  )
  .action(async (options: { gate?: string[] }) => {
    await loadConfig();
    const checkCommand = new CheckCommand(logger, config, projectRoot);
    await checkCommand.execute(options);
  });

program.parseAsync().catch((error: unknown) => {
  logger.error(error instanceof Error ? error.message : String(error));
  let verbose = false;
  try {
    verbose = config.get().verbose || false;
  } catch {
    // Config not loaded yet; stay non-verbose.
  }
  if (verbose && error instanceof Error && error.stack) {
    console.error(error.stack);
  }
  process.exit(1);
});
