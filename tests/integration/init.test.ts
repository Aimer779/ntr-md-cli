import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { runInitCommand } from '../../src/cli/commands/init.js';
import { createTempDir, readJsonFile, writeFixtureFile } from '../helpers.js';

describe('runInitCommand', () => {
  it('writes a full preset config and detects root template', async () => {
    const cwd = await createTempDir();
    await writeFixtureFile(cwd, 'CLAUDE.md', '# Root template');

    await runInitCommand({
      dir: cwd,
      preset: 'full',
      silent: true,
    });

    const config = await readJsonFile<{ template?: { root?: string | null } }>(path.join(cwd, '.ntr-md.json'));
    expect(config.template?.root).toBe('./CLAUDE.md');
  });
});
