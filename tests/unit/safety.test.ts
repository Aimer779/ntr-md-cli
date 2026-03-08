import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { runSafetyChecks } from '../../src/core/safety.js';
import { AppError } from '../../src/errors/AppError.js';
import type { ResolvedConfig } from '../../src/types/config.js';
import { createTempDir } from '../helpers.js';

const baseConfig: ResolvedConfig = {
  cwd: '',
  configPath: '',
  configExists: false,
  mode: 'coexist',
  source: 'CLAUDE.md',
  target: 'AGENTS.md',
  include: ['.'],
  exclude: [],
  template: { root: null, sub: null },
  reference: { format: 'read {source}' },
  safety: { requireGit: true },
  dryRun: false,
  force: false,
  yes: false,
  interactive: false,
  json: false,
  silent: false,
};

describe('runSafetyChecks', () => {
  it('returns warning for scan outside git repo', async () => {
    const cwd = await createTempDir();
    const result = await runSafetyChecks({
      ...baseConfig,
      cwd,
      configPath: path.join(cwd, '.ntr-md.json'),
    }, {
      command: 'scan',
      interactive: false,
    });

    expect(result.warnings).toHaveLength(1);
  });

  it('throws in headless run mode outside git repo', async () => {
    const cwd = await createTempDir();

    await expect(
      runSafetyChecks({
        ...baseConfig,
        cwd,
        configPath: path.join(cwd, '.ntr-md.json'),
      }, {
        command: 'run',
        interactive: false,
      }),
    ).rejects.toMatchObject({ code: 'GIT_NOT_DETECTED' } satisfies Partial<AppError>);
  });

  it('accepts interactive run mode outside git repo with warning', async () => {
    const cwd = await createTempDir();
    await fs.writeFile(path.join(cwd, 'CLAUDE.md'), 'content', 'utf8');

    const result = await runSafetyChecks({
      ...baseConfig,
      cwd,
      configPath: path.join(cwd, '.ntr-md.json'),
    }, {
      command: 'run',
      interactive: true,
    });

    expect(result.warnings).toHaveLength(1);
  });
});
