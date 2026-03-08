import ora from 'ora';
import type { CliArgs } from '../../types/config.js';
import type { ScanJsonResult } from '../../types/operations.js';
import { loadConfig } from '../../config/loader.js';
import { scanProject } from '../../core/scanner.js';
import { runSafetyChecks } from '../../core/safety.js';
import { createLogger } from '../../utils/logger.js';

function renderScanText(result: ScanJsonResult): string[] {
  const lines = [
    `Scanned ${result.summary.directoriesScanned} directories.`,
    `Source files: ${result.summary.sourceCount}`,
    `Target files: ${result.summary.targetCount}`,
    `Directories with both: ${result.summary.bothCount}`,
  ];

  if (result.warnings.length > 0) {
    lines.push(`Warnings: ${result.warnings.length}`);
  }

  return lines;
}

export async function runScanCommand(cliArgs: CliArgs): Promise<void> {
  const config = await loadConfig(cliArgs);
  const logger = createLogger({ silent: config.silent || config.json });
  const spinner = config.json || config.silent ? null : ora('Scanning project').start();

  const safety = await runSafetyChecks(config, {
    command: 'scan',
    interactive: false,
  });

  const scanResult = await scanProject(config);
  scanResult.warnings.push(...safety.warnings);
  spinner?.stop();

  const jsonResult: ScanJsonResult = {
    ok: true,
    command: 'scan',
    cwd: config.cwd,
    summary: scanResult.summary,
    items: scanResult.directories.map((directory) => ({
      dir: directory.dir,
      sourceExists: directory.sourceExists,
      targetExists: directory.targetExists,
      sameContent: directory.sameContent,
    })),
    warnings: scanResult.warnings,
  };

  if (config.json) {
    console.log(JSON.stringify(jsonResult, null, 2));
    return;
  }

  for (const line of renderScanText(jsonResult)) {
    logger.info(line);
  }

  for (const warning of jsonResult.warnings) {
    logger.warn(warning);
  }
}
