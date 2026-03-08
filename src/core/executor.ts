import type { OperationPlan, ExecutionResult, ExecutedAction } from '../types/operations.js';
import { removeFileIfExists, writeFileAtomic } from '../utils/fs.js';
import { AppError } from '../errors/AppError.js';
import { ERROR_CODES } from '../errors/codes.js';

export async function executePlan(plan: OperationPlan): Promise<ExecutionResult> {
  const actions: ExecutedAction[] = [];
  let failed = 0;

  for (const action of plan.actions) {
    for (const step of action.steps) {
      if (plan.dryRun) {
        actions.push({
          dir: action.dir,
          type: step.type,
          risk: action.risk,
          status: 'planned',
          path: step.path,
          message: step.reason,
        });
        continue;
      }

      if (step.type === 'skip' || step.type === 'warn') {
        actions.push({
          dir: action.dir,
          type: step.type,
          risk: action.risk,
          status: 'skipped',
          path: step.path,
          message: step.reason,
        });
        continue;
      }

      try {
        if (step.type === 'writeTarget') {
          await writeFileAtomic(step.path!, step.content ?? '');
        }

        if (step.type === 'deleteSource') {
          await removeFileIfExists(step.path!);
        }

        actions.push({
          dir: action.dir,
          type: step.type,
          risk: action.risk,
          status: 'success',
          path: step.path,
          message: step.reason,
        });
      } catch (error) {
        failed += 1;
        actions.push({
          dir: action.dir,
          type: step.type,
          risk: action.risk,
          status: 'failed',
          path: step.path,
          message: error instanceof Error ? error.message : 'Unknown execution error.',
        });
      }
    }
  }

  if (failed > 0) {
    throw new AppError(ERROR_CODES.PARTIAL_FAILURE, 'Some operations failed.', actions);
  }

  return {
    ok: true,
    command: 'run',
    mode: plan.mode,
    dryRun: plan.dryRun,
    summary: {
      planned: actions.length,
      executed: actions.filter((action) => action.status === 'success').length,
      skipped: actions.filter((action) => action.status === 'skipped').length,
      failed: 0,
      warnings: plan.actions.filter((action) => action.risk === 'warning').length,
      dangers: plan.actions.filter((action) => action.risk === 'danger').length,
    },
    actions,
    warnings: plan.warnings,
  };
}
