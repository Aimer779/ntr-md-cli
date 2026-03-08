import fs from 'node:fs/promises';
import path from 'node:path';
import { AppError } from '../errors/AppError.js';
import { ERROR_CODES } from '../errors/codes.js';
import type { CliArgs, ResolvedConfig, UserConfig } from '../types/config.js';
import { DEFAULT_CONFIG } from './defaults.js';
import { userConfigSchema } from './schema.js';

function mergeConfig(fileConfig: UserConfig, cliArgs: CliArgs, cwd: string, configPath: string, configExists: boolean): ResolvedConfig {
  const source = cliArgs.source ?? fileConfig.source ?? DEFAULT_CONFIG.source;
  const target = cliArgs.target ?? fileConfig.target ?? DEFAULT_CONFIG.target;

  if (source === target) {
    throw new AppError(ERROR_CODES.CONFIG_VALIDATION_ERROR, 'source and target must be different');
  }

  return {
    cwd,
    configPath,
    configExists,
    mode: cliArgs.mode ?? fileConfig.mode ?? DEFAULT_CONFIG.mode,
    source,
    target,
    include: cliArgs.include ?? fileConfig.include ?? DEFAULT_CONFIG.include,
    exclude: cliArgs.exclude ?? fileConfig.exclude ?? DEFAULT_CONFIG.exclude,
    template: {
      root: cliArgs.template ?? fileConfig.template?.root ?? DEFAULT_CONFIG.template.root,
      sub: fileConfig.template?.sub ?? DEFAULT_CONFIG.template.sub,
    },
    reference: {
      format: fileConfig.reference?.format ?? DEFAULT_CONFIG.reference.format,
    },
    safety: {
      requireGit: cliArgs.gitCheck === false ? false : (fileConfig.safety?.requireGit ?? DEFAULT_CONFIG.safety.requireGit),
    },
    dryRun: cliArgs.dryRun ?? DEFAULT_CONFIG.dryRun,
    force: cliArgs.force ?? DEFAULT_CONFIG.force,
    yes: cliArgs.yes ?? DEFAULT_CONFIG.yes,
    interactive: cliArgs.interactive ?? DEFAULT_CONFIG.interactive,
    json: cliArgs.json ?? DEFAULT_CONFIG.json,
    silent: cliArgs.silent ?? DEFAULT_CONFIG.silent,
  };
}

export async function loadConfig(cliArgs: CliArgs = {}): Promise<ResolvedConfig> {
  const cwd = path.resolve(cliArgs.dir ?? process.cwd());
  const configPath = path.resolve(cwd, cliArgs.config ?? '.ntr-md.json');

  let fileConfig: UserConfig = {};
  let configExists = false;

  try {
    const rawConfig = await fs.readFile(configPath, 'utf8');
    configExists = true;
    const parsed = JSON.parse(rawConfig) as unknown;
    const result = userConfigSchema.safeParse(parsed);

    if (!result.success) {
      throw new AppError(
        ERROR_CODES.CONFIG_VALIDATION_ERROR,
        result.error.issues.map((issue) => issue.message).join('; '),
      );
    }

    fileConfig = result.data;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError(ERROR_CODES.CONFIG_VALIDATION_ERROR, 'Failed to load configuration file', error);
    }
  }

  return mergeConfig(fileConfig, cliArgs, cwd, configPath, configExists);
}
