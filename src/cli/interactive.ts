import { confirm, select } from '@inquirer/prompts';
import type { ResolvedConfig } from '../types/config.js';
import type { OperationPlan } from '../types/operations.js';
import type { MdFileType, OperationMode } from '../types/common.js';

export async function promptForRunConfig(config: ResolvedConfig): Promise<ResolvedConfig> {
  const mode = (await select({
    message: 'Choose an operation mode',
    default: config.mode,
    choices: [
      { name: 'replace', value: 'replace' },
      { name: 'coexist', value: 'coexist' },
      { name: 'reference', value: 'reference' },
    ],
  })) as OperationMode;

  const source = (await select({
    message: 'Choose the source file type',
    default: config.source,
    choices: [
      { name: 'CLAUDE.md', value: 'CLAUDE.md' },
      { name: 'AGENTS.md', value: 'AGENTS.md' },
    ],
  })) as MdFileType;

  const targetChoices = [
    { name: 'CLAUDE.md', value: 'CLAUDE.md' },
    { name: 'AGENTS.md', value: 'AGENTS.md' },
  ].filter((choice) => choice.value !== source);

  const target = (await select({
    message: 'Choose the target file type',
    default: config.target === source ? targetChoices[0]?.value : config.target,
    choices: targetChoices,
  })) as MdFileType;

  const dryRun = await confirm({
    message: 'Run in dry-run mode?',
    default: config.dryRun,
  });

  return {
    ...config,
    mode,
    source,
    target,
    dryRun,
  };
}

export async function confirmWarnings(warnings: string[]): Promise<boolean> {
  if (warnings.length === 0) {
    return true;
  }

  return confirm({
    message: `There are ${warnings.length} warning(s). Continue anyway?`,
    default: false,
  });
}

export async function confirmPlanExecution(plan: OperationPlan): Promise<boolean> {
  const dangerCount = plan.actions.filter((action) => action.risk === 'danger').length;
  const prompt = dangerCount > 0
    ? `Plan contains ${dangerCount} danger operation(s). Continue?`
    : `Execute ${plan.summary.planned - plan.summary.skipped} planned operation(s)?`;

  return confirm({
    message: prompt,
    default: false,
  });
}
