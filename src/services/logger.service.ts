import chalk from 'chalk';

export class Logger {
  private verbose = false;

  setVerbose(enabled: boolean): void {
    this.verbose = enabled;
  }

  isVerbose(): boolean {
    return this.verbose;
  }

  header(message: string): void {
    console.log('');
    console.log(chalk.cyan.bold(message));
  }

  info(message: string): void {
    console.log(chalk.blue(message));
  }

  success(message: string): void {
    console.log(chalk.green(`✓ ${message}`));
  }

  warn(message: string): void {
    console.log(chalk.yellow(`⚠ ${message}`));
  }

  error(message: string): void {
    console.error(chalk.red(`✗ ${message}`));
  }

  dim(message: string): void {
    console.log(chalk.dim(message));
  }

  debug(message: string): void {
    if (this.verbose) {
      console.log(chalk.gray(`[debug] ${message}`));
    }
  }
}
