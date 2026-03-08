import type { ResolvedConfig } from '../types/config.js';

export const DEFAULT_CONFIG: Omit<ResolvedConfig, 'cwd' | 'configPath' | 'configExists'> = {
  mode: 'coexist',
  source: 'CLAUDE.md',
  target: 'AGENTS.md',
  include: ['.'],
  exclude: ['**/node_modules/**', '**/.git/**', '**/dist/**', '**/build/**'],
  template: {
    root: null,
    sub: null,
  },
  reference: {
    format: 'read {source}',
  },
  safety: {
    requireGit: true,
  },
  dryRun: false,
  force: false,
  yes: false,
  interactive: false,
  json: false,
  silent: false,
};
