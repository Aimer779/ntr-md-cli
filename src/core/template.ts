import path from 'node:path';
import { AppError } from '../errors/AppError.js';
import { ERROR_CODES } from '../errors/codes.js';
import type { MdFileType } from '../types/common.js';
import type { InitPresetContext, UserConfig } from '../types/config.js';
import { pathExists, readTextIfExists } from '../utils/fs.js';

export function buildReferenceContent(format: string, source: MdFileType): string {
  return format.replaceAll('{source}', source);
}

export async function readTemplateFile(cwd: string, templatePath: string | null): Promise<string | null> {
  if (templatePath === null) {
    return null;
  }

  const absolutePath = path.resolve(cwd, templatePath);
  if (!(await pathExists(absolutePath))) {
    throw new AppError(ERROR_CODES.TEMPLATE_NOT_FOUND, `Template file not found: ${templatePath}`);
  }

  return readTextIfExists(absolutePath);
}

export async function detectRootTemplatePath(context: InitPresetContext): Promise<string | null> {
  const sourcePath = path.join(context.cwd, context.source);
  if (await pathExists(sourcePath)) {
    return `./${context.source}`;
  }

  const targetPath = path.join(context.cwd, context.target);
  if (await pathExists(targetPath)) {
    return `./${context.target}`;
  }

  return null;
}

export async function buildInitConfig(preset: 'minimal' | 'standard' | 'full', context: InitPresetContext): Promise<UserConfig> {
  const rootTemplate = await detectRootTemplatePath(context);

  if (preset === 'minimal') {
    return {
      mode: 'coexist',
      source: context.source,
      target: context.target,
    };
  }

  if (preset === 'standard') {
    return {
      mode: 'coexist',
      source: context.source,
      target: context.target,
      include: ['.'],
      exclude: ['**/node_modules/**', '**/.git/**', '**/dist/**', '**/build/**'],
      safety: {
        requireGit: true,
      },
    };
  }

  return {
    mode: 'coexist',
    source: context.source,
    target: context.target,
    include: ['.'],
    exclude: ['**/node_modules/**', '**/.git/**', '**/dist/**', '**/build/**'],
    template: {
      root: rootTemplate,
      sub: null,
    },
    reference: {
      format: 'read {source}',
    },
    safety: {
      requireGit: true,
    },
  };
}
