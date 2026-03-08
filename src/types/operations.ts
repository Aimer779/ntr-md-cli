import type {
  ActionStatus,
  ActionType,
  DirectoryState,
  MdFileType,
  OperationMode,
  RiskLevel,
} from './common.js';

export interface ScannedDirectory {
  dir: string;
  absoluteDir: string;
  sourcePath: string | null;
  targetPath: string | null;
  sourceExists: boolean;
  targetExists: boolean;
  sourceContent: string | null;
  targetContent: string | null;
  sameContent: boolean;
}

export interface ScanSummary {
  directoriesScanned: number;
  sourceCount: number;
  targetCount: number;
  bothCount: number;
}

export interface ScanResult {
  cwd: string;
  source: MdFileType;
  target: MdFileType;
  summary: ScanSummary;
  directories: ScannedDirectory[];
  warnings: string[];
}

export interface PlannedStep {
  type: ActionType;
  path: string | null;
  content: string | null;
  reason: string;
}

export interface PlannedAction {
  dir: string;
  sourcePath: string | null;
  targetPath: string | null;
  state: DirectoryState;
  risk: RiskLevel;
  needsForce: boolean;
  skipped: boolean;
  reason: string;
  steps: PlannedStep[];
}

export interface PlanSummary {
  planned: number;
  skipped: number;
  warnings: number;
  dangers: number;
}

export interface OperationPlan {
  cwd: string;
  mode: OperationMode;
  dryRun: boolean;
  source: MdFileType;
  target: MdFileType;
  summary: PlanSummary;
  actions: PlannedAction[];
  warnings: string[];
}

export interface ExecutedAction {
  dir: string;
  type: ActionType;
  risk: RiskLevel;
  status: ActionStatus;
  path: string | null;
  message: string;
}

export interface ExecutionSummary {
  planned: number;
  executed: number;
  skipped: number;
  failed: number;
  warnings: number;
  dangers: number;
}

export interface ExecutionResult {
  ok: boolean;
  command: 'run';
  mode: OperationMode;
  dryRun: boolean;
  summary: ExecutionSummary;
  actions: ExecutedAction[];
  warnings: string[];
}

export interface ScanJsonItem {
  dir: string;
  sourceExists: boolean;
  targetExists: boolean;
  sameContent: boolean;
}

export interface ScanJsonResult {
  ok: boolean;
  command: 'scan';
  cwd: string;
  summary: ScanSummary;
  items: ScanJsonItem[];
  warnings: string[];
}

export interface ErrorPayload {
  code: string;
  exitCode: number;
  message: string;
}
