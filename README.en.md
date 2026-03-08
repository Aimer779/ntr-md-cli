# ntr-md-cli

[中文](./README.md) | [English](./README.en.md)

`ntr-md-cli` is a CLI for managing `CLAUDE.md` and `AGENTS.md` files across a project directory tree.

It is designed for two common use cases:

- Developers who want to batch organize AI instruction files in a repository
- AI agents or scripts that need to scan, plan, and apply changes in headless mode

The current version supports three modes:

- `replace`: migrate one md type into the other and delete the original file
- `coexist`: create the missing counterpart file when only one md exists, while keeping the original
- `reference`: write explicit reference content such as `read {source}` into the target file

## Features

- Scan all `CLAUDE.md` / `AGENTS.md` files in a project
- Generate a unified plan by directory
- Support `replace`, `coexist`, and `reference`
- Support interactive confirmation and headless JSON output
- Initialize `.ntr-md.json` configuration files
- Provide Git safety warnings and dangerous-operation confirmation

## Install

### Option 1: Build locally and run directly

```bash
pnpm install
pnpm build
node dist/cli.js --help
```

### Option 2: Link as a global command

From the repository root:

```bash
pnpm install
pnpm build
npm link
```

Then use it anywhere:

```bash
ntr-md --version
```

## Quick Start

### 1. Initialize config for a target project

```bash
ntr-md init --dir "D:\code\my-app" --preset full
```

### 2. Scan the current state of the project

```bash
ntr-md scan --dir "D:\code\my-app"
```

### 3. Preview with dry-run first

```bash
ntr-md run --dir "D:\code\my-app" --mode coexist --dry-run
```

### 4. Execute for real

```bash
ntr-md run --dir "D:\code\my-app" --mode coexist
```

## Core Concepts

### Source / Target

The tool always works in a `source -> target` direction.

Default values:

- `source = CLAUDE.md`
- `target = AGENTS.md`

You can reverse the direction if needed:

```bash
ntr-md run --mode coexist --source AGENTS.md --target CLAUDE.md
```

### Modes

#### `replace`

Used for migration.

Behavior:

- If a directory only has `source`, create `target` and delete `source`
- If both files exist and have identical content, delete `source`
- If both files exist and differ, it is treated as a dangerous operation and requires confirmation or `--force`

Examples:

```bash
ntr-md run --dir "D:\code\my-app" --mode replace --dry-run
ntr-md run --dir "D:\code\my-app" --mode replace --force
```

#### `coexist`

Used to fill in the missing counterpart file without overwriting existing conflicts.

Behavior:

- If a directory only has `source`, create `target`
- If both files exist and are identical, skip
- If both files exist but differ, only warn and do not overwrite
- The original file is never deleted

Examples:

```bash
ntr-md run --dir "D:\code\my-app" --mode coexist --dry-run
ntr-md run --dir "D:\code\my-app" --mode coexist
```

#### `reference`

Used to establish a single source of truth.

Behavior:

- If a directory only has `source`, create `target`
- The default target content is `read {source}`
- Overwriting existing different target content requires confirmation or `--force`

Examples:

```bash
ntr-md run --dir "D:\code\my-app" --mode reference --dry-run
ntr-md run --dir "D:\code\my-app" --mode reference --force
```

## Commands

## `ntr-md run`

Full pipeline: load config -> safety checks -> scan -> plan -> confirm -> execute.

If you run:

```bash
ntr-md --mode coexist --dry-run
```

The CLI automatically treats it as:

```bash
ntr-md run --mode coexist --dry-run
```

Common options:

- `--mode <mode>`: `replace | coexist | reference`
- `--source <type>`: `CLAUDE.md | AGENTS.md`
- `--target <type>`: `CLAUDE.md | AGENTS.md`
- `--dir <path>`: target project directory
- `--config <path>`: config file path
- `--include <patterns...>`: limit scan scope
- `--exclude <patterns...>`: exclude directories
- `--dry-run`: preview without writing
- `--force`: allow dangerous operations
- `--yes`: skip normal confirmation
- `--interactive`: choose config interactively
- `--no-git-check`: ignore Git repository checks
- `--json`: output structured JSON
- `--silent`: suppress normal text logs

Examples:

```bash
ntr-md run --dir "D:\code\my-app" --mode coexist --dry-run
ntr-md run --dir "D:\code\my-app" --mode replace --force
ntr-md run --dir "D:\code\my-app" --mode reference --json --yes --force
```

## `ntr-md scan`

