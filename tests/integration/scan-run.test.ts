import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { runRunCommand } from '../../src/cli/commands/run.js';
import { runScanCommand } from '../../src/cli/commands/scan.js';
import { captureStdout, createTempDir, writeFixtureFile } from '../helpers.js';

describe('scan and run commands', () => {
  it('emits JSON scan output', async () => {
    const cwd = await createTempDir();
    await writeFixtureFile(cwd, 'packages/a/CLAUDE.md', 'hello');

    const output = await captureStdout(async () => {
      await runScanCommand({
        dir: cwd,
        json: true,
        gitCheck: false,
      });
    });

    const parsed = JSON.parse(output) as { ok: boolean; items: Array<{ dir: string }> };
    expect(parsed.ok).toBe(true);
    expect(parsed.items[0]?.dir).toBe('packages/a');
  });

  it('creates target file in coexist mode', async () => {
    const cwd = await createTempDir();
    await writeFixtureFile(cwd, 'packages/a/CLAUDE.md', 'hello from source');

    const output = await captureStdout(async () => {
      await runRunCommand({
        dir: cwd,
        mode: 'coexist',
        json: true,
        gitCheck: false,
      });
    });

    const parsed = JSON.parse(output) as { ok: boolean; summary: { executed: number } };
    const targetContent = await fs.readFile(path.join(cwd, 'packages/a/AGENTS.md'), 'utf8');
    expect(parsed.ok).toBe(true);
    expect(parsed.summary.executed).toBe(1);
    expect(targetContent).toBe('hello from source');
  });

  it('prints detailed dry-run steps in text mode', async () => {
    const cwd = await createTempDir();
    await writeFixtureFile(cwd, 'packages/a/CLAUDE.md', 'hello from source');

    const output = await captureStdout(async () => {
      await runRunCommand({
        dir: cwd,
        mode: 'replace',
        dryRun: true,
        gitCheck: false,
      });
    });

    expect(output).toContain('Plan details:');
    expect(output).toContain('WRITE');
    expect(output).toContain('DELETE');
    expect(output).toContain('AGENTS.md');
    expect(output).toContain('CLAUDE.md');
  });

  it('writes reference content in reference mode when forced', async () => {
    const cwd = await createTempDir();
    await writeFixtureFile(cwd, 'packages/a/CLAUDE.md', 'hello from source');
    await writeFixtureFile(cwd, 'packages/a/AGENTS.md', 'custom content');

    await captureStdout(async () => {
      await runRunCommand({
        dir: cwd,
        mode: 'reference',
        json: true,
        gitCheck: false,
        force: true,
      });
    });

    const targetContent = await fs.readFile(path.join(cwd, 'packages/a/AGENTS.md'), 'utf8');
    expect(targetContent).toBe('read CLAUDE.md');
  });
});
