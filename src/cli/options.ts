import type { Command } from 'commander';
import type { CliArgs } from '../types/config.js';

export function applyRunOptions(command: Command): Command {
  return command
    .option('-m, --mode <mode>', 'operation mode: replace | coexist | reference')
    .option('-s, --source <type>', 'source file type: CLAUDE.md | AGENTS.md')
    .option('-t, --target <type>', 'target file type: CLAUDE.md | AGENTS.md')
    .option('-d, --dir <path>', 'working directory')
    .option('-c, --config <path>', 'config file path')
    .option('--include <patterns...>', 'include directory globs')
    .option('--exclude <patterns...>', 'exclude directory globs')
    .option('--template <path>', 'template file path')
    .option('--dry-run', 'preview planned actions without writing')
    .option('--force', 'allow danger operations')
    .option('--yes', 'skip interactive confirmation for non-danger operations')
    .option('--interactive', 'force interactive configuration prompts')
    .option('--no-git-check', 'skip Git repository safety check')
    .option('--silent', 'suppress human-readable logs')
    .option('--json', 'emit stable JSON output');
}

export function applyScanOptions(command: Command): Command {
  return command
    .option('-s, --source <type>', 'source file type: CLAUDE.md | AGENTS.md')
    .option('-t, --target <type>', 'target file type: CLAUDE.md | AGENTS.md')
    .option('-d, --dir <path>', 'working directory')
    .option('-c, --config <path>', 'config file path')
    .option('--include <patterns...>', 'include directory globs')
    .option('--exclude <patterns...>', 'exclude directory globs')
    .option('--no-git-check', 'skip Git repository safety check')
    .option('--silent', 'suppress human-readable logs')
    .option('--json', 'emit stable JSON output');
}

export function applyInitOptions(command: Command): Command {
  return command
    .option('-d, --dir <path>', 'working directory')
    .option('-c, --config <path>', 'config file path')
    .option('--preset <name>', 'config preset: minimal | standard | full', 'standard')
    .option('--force', 'overwrite existing config file')
    .option('--silent', 'suppress human-readable logs')
    .option('--json', 'emit stable JSON output');
}

export function toCliArgs(options: Record<string, unknown>): CliArgs {
  return {
    mode: options.mode as CliArgs['mode'],
    source: options.source as CliArgs['source'],
    target: options.target as CliArgs['target'],
    dir: options.dir as string | undefined,
    config: options.config as string | undefined,
    include: options.include as string[] | undefined,
    exclude: options.exclude as string[] | undefined,
    template: options.template as string | undefined,
    dryRun: options.dryRun as boolean | undefined,
    force: options.force as boolean | undefined,
    yes: options.yes as boolean | undefined,
    interactive: options.interactive as boolean | undefined,
    json: options.json as boolean | undefined,
    silent: options.silent as boolean | undefined,
    gitCheck: options.gitCheck as boolean | undefined,
    preset: options.preset as CliArgs['preset'],
  };
}

export function toCliArgsFromAction(options: unknown, command?: Command): CliArgs {
  if (command !== undefined) {
    return toCliArgs(command.opts() as Record<string, unknown>);
  }

  if (typeof options === 'object' && options !== null && 'opts' in options && typeof (options as Command).opts === 'function') {
    return toCliArgs((options as Command).opts() as Record<string, unknown>);
  }

  return toCliArgs((options ?? {}) as Record<string, unknown>);
}
