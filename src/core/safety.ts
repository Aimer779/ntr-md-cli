import { AppError } from '../errors/AppError.js';
import { ERROR_CODES } from '../errors/codes.js';
import type { ResolvedConfig } from '../types/config.js';
import { directoryExists } from '../utils/fs.js';
import { findGitRoot } from '../utils/git.js';

export interface SafetyCheckOptions {
  command: 'scan' | 'run';
  interactive: boolean;
}

export interface SafetyCheckResult {
  warnings: string[];
  gitRoot: string | null;
}

export async function runSafetyChecks(config: ResolvedConfig, options: SafetyCheckOptions): Promise<SafetyCheckResult> {
  if (!(await directoryExists(config.cwd))) {
    throw new AppError(ERROR_CODES.DIR_NOT_FOUND, `Working directory does not exist: ${config.cwd}`);
  }

  if (config.source === config.target) {
    throw new AppError(ERROR_CODES.INVALID_ARGUMENT, 'source and target must be different');
  }

  const gitRoot = await findGitRoot(config.cwd);
  const warnings: string[] = [];

  if (config.safety.requireGit && gitRoot === null) {
    const message = 'Current directory is not inside a Git repository. Consider initializing Git or continue with explicit confirmation.';

    if (options.command === 'run' && !options.interactive) {
      throw new AppError(ERROR_CODES.GIT_NOT_DETECTED, message);
    }

    warnings.push(message);
  }

  return {
    warnings,
    gitRoot,
  };
}
