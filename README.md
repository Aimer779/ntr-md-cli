# ntr-md-cli

[中文](./README.md) | [English](./README.en.md)


`ntr-md-cli` 是一个用于管理项目目录树中 `CLAUDE.md` 与 `AGENTS.md` 的 CLI 工具。

它面向两类典型场景：

- 人类开发者想批量整理仓库中的 AI 指令文件
- AI / 脚本想以无头模式扫描、规划并执行这些变更

当前支持三种模式：

- `replace`：把一种 md 迁移为另一种，并删除原文件
- `coexist`：如果目录里只有一种 md，则复制出另一种，原文件保留
- `reference`：在目标文件里写入 `read {source}` 这类显式引用内容

## Features

- 扫描项目中所有 `CLAUDE.md` / `AGENTS.md`
- 按目录生成统一操作计划
- 支持 `replace` / `coexist` / `reference`
- 支持交互式确认与无头 JSON 输出
- 支持初始化 `.ntr-md.json` 配置
- 支持 Git 风险提示与危险操作确认

## Install

### 方式 1：本地构建后直接运行

```bash
pnpm install
pnpm build
node dist/cli.js --help
```

### 方式 2：链接为全局命令

在仓库根目录执行：

```bash
pnpm install
pnpm build
npm link
```

然后就可以在任意目录使用：

```bash
ntr-md --version
```

## Quick Start

### 1. 为目标项目初始化配置

```bash
ntr-md init --dir "D:\code\my-app" --preset full
```

### 2. 先扫描项目现状

```bash
ntr-md scan --dir "D:\code\my-app"
```

### 3. 先 dry-run 预览

```bash
ntr-md run --dir "D:\code\my-app" --mode coexist --dry-run
```

### 4. 再正式执行

```bash
ntr-md run --dir "D:\code\my-app" --mode coexist
```

## Core Concepts

### Source / Target

工具总是基于 `source -> target` 的方向工作。

默认值：

- `source = CLAUDE.md`
- `target = AGENTS.md`

你也可以反过来指定：

```bash
ntr-md run --mode coexist --source AGENTS.md --target CLAUDE.md
```

### 三种模式

#### `replace`

用于迁移。

行为：

- 如果目录里只有 `source`，则创建 `target` 并删除 `source`
- 如果两者都存在且内容相同，则删除 `source`
- 如果两者都存在且内容不同，则视为危险操作，需要确认或 `--force`

示例：

```bash
ntr-md run --dir "D:\code\my-app" --mode replace --dry-run
ntr-md run --dir "D:\code\my-app" --mode replace --force
```

#### `coexist`

用于补齐另一类文件，不覆盖已有不同内容。

行为：

- 如果目录里只有 `source`，则创建 `target`
- 如果两者都存在且内容相同，则跳过
- 如果两者都存在但内容不同，则只提示冲突，不覆盖
- 原文件不会被删除

示例：

```bash
ntr-md run --dir "D:\code\my-app" --mode coexist --dry-run
ntr-md run --dir "D:\code\my-app" --mode coexist
```

#### `reference`

用于建立单一事实源。

行为：

- 如果目录里只有 `source`，则创建 `target`
- `target` 内容默认为 `read {source}`
- 如果要覆盖已有不同内容，则需要确认或 `--force`

示例：

```bash
ntr-md run --dir "D:\code\my-app" --mode reference --dry-run
ntr-md run --dir "D:\code\my-app" --mode reference --force
```

## Commands

## `ntr-md run`

完整管线：加载配置 → 安全检查 → 扫描 → 规划 → 确认 → 执行。

如果你直接运行：

```bash
ntr-md --mode coexist --dry-run
```

CLI 会自动把它当成：

```bash
ntr-md run --mode coexist --dry-run
```

常用参数：

