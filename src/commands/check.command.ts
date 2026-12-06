import { Logger } from '../services/logger.service.js';
import { ConfigManager } from '../services/config-manager.service.js';
import { exec } from '../utils/shell.js';
import { GateConfig } from '../types/config.types.js';

export interface CheckOptions {
  /** Run only gates matching these names */
  gate?: string[];
}

/**
 * CheckCommand executes the verification gates configured under `gates:` in `.rig.yml`.
 */
export class CheckCommand {
  constructor(
    private logger: Logger,
    private config: ConfigManager,
    private projectRoot: string = process.cwd()
  ) {}

  async execute(options: CheckOptions = {}): Promise<void> {
    const gates = this.config.get().gates ?? [];

    if (gates.length === 0) {
      throw new Error(
        "No gates configured in .rig.yml. Add a 'gates' list (name + cmd) to run 'rig check'."
      );
    }

    const selected = this.selectGates(gates, options.gate);
    this.logger.header(`Running ${selected.length} verification gate${selected.length === 1 ? '' : 's'}`);

    const failed: string[] = [];

    for (const gate of selected) {
      this.logger.info(`[${gate.name}] ${gate.cmd}`);
      const startedAt = Date.now();
      const result = await exec(gate.cmd, { cwd: this.projectRoot });
      const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1);

      if (result.exitCode === 0) {
        this.logger.success(`[${gate.name}] passed (${elapsedSec}s)`);
      } else {
        failed.push(gate.name);
        this.logger.error(`[${gate.name}] failed with exit code ${result.exitCode} (${elapsedSec}s)`);
        const output = (result.stderr || result.stdout).trim();
        if (output) {
          this.logger.dim(output);
        }
      }
    }

    if (failed.length > 0) {
      throw new Error(`Verification failed: ${failed.join(', ')}`);
    }

    this.logger.success(`All ${selected.length} gates passed.`);
  }

  private selectGates(gates: GateConfig[], requested: string[] | undefined): GateConfig[] {
    if (!requested || requested.length === 0) {
      return gates;
    }
    const byName = new Map(gates.map((g) => [g.name, g]));
    const selected: GateConfig[] = [];
    for (const name of requested) {
      const gate = byName.get(name);
      if (!gate) {
        const available = gates.map((g) => g.name).join(', ');
        throw new Error(`Unknown gate '${name}'. Available gates: ${available}`);
      }
      selected.push(gate);
    }
    return selected;
  }
}
