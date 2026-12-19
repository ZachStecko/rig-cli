/**
 * Configuration for git defaults.
 */
export interface GitConfig {
  /** Base branch name (default: main or master) */
  base_branch?: string;
}

/**
 * A single verification gate run by `rig check`.
 */
export interface GateConfig {
  /** Short identifier for the gate (e.g. "backend", "ui") */
  name: string;
  /** Shell command executed from the project root */
  cmd: string;
}

/**
 * Configuration for `rig sync` workflow asset distribution.
 */
export interface SyncConfig {
  /** Target directories for skills (default: ['.claude/skills', '.agents/skills']) */
  skillDirs?: string[];
  /** .codex/agents receives TOML. Other targets receive Markdown. */
  agentDirs?: string[];
  /** Optional subset of bundled skill names to sync */
  skills?: string[];
  /** Agent names select all matching formats. Filenames select one format. */
  agents?: string[];
}

/**
 * Root configuration object loaded from .rig.yml.
 */
export interface RigConfig {
  git: GitConfig;
  /** Enable verbose debug output (default: false) */
  verbose?: boolean;
  /** Verification gates run by `rig check` */
  gates?: GateConfig[];
  /** Options for `rig sync` */
  sync?: SyncConfig;
}

export const DEFAULT_CONFIG: RigConfig = {
  git: {},
  verbose: false,
};
