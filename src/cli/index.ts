#!/usr/bin/env node
import { Command } from 'commander';
import { getExitCode, toErrorPayload } from '../errors/handler.js';
import { applyInitOptions, applyRunOptions, applyScanOptions, toCliArgsFromAction } from './options.js';
import { runInitCommand } from './commands/init.js';
import { runRunCommand } from './commands/run.js';
import { runScanCommand } from './commands/scan.js';

function normalizeArgv(argv: string[]): string[] {
  const firstArg = argv[0];
  const passthrough = new Set(['run', 'scan', 'init', 'help', '--help', '-h', '--version', '-V']);

  if (firstArg === undefined || firstArg.startsWith('-')) {
    return ['run', ...argv];
  }

  if (passthrough.has(firstArg)) {
    return argv;
  }

  return argv;
}

async function handleFailure(error: unknown): Promise<never> {
  const asJson = process.argv.includes('--json');
  const payload = toErrorPayload(error);

  if (asJson) {
    console.error(
      JSON.stringify(
        {
          ok: false,
          error: payload,
        },
        null,
        2,
      ),
    );
  } else {
    console.error(payload.message);
  }

  process.exit(getExitCode(error));
}

async function main(): Promise<void> {
  const program = new Command();
  program
    .name('ntr-md')
    .description('Manage CLAUDE.md and AGENTS.md files across a repository tree.')
    .version('0.1.0');

  applyRunOptions(program.command('run').description('Scan, plan, and execute operations')).action(async (options, command) => {
    await runRunCommand(toCliArgsFromAction(options, command));
  });

  applyScanOptions(program.command('scan').description('Scan for CLAUDE.md and AGENTS.md files')).action(async (options, command) => {
    await runScanCommand(toCliArgsFromAction(options, command));
  });

  applyInitOptions(program.command('init').description('Create a .ntr-md.json configuration file')).action(async (options, command) => {
    await runInitCommand(toCliArgsFromAction(options, command));
  });

  const normalizedArgv = normalizeArgv(process.argv.slice(2));
  await program.parseAsync([process.argv[0], process.argv[1], ...normalizedArgv]);
}

main().catch(handleFailure);
