import type { MdFileType, OperationMode } from './common.js';

export interface TemplateConfig {
  root: string | null;
  sub: string | null;
}

export interface ReferenceConfig {
  format: string;
}

export interface SafetyConfig {
  requireGit: boolean;
}

export interface UserConfig {
  mode?: OperationMode;
  source?: MdFileType;
  target?: MdFileType;
  include?: string[];
  exclude?: string[];
  template?: Partial<TemplateConfig>;
  reference?: Partial<ReferenceConfig>;
  safety?: Partial<SafetyConfig>;
}

export interface CliArgs {
  mode?: OperationMode;
  source?: MdFileType;
  target?: MdFileType;
  dir?: string;
  config?: string;
  include?: string[];
  exclude?: string[];
  template?: string;
  dryRun?: boolean;
  force?: boolean;
  yes?: boolean;
  interactive?: boolean;
  json?: boolean;
  silent?: boolean;
  gitCheck?: boolean;
  preset?: 'minimal' | 'standard' | 'full';
}

export interface ResolvedConfig {
  cwd: string;
  configPath: string;
  configExists: boolean;
  mode: OperationMode;
  source: MdFileType;
  target: MdFileType;
  include: string[];
  exclude: string[];
  template: TemplateConfig;
  reference: ReferenceConfig;
  safety: SafetyConfig;
  dryRun: boolean;
  force: boolean;
  yes: boolean;
  interactive: boolean;
  json: boolean;
  silent: boolean;
}

export interface InitPresetContext {
  cwd: string;
  source: MdFileType;
  target: MdFileType;
}
