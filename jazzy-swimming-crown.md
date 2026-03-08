# ntr-md-cli 实施计划（v2）

## Context

需要从零构建一个名为 `ntr-md-cli` 的 CLI 工具，用于管理项目中各级目录的 `CLAUDE.md` 和 `AGENTS.md` 文件。

这个工具不是简单的“文件复制器”，而是一个针对仓库内 AI 指令文件的治理工具，目标是支持以下三类场景：

- 生态迁移：将一套指令文件体系迁移到另一套
- 兼容过渡：两套文件并存，避免不同工具读取不到说明
- 单一事实源：只维护一份真实内容，另一份以引用形式存在

项目当前状态：空 Git 仓库，无任何文件。技术栈：TypeScript + Node.js，包管理器为 `pnpm`。

## Goals

### In Scope

- 扫描目录树中的 `CLAUDE.md` / `AGENTS.md`
- 生成可预览、可审查的操作计划
- 按规则执行 `replace` / `coexist` / `reference`
- 提供交互式与无头两种运行方式
- 提供稳定的错误码与 JSON 输出，便于脚本或 AI 调用

### Out of Scope（v1 不做）

- 双向内容合并
- 自动理解并改写 Markdown 语义
- Git 提交、自动备份到分支、复杂回滚事务
- 文件监听或长期守护进程
- 复杂模板语言

## Design Principles

- 先计划后执行：所有真实写入都应先经过 planner
- 默认保守：有覆盖风险时默认停止，除非显式确认
- 单向同步：所有模式都以 `source -> target` 为唯一方向
- 输出可机读：核心命令都支持 `--json`
- 最小惊讶：交互与无头模式行为必须可预测

## 技术选型

| 用途 | 库 | 说明 |
|------|-----|------|
| CLI 解析 | `commander` ^13 | 成熟稳定，subcommand 模型清晰 |
| 交互提示 | `@inquirer/prompts` ^7 | 按需引入 `select` / `confirm` |
| 终端颜色 | `picocolors` ^1 | 零依赖，体积小 |
| 文件扫描 | `fast-glob` ^3 | 高性能 glob，支持 ignore |
| 配置验证 | `zod` ^3.24 | TypeScript-first schema 验证 |
| Spinner | `ora` ^8 | 命令执行时展示进度 |
| 构建 | `tsup` ^8 | 基于 esbuild，配置简洁 |
| 测试 | `vitest` ^3 | TypeScript 原生集成 |

## 目录结构

```text
ntr-md-cli/
├── src/
│   ├── cli/
│   │   ├── index.ts              # CLI 入口，注册命令
│   │   ├── commands/
│   │   │   ├── run.ts            # 主命令：执行规划 / 预览 / 写入
│   │   │   ├── init.ts           # 初始化配置文件
│   │   │   └── scan.ts           # 扫描并输出报告
│   │   ├── interactive.ts        # 交互模式流程
│   │   └── options.ts            # CLI options 定义
│   ├── core/
│   │   ├── scanner.ts            # 文件扫描引擎
│   │   ├── planner.ts            # 生成操作计划与风险标记
│   │   ├── executor.ts           # 执行已确认的操作计划
│   │   ├── safety.ts             # 安全规则检查
│   │   └── template.ts           # 模板与引用内容生成
│   ├── config/
│   │   ├── schema.ts             # Zod schema
│   │   ├── loader.ts             # 配置加载与合并
│   │   └── defaults.ts           # 默认配置
│   ├── errors/
│   │   ├── codes.ts              # 错误码枚举与消息映射
│   │   ├── AppError.ts           # 自定义错误类
│   │   └── handler.ts            # 全局错误处理
│   ├── types/
│   │   ├── common.ts             # MdFileType, OperationMode, RiskLevel
│   │   ├── config.ts             # CliArgs, UserConfig, ResolvedConfig
│   │   └── operations.ts         # ScanResult, PlannedAction, ExecutionResult
│   ├── utils/
│   │   ├── fs.ts                 # 文件读写与原子写入封装
│   │   ├── git.ts                # Git 检测
│   │   ├── logger.ts             # 日志输出
│   │   └── path.ts               # 路径工具
│   └── index.ts                  # 程序化 API（仅暴露稳定能力）
├── tests/
│   ├── unit/
│   ├── integration/
│   └── fixtures/
├── package.json
├── tsconfig.json
├── tsup.config.ts
├── vitest.config.ts
└── .gitignore
```

