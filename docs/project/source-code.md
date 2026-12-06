# Codant 源码导读

这篇导读从两条路径读 Codant。第一条跟着 `codant hunt` 看任务如何从命令行进入后台，经过执行、验证和结果读取。第二条看终端与 VS Code 如何呈现同一后台的任务状态和改动。

下文的路径从产品仓库根目录算起，描述当前开发树。打开源码后，可以搜索列出的类、函数或方法名。核对某个安装版时，先运行 `codant --version`，再对照相应的源码提交。接入程序可以通过 `daemon/initialize` 的回执确定当前连接支持的能力。[产品仓库](https://github.com/devnomad-byte/codant) · [初始化回执](../reference/initialize#response)

## 先找对应的包 {#packages}

| 要找的实现 | 源码入口 |
| --- | --- |
| 任务卡、信息素、认领与完成规则 | `packages/core/src/bus/bus.ts` 的 `PheromoneBus`，以及 `packages/core/src/ant/scheduler.ts` 的 `schedule`。 |
| 后台连接、RPC 与任务执行 | `packages/api/src/connection.ts` 的方法分派，以及 `packages/api/src/scout-task-executor.ts` 的 `ScoutTaskExecutor.submitHunt`。 |
| 命令解析与终端界面 | `packages/cli/src/index.ts` 是 CLI 命令入口，`packages/cli/src/tui/root.tsx` 连接 TUI 根组件与调度命令。 |
| TypeScript 接入封装 | `packages/sdk/src/index.ts` 和 `packages/ui/src/index.ts` 都从 `@codant/api` 导出客户端能力。请求与回执的定义可以沿客户端的导入找到。[SDK 接入指南](../integration/sdk) |
| VS Code 扩展与面板 | `packages/vscode/src/extension.ts` 注册面板，`bridge-client.ts` 管理桥连接，`panel-inspect-controller.ts` 处理面板中的任务状态与工作区差异。 |

## 跟一次 `codant hunt` {#hunt-lifecycle}

1. **从命令进入本机后台。** `packages/cli/src/index.ts` 的 `hunt` 分支解析参数，确认后台可用，再调用 `runRealHunt`。接着看 `packages/api/src/hunt.ts` 的 `runHunt`。它连接本机运行时端点，通过 `daemon/initialize` 协商能力，先订阅总线事件，再发送 `task/submit`。调用方用提交回执上的 `taskId` 和 `rootTaskId` 关联事件。[事件接口](../reference/events)
2. **接受提交并建卡。** `packages/api/src/hunt-submit-rpc.ts` 的 `TaskSubmissionRequests.handle` 检查当前连接和提交参数，交给 `scout-task-executor.ts` 的 `ScoutTaskExecutor.submitHunt`。执行器校验项目目录，确定本次任务的计划与执行条件，在信息素总线提交根任务后启动围猎，返回任务和根任务标识。
3. **执行并验证候选结果。** `packages/api/src/scout-root-dispatch.ts` 连接根任务执行与成果交付。`scout-execution.ts` 的 `ScoutExecution.run` 在工作蚁运行后准备候选成果，按冻结的任务计划开展检查。只读回答检查工作区是否有变化，允许写入的任务还要经过相应的交付检查。写入完成状态前，`packages/core/src/bus/lease-commands.ts` 的 `stageCompletion` 确认验收属于最新认领代次，并检查依赖、活动租约和未解决告警。
4. **从任务记录确认结果。** 终端根据任务事件得知结束状态。对于 `--answer`，`packages/api/src/hunt-answer.ts` 的 `readHuntAnswer` 按任务标识、认领代次和成果摘要核对已接受的交付记录，再输出回答。任务已完成但读取未能确认回答时，`packages/api/src/chat.ts` 的 `runRealHunt` 会给出原任务的历史查询命令。[围猎使用指南](../guide/hunt)

要继续理解侦察、执行和验收为什么分开，以及分解后子任务如何交回结果，可以接着读[详细设计](../architecture/design)。

## 跟一次界面读取 {#read-side}

- **终端。** 从 `packages/cli/src/tui/scheduler-commands.ts` 的 `/ants` 分支进入。蚁群视图读取 `packages/api/src/swarm-hub.ts` 的 `SwarmHub.snapshot()` 获取当前工作集。`packages/cli/src/tui/task-history-browser.ts` 按任务记录组织父子卡片，单卡详情可以继续打开文件改动。脚本可以直接用 `codant task show` 和 `codant task evidence`，在 `packages/cli/src/task.ts` 中分别对应 `task/inspect` 和 `task/evidence`。[任务查询接口](../reference/tasks)
- **VS Code。** 扩展通过 `packages/vscode/src/bridge-client.ts` 的 IDE 桥连接后台。同目录的 `panel-inspect-controller.ts` 先请求 `swarm/snapshot`，再用快照序号发起 `swarm/subscribe`，收到状态变化时刷新面板。工作区差异走单独的 `WorkspaceDiffClient` 查询。接入自己的界面时，可以按当前工作集、持久历史和工作区差异分别选用接口。[VS Code 使用指南](../integration/vscode#trace-task)

## 改动时从哪里验证 {#tests}

| 改动 | 可先读的测试 |
| --- | --- |
| 修改围猎提交、终止或重连 | `packages/api/test/hunt-client.test.ts` 检查实际任务标题和工作目录如何提交。同目录的 `hunt-recovery.test.ts` 检查事件游标如何续接，以及已发送的取消请求如何避免在断线后再次发送。 |
| 修改子任务调度或完成条件 | `packages/api/test/parallel-hunt.test.ts` 覆盖并行子任务的工作树隔离、同文件互斥和级联取消。`packages/core/test/task-recovery.test.ts` 覆盖任务重启恢复。 |
| 修改终端或 VS Code 的任务视图 | `packages/api/test/swarm-hub-working-set.test.ts` 检查工作集与历史查询的边界。`packages/cli/test/tui/swarm-matrix-detail.test.tsx` 检查进入详情和文件改动后仍沿用原历史查询。`packages/vscode/test/panel-snapshot-publisher.test.ts` 检查面板快照发送与页面切换。 |

扩展客户端时，沿用既有的请求与回执校验。新增 RPC 时，对照 `packages/api/src/feature-protocol-registry.ts` 的 schema 注册，以及同目录 `connection.ts` 的能力回执和方法分派。再验证客户端遇到不支持该能力的后台时的行为。[从源码构建](../guide/quickstart#source-build)