- `--mode <mode>`：`replace | coexist | reference`
- `--source <type>`：`CLAUDE.md | AGENTS.md`
- `--target <type>`：`CLAUDE.md | AGENTS.md`
- `--dir <path>`：指定目标项目目录
- `--config <path>`：指定配置文件路径
- `--include <patterns...>`：限制扫描目录范围
- `--exclude <patterns...>`：排除目录范围
- `--dry-run`：只预览不写入
- `--force`：允许危险操作
- `--yes`：跳过普通确认
- `--interactive`：以交互方式选择运行配置
- `--no-git-check`：忽略 Git 仓库检查
- `--json`：输出结构化 JSON
- `--silent`：关闭普通文本日志

示例：

```bash
ntr-md run --dir "D:\code\my-app" --mode coexist --dry-run
ntr-md run --dir "D:\code\my-app" --mode replace --force
ntr-md run --dir "D:\code\my-app" --mode reference --json --yes --force
```

## `ntr-md scan`

只扫描，不改文件。

它会：

- 递归查找项目中的 `CLAUDE.md` 与 `AGENTS.md`
- 按目录聚合结果
- 判断同目录下两类文件是否同时存在
- 判断两类文件内容是否相同
- 给出 Git 相关风险提示

示例：

```bash
ntr-md scan --dir "D:\code\my-app"
ntr-md scan --dir "D:\code\my-app" --json
```

## `ntr-md init`

初始化 `.ntr-md.json` 配置文件。

支持 preset：

- `minimal`
- `standard`
- `full`

示例：

```bash
ntr-md init --dir "D:\code\my-app" --preset standard
ntr-md init --dir "D:\code\my-app" --preset full
ntr-md init --dir "D:\code\my-app" --preset full --force
```

`full` preset 会尽量探测项目根目录已有的 `CLAUDE.md` 或 `AGENTS.md`，把它作为模板路径写进配置。

## Interactive vs Headless

### 交互式使用

如果你希望手动选择模式、源文件、目标文件，并逐步确认：

```bash
ntr-md run --dir "D:\code\my-app" --interactive
```

交互模式会提示：

- 选择 `replace` / `coexist` / `reference`
- 选择 `source` / `target`
- 先展示详细计划预览
- 是否继续执行风险操作

如果你只是想预览，可以显式传入：

```bash
ntr-md run --dir "D:\code\my-app" --interactive --dry-run
```

### 无头使用

如果你希望给脚本或 AI 调用：

```bash
ntr-md scan --dir "D:\code\my-app" --json
ntr-md run --dir "D:\code\my-app" --mode coexist --json --yes
ntr-md run --dir "D:\code\my-app" --mode replace --json --yes --force
```

推荐约定：

- 用 `--json` 获取稳定输出
- 用 `--yes` 跳过普通确认
- 涉及危险操作时再加 `--force`

## Git Safety

默认会检查目标目录是否位于 Git 仓库中。

行为：

- `scan`：如果不在 Git 仓库中，会给出 warning，但仍继续扫描
- `run`：
  - 交互模式下会提示风险，并允许你继续
  - 无头模式下默认报错退出

如果你确认要忽略这个风险：

```bash
ntr-md run --dir "D:\code\my-app" --mode coexist --no-git-check
```

## Configuration

配置文件名默认是 `.ntr-md.json`。

一个典型示例：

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

优先级：

```text
CLI 参数 > .ntr-md.json > 默认值
```

## JSON Output

### `scan --json`

示例：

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

示例：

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

错误时：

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

安装依赖：

```bash
pnpm install
```

类型检查：

```bash
pnpm typecheck
```

运行测试：

```bash
pnpm test
```

构建：

```bash
pnpm build
```

## Current Limitations

当前版本有意保持简单：

- 不做双向内容合并
- `coexist` 不会自动同步已有不同内容
- 不做跨目录事务回滚
- `reference` 目前只支持 `read {source}` 这类字符串模板
- 尚未发布到公共 npm 仓库

## License

MIT