## CLI 命令设计

### `ntr-md run`

默认命令，负责完整管线：加载配置 → 扫描 → 规划 → 确认 → 执行。

```text
ntr-md run [options]
  -m, --mode <mode>           操作模式: replace | coexist | reference
  -s, --source <type>         源文件类型: CLAUDE.md | AGENTS.md
  -t, --target <type>         目标文件类型: CLAUDE.md | AGENTS.md
  -d, --dir <path>            工作目录 (默认: cwd)
  -c, --config <path>         配置文件路径 (默认: .ntr-md.json)
  --include <patterns...>     包含目录 glob
  --exclude <patterns...>     排除目录 glob
  --template <path>           模板文件路径
  --dry-run                   仅输出操作计划，不写入
  --force                     允许执行 danger 操作
  --yes                       跳过交互确认，直接执行非 danger 操作
  --interactive               即使参数齐全，也强制进入交互模式
  --no-git-check              不校验 .git 根目录存在
  --silent                    静默模式
  --json                      输出稳定 JSON 结果
```

约束：

- `source` 与 `target` 必须不同
- 未显式指定时，默认 `source=CLAUDE.md`，`target=AGENTS.md`
- `--force` 仅允许绕过 `danger` 级覆盖确认，不绕过参数校验
- `--yes` 不等于 `--force`

### `ntr-md init`

初始化 `.ntr-md.json`，支持：

```text
ntr-md init [--preset minimal|standard|full] [--force]
```

规则：

- 默认不覆盖已存在配置
- `--force` 允许覆盖配置文件

### `ntr-md scan`

只扫描，不写盘：

```text
ntr-md scan [options]
```

输出：

- 人类可读摘要
- `--json` 时输出稳定结构化结果

## 运行模式判定

### Headless 模式

满足以下任一条件时进入 Headless：

- 显式传入 `--yes`
- 显式传入 `--json`
- `stdin` 非 TTY

### Interactive 模式

满足以下全部条件时进入 Interactive：

- `stdin` 为 TTY
- 未传入 `--yes`
- 未传入 `--json`

### 说明

- 参数齐全不自动切 Headless；避免“用户在终端里执行却意外跳过确认”
- `--interactive` 仅作为显式兜底开关

## 配置文件 `.ntr-md.json`

