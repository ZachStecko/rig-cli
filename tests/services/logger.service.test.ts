import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Logger } from '../../src/services/logger.service.js';
import chalk from 'chalk';

describe('Logger', () => {
  let logger: Logger;
  let stdoutSpy: ReturnType<typeof vi.spyOn>;
  let stderrSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    logger = new Logger();
    stdoutSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    stderrSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    stdoutSpy.mockRestore();
    stderrSpy.mockRestore();
  });

  it('prints info in blue to stdout', () => {
    logger.info('Test info message');
    expect(stdoutSpy).toHaveBeenCalledWith(chalk.blue('Test info message'));
  });

  it('prints success in green with checkmark to stdout', () => {
    logger.success('Operation completed');
    expect(stdoutSpy).toHaveBeenCalledWith(chalk.green('✓ Operation completed'));
  });

  it('prints warn in yellow with warning symbol to stdout', () => {
    logger.warn('This is a warning');
    expect(stdoutSpy).toHaveBeenCalledWith(chalk.yellow('⚠ This is a warning'));
  });

  it('prints error in red with X symbol to stderr', () => {
    logger.error('Something went wrong');
    expect(stderrSpy).toHaveBeenCalledWith(chalk.red('✗ Something went wrong'));
    expect(stdoutSpy).not.toHaveBeenCalled();
  });

  it('prints header in bold cyan to stdout', () => {
    logger.header('Running Tests');
    expect(stdoutSpy).toHaveBeenCalledWith(chalk.cyan.bold('Running Tests'));
  });

  it('prints dim text to stdout', () => {
    logger.dim('Less important info');
    expect(stdoutSpy).toHaveBeenCalledWith(chalk.dim('Less important info'));
  });

  it('prints debug text only when verbose is enabled', () => {
    logger.debug('hidden');
    expect(stdoutSpy).not.toHaveBeenCalled();

    logger.setVerbose(true);
    logger.debug('shown');
    expect(stdoutSpy).toHaveBeenCalledWith(chalk.gray('[debug] shown'));
  });
});
