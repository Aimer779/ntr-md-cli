import ora from 'ora';
import { loadConfig } from '../../config/loader.js';
import { executePlan } from '../../core/executor.js';
import { planOperations } from '../../core/planner.js';
import { scanProject } from '../../core/scanner.js';
import { runSafetyChecks } from '../../core/safety.js';
import { AppError } from '../../errors/AppError.js';
import { ERROR_CODES } from '../../errors/codes.js';
import type { ActionType } from '../../types/common.js';
import type { CliArgs, ResolvedConfig } from '../../types/config.js';
import type { ExecutionResult, OperationPlan } from '../../types/operations.js';
import { createLogger } from '../../utils/logger.js';
import { confirmPlanExecution, confirmWarnings, promptForRunConfig } from '../interactive.js';

function shouldUseInteractiveSession(cliArgs: CliArgs): boolean {
  if (cliArgs.json || cliArgs.yes) {
    return false;
  }

  return cliArgs.interactive === true || Boolean(process.stdin.isTTY);
}

function renderPlanSummary(plan: OperationPlan): string[] {
  return [
    `Mode: ${plan.mode}`,
    `Planned directories: ${plan.summary.planned}`,
    `Skipped directories: ${plan.summary.skipped}`,
    `Warnings: ${plan.summary.warnings}`,
    `Dangers: ${plan.summary.dangers}`,
  ];
}

function getStepVerb(type: ActionType): string {
  switch (type) {
    case 'writeTarget':
      return 'WRITE';
    case 'deleteSource':
      return 'DELETE';
    case 'warn':
      return 'WARN';
    case 'skip':
      return 'SKIP';
    default:
      return String(type).toUpperCase();
  }
}

function renderPlanDetails(plan: OperationPlan): string[] {
  const lines: string[] = ['Plan details:'];

  for (const action of plan.actions) {
    lines.push(`[${action.risk.toUpperCase()}] ${action.dir} - ${action.reason}`);

    for (const step of action.steps) {
      const pathText = step.path ?? '(no path)';
      lines.push(`  ${getStepVerb(step.type)} ${pathText} - ${step.reason}`);
    }
  }

  return lines;
}

function mergeWarnings(config: ResolvedConfig, plan: OperationPlan, warnings: string[]): OperationPlan {
  return {
    ...plan,
    warnings: [...warnings, ...plan.warnings, ...(config.safety.requireGit ? [] : [])],
  };
}

export async function runRunCommand(cliArgs: CliArgs): Promise<void> {
  const interactiveSession = shouldUseInteractiveSession(cliArgs);
  let config = await loadConfig(cliArgs);

  if (config.interactive && interactiveSession) {
    config = await promptForRunConfig(config);
  }

  const logger = createLogger({ silent: config.silent || config.json });
  const spinner = config.json || config.silent ? null : ora('Planning operations').start();

  const safety = await runSafetyChecks(config, {
    command: 'run',
    interactive: interactiveSession,
  });

  if (interactiveSession && safety.warnings.length > 0) {
    spinner?.stop();
    const accepted = await confirmWarnings(safety.warnings);
    if (!accepted) {
      throw new AppError(ERROR_CODES.OPERATION_ABORTED, 'User declined Git safety warning.');
    }
    spinner?.start();
  }

  const scanResult = await scanProject(config);
  if (scanResult.directories.length === 0) {
    spinner?.stop();
    throw new AppError(ERROR_CODES.NO_FILES_FOUND);
  }

  scanResult.warnings.push(...safety.warnings);
  const plan = mergeWarnings(config, planOperations(scanResult, config), safety.warnings);
  spinner?.stop();

  if (!config.json) {
    for (const line of renderPlanSummary(plan)) {
      logger.info(line);
    }

    if (interactiveSession || config.dryRun) {
      for (const line of renderPlanDetails(plan)) {
        logger.info(line);
      }
    }

    for (const warning of plan.warnings) {
      logger.warn(warning);
    }
  }

  const hasDanger = plan.actions.some((action) => action.risk === 'danger' && !action.skipped);
  if (!config.dryRun) {
    if (hasDanger && !config.force) {
      if (interactiveSession) {
        const accepted = await confirmPlanExecution(plan);
        if (!accepted) {
          throw new AppError(ERROR_CODES.OPERATION_ABORTED, 'User declined danger operations.');
        }
      } else {
        throw new AppError(ERROR_CODES.OVERWRITE_CONFLICT, 'Dangerous operations require --force in headless mode.');
      }
    } else if (interactiveSession && !config.yes) {
      const accepted = await confirmPlanExecution(plan);
      if (!accepted) {
        throw new AppError(ERROR_CODES.OPERATION_ABORTED, 'User aborted execution.');
      }
    }
  }

  const executionSpinner = config.json || config.silent ? null : ora(config.dryRun ? 'Rendering dry-run' : 'Executing operations').start();
  const executionResult = await executePlan(plan);
  executionSpinner?.stop();

  emitRunOutput(executionResult, plan, config.json, logger);
}

function emitRunOutput(result: ExecutionResult, plan: OperationPlan, json: boolean, logger: ReturnType<typeof createLogger>): void {
  if (json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  logger.success(result.dryRun ? 'Dry-run plan generated.' : 'Operations completed.');
  logger.info(`Planned: ${result.summary.planned}`);
  logger.info(`Executed: ${result.summary.executed}`);
  logger.info(`Skipped: ${result.summary.skipped}`);
  logger.info(`Warnings: ${result.summary.warnings}`);
  logger.info(`Dangers: ${result.summary.dangers}`);

  if (result.dryRun) {
    logger.info('Preview only. Re-run without `--dry-run` to apply these changes.');
  }

  for (const warning of plan.warnings) {
    logger.warn(warning);
  }
}