```json
{
  "mode": "coexist",
  "source": "CLAUDE.md",
  "target": "AGENTS.md",
  "include": [".", "packages/*", "apps/*"],
  "exclude": ["**/node_modules/**", "**/.git/**", "**/dist/**", "**/build/**"],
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

配置优先级：

```text
CLI 参数 > .ntr-md.json > 默认值
```

约束：

- `reference.format` 的唯一合法占位符为 `{source}`
- `include` / `exclude` 基于工作目录解析
- `template.root` / `template.sub` 为可选能力，仅在需要生成新内容时使用

## 核心概念

### Source of Truth

所有模式都以 `source` 文件为事实来源。

- `replace`: 用 `source` 内容创建或覆盖 `target`，然后删除 `source`
- `coexist`: 用 `source` 内容创建或覆盖 `target`，保留 `source`
- `reference`: 创建或覆盖 `target` 为引用内容，保留 `source`

### 风险等级

- `safe`: 无覆盖风险，可直接执行
- `warning`: 非破坏性但可能引发关注，应提示用户
- `danger`: 涉及覆盖已有不同内容或删除文件，必须确认；Headless 下需 `--force`

## 三种操作模式逻辑

### Replace

语义：生态迁移。

- 如果目录中仅有 `source`：创建 `target`（内容复制自 `source`），随后删除 `source`
- 如果目录中 `source` 与 `target` 都存在且内容相同：删除 `source`，保留 `target`
- 如果目录中 `target` 已存在且内容不同：标记 `danger`，默认停止，需 `--force`
- 如果目录中仅有 `target`：不做任何修改

### Coexist

语义：兼容过渡，补齐缺失的另一类文件，保留原文件，不做已有文件覆盖。

- 如果目录中仅有 `source`：创建 `target`，内容复制自 `source`
- 如果目录中 `source` 与 `target` 都存在且内容相同：不做任何修改
- 如果目录中 `source` 与 `target` 都存在且内容不同：不做任何修改，标记 `warning`
- 如果目录中仅有 `target`：不做任何修改

说明：`coexist` 不是双向合并，也不是同步模式；它只负责在“另一类文件缺失”时补齐副本。

### Reference

语义：建立单一事实源。

- 如果目录中仅有 `source`：创建 `target`，内容为 `reference.format`
- 如果目录中 `target` 已存在且内容已等于期望引用内容：不做任何修改
- 如果目录中 `target` 已存在但内容不同：标记 `danger`，默认停止，需 `--force`
- 如果目录中仅有 `target`：不做任何修改

## 目录状态决策表

记号：

- `S`：存在 `source`
- `T`：存在 `target`
- `=`：两者内容相同
- `≠`：两者内容不同

| 状态 | replace | coexist | reference |
|------|---------|---------|-----------|
| 仅 `S` | 创建 `T`，删 `S`，`danger` | 创建 `T`，`safe` | 创建引用型 `T`，`safe` |
| 仅 `T` | 跳过 | 跳过 | 跳过 |
| `S` + `T` 且 `=` | 删 `S`，`danger` | 跳过 | 若 `T` 非引用内容则 `danger` 覆盖，否则跳过 |
| `S` + `T` 且 `≠` | 覆盖 `T` + 删 `S`，`danger` | 跳过并提示冲突，`warning` | 覆盖 `T` 为引用内容，`danger` |
| 都不存在 | 跳过 | 跳过 | 跳过 |

补充规则：

- `replace` 中所有删除动作都视为 `danger`
- `coexist` 中不删除文件，也不覆盖已有不同内容；冲突场景仅提示 `warning`
- `reference` 中只要需要覆盖现有非引用内容，一律为 `danger`

## 安全策略

### Git 检测

- 默认要求工作目录位于 Git 仓库内
- 若未检测到 `.git`：提示用户/AI 当前目录缺少 Git 管理，建议先初始化或补充配置
- Interactive 模式下：将其视为风险提示，允许用户确认后继续执行
- Headless 模式下：默认返回 `GIT_NOT_DETECTED` 并退出；使用 `--no-git-check` 或配置 `safety.requireGit=false` 可显式忽略并继续

### 写入策略

- 所有写入采用“先写临时文件，再原子替换”的方式
- 单个目录的动作按顺序执行
- 不实现跨目录事务回滚

### 失败语义

- 单个动作失败时记录失败项，继续执行其他目录
- 若至少一项失败，则整体结果为 `PARTIAL_FAILURE`
- 若用户拒绝确认、未忽略 `.git` 风险，或未提供 `--force` 导致中止，则返回 `OPERATION_ABORTED`

## 错误码体系

| 范围 | 类别 | 进程退出码 | 示例 |
|------|------|------------|------|
| 1xx | 通用错误 | 1 | `INVALID_ARGUMENT`, `MISSING_REQUIRED_OPTION` |
| 2xx | 配置错误 | 2 | `CONFIG_NOT_FOUND`, `CONFIG_VALIDATION_ERROR` |
| 3xx | 文件系统错误 | 3 | `DIR_NOT_FOUND`, `FILE_WRITE_ERROR`, `TEMPLATE_NOT_FOUND` |
| 4xx | 安全检查错误 | 4 | `GIT_NOT_DETECTED`, `OVERWRITE_CONFLICT` |
| 5xx | 执行错误 | 5 | `NO_FILES_FOUND`, `PARTIAL_FAILURE`, `OPERATION_ABORTED` |

约束：

- JSON 输出中同时给出 `error.code` 与 `error.exitCode`
- 非 JSON 模式下仍按进程退出码退出

## JSON 输出约定

### `scan --json`

```json
{
  "ok": true,
  "command": "scan",
  "cwd": "/abs/path",
  "summary": {
    "directoriesScanned": 12,
    "sourceCount": 5,
    "targetCount": 3,
    "bothCount": 2
  },
  "items": [
    {
      "dir": "packages/a",
      "sourceExists": true,
      "targetExists": false,
      "sameContent": false
    }
  ]
}
```

### `run --json`

```json
{
  "ok": true,
  "command": "run",
  "mode": "coexist",
  "dryRun": false,
  "summary": {
    "planned": 8,
    "executed": 7,
    "skipped": 1,
    "failed": 0,
    "warnings": 2,
    "dangers": 0
  },
  "actions": [
    {
      "dir": "packages/a",
      "type": "writeTarget",
      "risk": "warning",
      "status": "success"
    }
  ],
  "error": null
}
```

失败时：

```json
{
  "ok": false,
  "command": "run",
  "error": {
    "code": "GIT_NOT_DETECTED",
    "exitCode": 4,
    "message": "Current directory is not inside a Git repository"
  }
}
```

## 执行流程

```text
解析 CLI
→ 判断 Interactive / Headless
→ 加载并校验配置
→ 执行安全检查（工作目录、Git、source/target 合法性）
→ 扫描文件并按目录归类
→ 生成操作计划并标记风险等级
→ 输出预览（dry-run 或确认前摘要）
→ 如需确认则交互确认 / Headless 校验 --force
→ 执行计划（逐项收集结果）
→ 输出汇总（文本或 JSON）
→ 设置进程退出码
```

## 实施步骤

### Phase 1: MVP（先做可用版本）

#### Step 1: 项目脚手架

- `pnpm init`
- 配置 `package.json`（`name`、`bin`、`type: module`、scripts）
- 创建 `tsconfig.json`、`tsup.config.ts`、`vitest.config.ts`、`.gitignore`
- 安装依赖并搭建最小目录结构

#### Step 2: 类型、错误与配置

- 定义 `MdFileType`、`OperationMode`、`RiskLevel`
- 定义 `CliArgs`、`UserConfig`、`ResolvedConfig`
- 定义 `ScanResult`、`PlannedAction`、`ExecutionResult`
- 定义错误码、退出码映射与全局错误处理
- 实现配置默认值、schema 校验与配置合并

#### Step 3: 扫描与规划

- 实现 `scanner.ts`：按目录收集 `source` / `target`
- 实现 `planner.ts`：根据模式生成动作与风险等级
- 实现 `scan` 命令与 `run --dry-run`

#### Step 4: 执行与安全

- 实现 Git 检测与安全检查
- 实现文件原子写入、删除与结果收集
- 实现 `run` 的真实执行路径

#### Step 5: 基础测试

- 为 `config`、`scanner`、`planner`、`executor`、`safety` 编写单元测试
- 为 `scan` 与 `run --dry-run` 编写集成测试

### Phase 2: 易用性增强

#### Step 6: 交互式体验

- 实现 `interactive.ts`
- 在 TTY 下提供模式选择、风险确认、结果摘要

#### Step 7: `init` 与模板能力

- 实现 `init` 命令
- 提供 `minimal` / `standard` / `full` preset
- 实现 `template.root` / `template.sub`

#### Step 8: 程序化 API

- 仅暴露稳定能力：`scanProject`、`planOperations`、`executePlan`
- 不暴露 CLI 专属对象与交互逻辑

## 测试策略

### 单元测试

- 配置校验与合并
- 扫描结果是否正确归组
- 三种模式下 planner 是否生成正确动作
- 风险等级是否符合决策表
- executor 对写入、删除、部分失败的处理

### 集成测试

- `ntr-md scan --json`
- `ntr-md run --mode replace --dry-run --json`
- `ntr-md run --mode coexist --yes`
- `ntr-md run --mode reference --force --json`

### 关键测试夹具

- 仅有 `CLAUDE.md` 的目录
- 仅有 `AGENTS.md` 的目录
- 两者同时存在且内容相同
- 两者同时存在且内容不同
- 不在 Git 仓库中的目录

## 验证方式

1. `pnpm build` 编译通过
2. `pnpm test` 测试通过
3. 手动验证以下场景：
   - `ntr-md scan` 正确输出扫描摘要
   - `ntr-md scan --json` 输出符合约定 schema
   - `ntr-md run --mode replace --dry-run` 只生成计划，不写入文件
   - `ntr-md run --mode coexist --yes` 在无冲突情况下直接执行
   - `ntr-md run --mode reference --force --json` 在覆盖目标内容时返回稳定结果
   - 在非 Git 目录下运行时，Interactive 模式先给出风险提示，允许用户确认后继续
   - 在非 Git 目录下运行时，Headless 模式默认报 `GIT_NOT_DETECTED`
   - 使用 `--no-git-check` 后可跳过 Git 检测

## 交付标准

满足以下条件即可认为 v1 可交付：

- 三种模式均可在 fixtures 中稳定运行
- `scan`、`run --dry-run`、`run` 均支持文本输出与 JSON 输出
- 覆盖风险与删除风险均有一致的确认逻辑
- 失败时返回正确退出码
- README 可根据本计划直接补写，不需要再重新设计行为语义
