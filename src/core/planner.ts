import path from 'node:path';
import { buildReferenceContent } from './template.js';
import type { ResolvedConfig } from '../types/config.js';
import type { DirectoryState, RiskLevel } from '../types/common.js';
import type { OperationPlan, PlannedAction, PlanSummary, ScanResult, ScannedDirectory } from '../types/operations.js';

function getDirectoryState(directory: ScannedDirectory): DirectoryState {
  if (directory.sourceExists && !directory.targetExists) {
    return 'source_only';
  }

  if (!directory.sourceExists && directory.targetExists) {
    return 'target_only';
  }

  return directory.sameContent ? 'both_same' : 'both_different';
}

function summarize(actions: PlannedAction[]): PlanSummary {
  return {
    planned: actions.length,
    skipped: actions.filter((action) => action.skipped).length,
    warnings: actions.filter((action) => action.risk === 'warning').length,
    dangers: actions.filter((action) => action.risk === 'danger').length,
  };
}

function createNoopAction(directory: ScannedDirectory, state: DirectoryState, reason: string, risk: RiskLevel = 'safe'): PlannedAction {
  return {
    dir: directory.dir,
    sourcePath: directory.sourcePath,
    targetPath: directory.targetPath,
    state,
    risk,
    needsForce: false,
    skipped: true,
    reason,
    steps: [
      {
        type: risk === 'warning' ? 'warn' : 'skip',
        path: directory.targetPath ?? directory.sourcePath,
        content: null,
        reason,
      },
    ],
  };
}

export function planOperations(scanResult: ScanResult, config: ResolvedConfig): OperationPlan {
  const referenceContent = buildReferenceContent(config.reference.format, config.source);
  const actions = scanResult.directories.map((directory) => {
    const state = getDirectoryState(directory);
    const targetPath = directory.targetPath ?? path.join(directory.absoluteDir, config.target);

    if (config.mode === 'replace') {
      if (state === 'source_only') {
        return {
          dir: directory.dir,
          sourcePath: directory.sourcePath,
          targetPath,
          state,
          risk: 'danger',
          needsForce: true,
          skipped: false,
          reason: 'Create target from source and delete source.',
          steps: [
            {
              type: 'writeTarget',
              path: targetPath,
              content: directory.sourceContent,
              reason: 'Copy source content into target.',
            },
            {
              type: 'deleteSource',
              path: directory.sourcePath,
              content: null,
              reason: 'Delete source file after migration.',
            },
          ],
        } satisfies PlannedAction;
      }

      if (state === 'target_only') {
        return createNoopAction(directory, state, 'Target already exists without source; nothing to replace.');
      }

      if (state === 'both_same') {
        return {
          dir: directory.dir,
          sourcePath: directory.sourcePath,
          targetPath: directory.targetPath,
          state,
          risk: 'danger',
          needsForce: true,
          skipped: false,
          reason: 'Delete duplicated source and keep target.',
          steps: [
            {
              type: 'deleteSource',
              path: directory.sourcePath,
              content: null,
              reason: 'Remove duplicated source file.',
            },
          ],
        } satisfies PlannedAction;
      }

      return {
        dir: directory.dir,
        sourcePath: directory.sourcePath,
        targetPath: directory.targetPath,
        state,
        risk: 'danger',
        needsForce: true,
        skipped: false,
        reason: 'Overwrite target from source and delete source.',
        steps: [
          {
            type: 'writeTarget',
            path: directory.targetPath,
            content: directory.sourceContent,
            reason: 'Overwrite target with source content.',
          },
          {
            type: 'deleteSource',
            path: directory.sourcePath,
            content: null,
            reason: 'Delete source file after overwrite.',
          },
        ],
      } satisfies PlannedAction;
    }

    if (config.mode === 'coexist') {
      if (state === 'source_only') {
        return {
          dir: directory.dir,
          sourcePath: directory.sourcePath,
          targetPath,
          state,
          risk: 'safe',
          needsForce: false,
          skipped: false,
          reason: 'Create missing target and keep source.',
          steps: [
            {
              type: 'writeTarget',
              path: targetPath,
              content: directory.sourceContent,
              reason: 'Copy source content into missing target.',
            },
          ],
        } satisfies PlannedAction;
      }

      if (state === 'both_different') {
        return createNoopAction(
          directory,
          state,
          'Source and target already differ; coexist only warns and never overwrites.',
          'warning',
        );
      }

      return createNoopAction(directory, state, 'No coexist action required.');
    }

    if (state === 'source_only') {
      return {
        dir: directory.dir,
        sourcePath: directory.sourcePath,
        targetPath,
        state,
        risk: 'safe',
        needsForce: false,
        skipped: false,
        reason: 'Create missing target with reference content.',
        steps: [
          {
            type: 'writeTarget',
            path: targetPath,
            content: referenceContent,
            reason: 'Write reference content into missing target.',
          },
        ],
      } satisfies PlannedAction;
    }

    if (state === 'target_only') {
      return createNoopAction(directory, state, 'Target exists without source; no reference action required.');
    }

    if (directory.targetContent === referenceContent) {
      return createNoopAction(directory, state, 'Target already contains the expected reference content.');
    }

    return {
      dir: directory.dir,
      sourcePath: directory.sourcePath,
      targetPath: directory.targetPath,
      state,
      risk: 'danger',
      needsForce: true,
      skipped: false,
      reason: 'Replace target content with reference content.',
      steps: [
        {
          type: 'writeTarget',
          path: directory.targetPath,
          content: referenceContent,
          reason: 'Overwrite target with reference content.',
        },
      ],
    } satisfies PlannedAction;
  });

  return {
    cwd: scanResult.cwd,
    mode: config.mode,
    dryRun: config.dryRun,
    source: config.source,
    target: config.target,
    summary: summarize(actions),
    actions,
    warnings: scanResult.warnings,
  };
}
