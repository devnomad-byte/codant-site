# 终端使用指南

终端界面用于交互式对话、查看改动和处理审批。需要独立跟踪一项工作时，可以提交蚁群任务，再通过任务 ID 查回进度、证据与结果。

## 启动与继续会话 {#start}

在项目目录的交互式 ANSI/VT 终端中运行 `codant`。若本地后台尚未运行，终端界面会尝试启动它。可用 `codant -c` 或 `codant resume` 恢复最近的会话，也可在界面内用 `/sessions` 浏览已保存会话。需要跳过启动动画时，使用 `codant --no-animation`。需要 ASCII 图案和英文设置、会话及审批控件时，使用 `codant --ascii`。

`/help` 显示当前构建支持的交互命令。命令行参数可用 `codant --help` 查看。 [CLI 入口与帮助 `main`](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/index.ts) · [终端后台启动 `bootstrapDaemon`](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/daemon-bootstrap.ts)

## 提交任务并核对结果 {#tasks}

用自然语言在当前会话中提问。对于需要明确目标、范围或验收要求的工作，使用 `/task` 提交给已启用调度的后台。任务描述可以多行。

先将工作区操作切换为只读。下面每个命令在 Codant 中单独提交。

```text
/mode plan
```

计划模式生效后，提交调查任务。

```text
/task 找出导入流程在哪里处理文件编码，列出相关文件、调用顺序和测试。
```

收到任务回执后，查看进度。

```text
/ants
```

打开 `/ants` 可查看蚁群与活动任务，`/ants <任务 ID>` 可打开指定任务。请保存受理时返回的任务 ID。若只知道提交 UUID，用 `/ants --submission <UUID>` 查回原始提交。 [任务入口 `runSchedulerCommand`](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/scheduler-commands.ts) · [提交回执](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/daemon-submission.ts)

## 跟踪任务与协作 {#trace-task}

1. 在 `/ants` 主视图按 `m` 在蚁种和状态两种分组间切换。选中一只蚁并按 `Enter`，可查看其 ID、当前动作和最近活跃时间。按 `Esc` 返回主视图，再按 `Tab` 切到当前任务的信息素矩阵。选中任务后按 `i` 查看状态、认领者及五类信息素的有效浓度和条数。也可直接在矩阵中按 `Enter` 打开任务详情。 [蚁群面板与按键](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/swarm-panel.ts#L88-L117) · [矩阵导航](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/swarm-panel.ts#L221-L282)
2. 在任务详情中核对任务状态、父任务和执行尝试。按 `m` 查协作消息与回执，按 `l` 读该任务的计划与上下文，按 `h` 查执行历史，按 `w` 读文件成果。计划视图显示确认状态和实时观察状态。 [任务详情](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/task-view.ts#L355-L376) · [任务计划](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/task-view.ts#L124-L220) · [历史与文件快捷键](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/swarm-panel.ts#L194-L215)
3. 要查已离开当前工作集的任务，打开 `/ants history`。选中任务后按 `c` 查子任务树，按 `Enter` 读执行记录，按 `f` 查保留的文件成果。这些查询为只读。 [当前工作集的快照来源](https://github.com/devnomad-byte/codant/blob/HEAD/packages/api/src/swarm-hub.ts#L250-L286) · [持久任务目录的操作](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/task-history-view.ts#L100-L156) · [文件成果查询](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/task-change-browser.ts#L268-L287)

## 检查历史、证据与差异 {#review}

| 入口 | 查询对象 |
| --- | --- |
| `/ants history` | 持久任务树，可用 `--status` 和 `--query` 筛选。 |
| `/ants changes <任务 ID>` | 指定任务保留的文件成果。 |
| `/diff` | 当前工作区的差异。 |
| `codant task show <任务 ID>` | 任务详情。 |
| `codant task evidence <任务 ID>` | 分页读取任务保留的证据。 |

任务文件记录可通过 `codant task changes <任务 ID> --source delivered` 按成果来源筛选。如需读取其中某个条目的差异，用 `codant task change <任务 ID> <条目 ID> --part diff`。来源还包括 `writes` 和 `candidate`，分别对应记录的写入和候选改动。 [任务命令与分页](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/task.ts) · [文件成果筛选参数](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/task-change-args.ts)

## 运行期间继续输入 {#queue}

用 `/queue` 查看共享输入队列。输入下一条消息前，可用 `/queue mode <方式>` 选择发送方式。

| 方式 | 行为 |
| --- | --- |
| `queue` | 将消息排队，等当前工作让出执行机会。 |
| `steer` | 向界面当前显示的任务发送指导。 |
| `interrupt-send` | 请求停止界面当前显示的任务，再优先发送新消息。 |

发送进程若未确认受理，先按已显示的提交 UUID 或任务 ID 查回原请求。可以在命令行用 `codant task show --submission <UUID>` 查询。终端在无浮层且当前轮运行时，可用 `Esc` 请求中断。中断确认后，仍可用任务状态与差异检查已经执行的操作。 [发送方式 `useQueueMode`](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/queue-mode.ts) · [键盘处理](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/root-input.ts) · [原提交查询](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/task.ts)

## 从脚本运行 {#automation}

`codant exec` 执行一次提示词。`--mode plan` 适用于只读调查，`--json` 将标准输出组织为 JSONL 回执、限量事件及最终结果，诊断写入标准错误。脚本可以使用退出状态判断本次运行的结果。

```sh
codant exec --mode plan --json "说明当前仓库的启动入口和测试目录。"
```

在命令行提交蚁群任务时，使用 `codant hunt`。`--answer` 选择答案交付。对于涉及文件成果的任务，`--check <检查 ID>` 可选择已配置且受信任的检查。 [非交互 CLI 参数](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/index.ts) · [围猎命令参数](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/hunt-arguments.ts)

[使用指南总览](./overview) · [共享任务与信息素](../architecture/pheromone) · [本机 stdio 接入](../integration/stdio)
