import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/config/loader.js';
import { createTempDir } from '../helpers.js';

describe('loadConfig', () => {
  it('merges CLI values over file config', async () => {
    const cwd = await createTempDir();
    await fs.writeFile(
      path.join(cwd, '.ntr-md.json'),
      JSON.stringify({
        mode: 'reference',
        source: 'AGENTS.md',
        target: 'CLAUDE.md',
        safety: { requireGit: true },
      }),
      'utf8',
    );

    const config = await loadConfig({
      dir: cwd,
      mode: 'coexist',
      gitCheck: false,
    });

    expect(config.mode).toBe('coexist');
    expect(config.source).toBe('AGENTS.md');
    expect(config.target).toBe('CLAUDE.md');
    expect(config.safety.requireGit).toBe(false);
  });
});
