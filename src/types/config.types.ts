import { ValidLabel } from './labels.types.js';

/**
 * Configuration for git operations.
 */
export interface GitConfig {
  /** Base branch name for diff/merge operations (default: auto-detect main or master) */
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
  /** Target directories for agents (default: ['.claude/agents']) */
  agentDirs?: string[];
  /** Optional subset of bundled skill names to sync */
  skills?: string[];
  /** Optional subset of bundled agent names to sync */
  agents?: string[];
}

/**
 * Root configuration object loaded from .rig.yml.
 * All fields are optional in the YAML file; missing values use defaults.
 */
export interface RigConfig {
  git: GitConfig;
  /** Enable verbose debug output (default: false) */
  verbose?: boolean;
  /** Default labels to apply when creating issues via rig create-issue (default: []) */
  defaultLabels?: ValidLabel[];
  /** Verification gates run by `rig check` */
  gates?: GateConfig[];
  /** Options for `rig sync` */
  sync?: SyncConfig;
}

/**
 * Default configuration values.
 * These are used when .rig.yml is missing or fields are omitted.
 */
export const DEFAULT_CONFIG: RigConfig = {
  git: {},
  verbose: false,
};
