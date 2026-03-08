import { describe, expect, it } from 'vitest';
import { planOperations } from '../../src/core/planner.js';
import type { ResolvedConfig } from '../../src/types/config.js';
import type { ScanResult } from '../../src/types/operations.js';

const baseConfig: ResolvedConfig = {
  cwd: '/repo',
  configPath: '/repo/.ntr-md.json',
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

function buildScanResult(overrides: Partial<ScanResult> = {}): ScanResult {
  return {
    cwd: '/repo',
    source: 'CLAUDE.md',
    target: 'AGENTS.md',
    summary: {
      directoriesScanned: 1,
      sourceCount: 1,
      targetCount: 0,
      bothCount: 0,
    },
    directories: [
      {
        dir: 'pkg-a',
        absoluteDir: '/repo/pkg-a',
        sourcePath: '/repo/pkg-a/CLAUDE.md',
        targetPath: null,
        sourceExists: true,
        targetExists: false,
        sourceContent: 'hello',
        targetContent: null,
        sameContent: false,
      },
    ],
    warnings: [],
    ...overrides,
  };
}

describe('planOperations', () => {
  it('creates target in coexist mode when only source exists', () => {
    const plan = planOperations(buildScanResult(), baseConfig);

    expect(plan.actions).toHaveLength(1);
    expect(plan.actions[0]?.risk).toBe('safe');
    expect(plan.actions[0]?.steps[0]?.type).toBe('writeTarget');
  });

  it('warns instead of overwriting in coexist mode when both differ', () => {
    const plan = planOperations(
      buildScanResult({
        summary: {
          directoriesScanned: 1,
          sourceCount: 1,
          targetCount: 1,
          bothCount: 1,
        },
        directories: [
          {
            dir: 'pkg-a',
            absoluteDir: '/repo/pkg-a',
            sourcePath: '/repo/pkg-a/CLAUDE.md',
            targetPath: '/repo/pkg-a/AGENTS.md',
            sourceExists: true,
            targetExists: true,
            sourceContent: 'one',
            targetContent: 'two',
            sameContent: false,
          },
        ],
      }),
      baseConfig,
    );

    expect(plan.actions[0]?.skipped).toBe(true);
    expect(plan.actions[0]?.risk).toBe('warning');
    expect(plan.actions[0]?.steps[0]?.type).toBe('warn');
  });

  it('creates danger plan for replace mode', () => {
    const plan = planOperations(buildScanResult(), {
      ...baseConfig,
      mode: 'replace',
    });

    expect(plan.actions[0]?.risk).toBe('danger');
    expect(plan.actions[0]?.steps.map((step) => step.type)).toEqual(['writeTarget', 'deleteSource']);
  });
});
