export const MD_FILE_TYPES = ['CLAUDE.md', 'AGENTS.md'] as const;

export type MdFileType = (typeof MD_FILE_TYPES)[number];

export const OPERATION_MODES = ['replace', 'coexist', 'reference'] as const;

export type OperationMode = (typeof OPERATION_MODES)[number];

export const RISK_LEVELS = ['safe', 'warning', 'danger'] as const;

export type RiskLevel = (typeof RISK_LEVELS)[number];

export const ACTION_TYPES = [
  'writeTarget',
  'deleteSource',
  'skip',
  'warn',
] as const;

export type ActionType = (typeof ACTION_TYPES)[number];

export const ACTION_STATUSES = ['planned', 'success', 'skipped', 'failed'] as const;

export type ActionStatus = (typeof ACTION_STATUSES)[number];

export const DIRECTORY_STATES = [
  'source_only',
  'target_only',
  'both_same',
  'both_different',
] as const;

export type DirectoryState = (typeof DIRECTORY_STATES)[number];
