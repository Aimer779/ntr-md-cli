import fs from 'node:fs/promises';
import path from 'node:path';
import { AppError } from '../../errors/AppError.js';
import { ERROR_CODES } from '../../errors/codes.js';
import type { CliArgs } from '../../types/config.js';
import { createLogger } from '../../utils/logger.js';
import { pathExists } from '../../utils/fs.js';
import { buildInitConfig } from '../../core/template.js';

export async function runInitCommand(cliArgs: CliArgs): Promise<void> {
  const cwd = path.resolve(cliArgs.dir ?? process.cwd());
  const logger = createLogger({ silent: cliArgs.silent ?? false });
  const configPath = path.resolve(cwd, cliArgs.config ?? '.ntr-md.json');

  if ((await pathExists(configPath)) && !cliArgs.force) {
    throw new AppError(
      ERROR_CODES.OVERWRITE_CONFLICT,
      `Config file already exists: ${configPath}. Use --force to overwrite.`,
    );
  }

  const preset = cliArgs.preset ?? 'standard';
  const config = await buildInitConfig(preset, {
    cwd,
    source: 'CLAUDE.md',
    target: 'AGENTS.md',
  });

  await fs.writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8');

  if (cliArgs.json) {
    console.log(
      JSON.stringify(
        {
          ok: true,
          command: 'init',
          configPath,
          preset,
        },
        null,
        2,
      ),
    );
    return;
  }

  logger.success(`Created config file at ${configPath}`);
}