Scan only. No file changes are made.

It will:

- Recursively find `CLAUDE.md` and `AGENTS.md`
- Group results by directory
- Check whether both file types exist in the same directory
- Check whether their contents are identical
- Report Git-related safety warnings

Examples:

```bash
ntr-md scan --dir "D:\code\my-app"
ntr-md scan --dir "D:\code\my-app" --json
```

## `ntr-md init`

Initialize a `.ntr-md.json` config file.

Supported presets:

- `minimal`
- `standard`
- `full`

Examples:

```bash
ntr-md init --dir "D:\code\my-app" --preset standard
ntr-md init --dir "D:\code\my-app" --preset full
ntr-md init --dir "D:\code\my-app" --preset full --force
```

The `full` preset tries to detect an existing root-level `CLAUDE.md` or `AGENTS.md` and write it into the config as the template path.

## Interactive vs Headless

### Interactive usage

If you want to choose mode, source, target, and confirm step by step:

```bash
ntr-md run --dir "D:\code\my-app" --interactive
```

Interactive mode will:

- let you choose `replace`, `coexist`, or `reference`
- let you choose `source` and `target`
- show a detailed plan preview first
- ask whether to continue with execution

If you only want a preview, run:

```bash
ntr-md run --dir "D:\code\my-app" --interactive --dry-run
```

### Headless usage

If you want to use it from scripts or AI:

```bash
ntr-md scan --dir "D:\code\my-app" --json
ntr-md run --dir "D:\code\my-app" --mode coexist --json --yes
ntr-md run --dir "D:\code\my-app" --mode replace --json --yes --force
```

Recommended conventions:

- use `--json` for stable output
- use `--yes` to skip normal confirmation
- add `--force` only for dangerous operations

## Git Safety

By default, the tool checks whether the target directory is inside a Git repository.

Behavior:

- `scan`: if the directory is not inside a Git repo, it warns but still scans
- `run`:
  - interactive mode warns and lets you continue
  - headless mode fails by default

If you want to explicitly ignore this risk:

```bash
ntr-md run --dir "D:\code\my-app" --mode coexist --no-git-check
```

## Configuration

The default config file name is `.ntr-md.json`.

A typical example:

```json
{
  "mode": "coexist",
  "source": "CLAUDE.md",
  "target": "AGENTS.md",
  "include": ["."],
  "exclude": [
    "**/node_modules/**",
    "**/.git/**",
    "**/dist/**",
    "**/build/**"
  ],
  "template": {
    "root": "./CLAUDE.md",
    "sub": null
  },
  "reference": {
    "format": "read {source}"
  },
  "safety": {
    "requireGit": true
  }
}
```

Priority:

```text
CLI args > .ntr-md.json > defaults
```

## JSON Output

### `scan --json`

Example:

```json
{
  "ok": true,
  "command": "scan",
  "cwd": "D:\\code\\my-app",
  "summary": {
    "directoriesScanned": 3,
    "sourceCount": 2,
    "targetCount": 1,
    "bothCount": 1
  },
  "items": [
    {
      "dir": "packages/a",
      "sourceExists": true,
      "targetExists": false,
      "sameContent": false
    }
  ],
  "warnings": []
}
```

### `run --json`

Example:

```json
{
  "ok": true,
  "command": "run",
  "mode": "coexist",
  "dryRun": false,
  "summary": {
    "planned": 1,
    "executed": 1,
    "skipped": 0,
    "failed": 0,
    "warnings": 0,
    "dangers": 0
  },
  "actions": [
    {
      "dir": "packages/a",
      "type": "writeTarget",
      "risk": "safe",
      "status": "success",
      "path": "D:\\code\\my-app\\packages\\a\\AGENTS.md",
      "message": "Copy source content into missing target."
    }
  ],
  "warnings": []
}
```

On error:

```json
{
  "ok": false,
  "error": {
    "code": "GIT_NOT_DETECTED",
    "exitCode": 4,
    "message": "Current directory is not inside a Git repository. Consider initializing Git or continue with explicit confirmation."
  }
}
```

## Development

Install dependencies:

```bash
pnpm install
```

Type-check:

```bash
pnpm typecheck
```

Run tests:

```bash
pnpm test
```

Build:

```bash
pnpm build
```

## Current Limitations

This version intentionally stays simple:

- no two-way content merging
- `coexist` does not auto-sync existing different files
- no cross-directory transactional rollback
- `reference` currently supports only simple string templates like `read {source}`
- not yet published to the public npm registry

## License

MIT
