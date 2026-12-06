# 认识 Codant

Codant（码蚁）是一个个人开发的群智能体编码工具。首个预览版从 CLI 开始，在项目目录运行 `codant` 就能进入终端界面，提交任务并查看结果。Codant 自行设计了本机任务执行框架（agent harness）。后台接收任务、管理认领与执行权限，并记录候选改动、验收和交付结果。[源码导读](../project/source-code)

## 哪些问题适合交给蚁群 {#use-cases}

| 想做什么 | 怎么描述任务 | 你可以核对什么 |
| --- | --- | --- |
| 读懂陌生代码 | 找出文件导入的入口、调用链和现有测试，并列出文件位置。用 `plan` 模式开始。 | 调查记录、代码位置、测试入口。 |
| 修改跨文件行为 | 将导入和导出的默认编码改为 UTF-8，保留显式指定编码的行为。 | 子任务范围、汇集后的候选差异和选定检查。 |
| 接入自己的本机工具 | 先通过 stdio 完成握手，再根据连接声明的能力做只读查询。 | 初始化结果、请求 ID、逐行响应和可用的事件订阅。 |

可以从[终端任务与会话](./terminal)、[带可信检查的围猎指南](./hunt)和[stdio 接入](../integration/stdio)开始。源码入口为 `packages/api/src/scout-task-executor.ts` 和 `packages/api/src/protocol-initialization.ts`。

## 为什么把智能体分工 {#division-of-work}

同一个跨文件问题通常包含几类不同的工作。侦察蚁负责用只读工具缩小调查范围，工蚁负责在授权的范围内执行。需要验收候选改动时，兵蚁在独立模型上下文中审查差异。蚁后负责实例的生命周期，保育蚁在后台从已结束的任务和会话中提取可复用的记忆。运行时按任务类型和配置选择路径，一项任务可能只用到其中几个角色。[蚁种与工具](../architecture/castes) · [围猎执行与验收的源码入口](../project/source-code#hunt-lifecycle)

以修改默认编码为例。若任务拆成分别修改 `import-options.json` 和 `export-options.json` 的两个子任务，文件范围互不重叠，满足派工条件时可以并行。若两个子任务也都要改同一个测试文件，在先行任务保留该写入范围时，后一个会排队。任务卡记录目标与依赖，租约记录每张卡当前的认领者和代次。子任务交回成果后可以留下 `trail` 进展信号，最终完成仍由当前代次的验收证据和依赖状态决定。源码见 `packages/core/src/ant/scheduler.ts` 的 `schedule` 和 `packages/core/src/bus/lease-commands.ts` 的 `stageCompletion`。

实际运行时，用 `codant task show TASK_ID` 查看任务状态及已有的派工记录，用 `codant task evidence TASK_ID` 核对候选改动的审查和检查证据。模型会根据任务选择是否拆分，示例无需依赖固定的蚂蚁数量。[从一项改动读懂围猎](./hunt-walkthrough#inspect-evidence)

## 「去中心化」指什么 {#decentralization}

去中心化指任务协作方式。工蚁可以发起有边界的委派，任务记录、线索和结果留在总线上，可由其他角色继续使用。本机后台仍负责维护状态和执行约束，每个数据目录使用后台运行锁。终端和 IDE 从这个后台观察任务。源码入口为 `packages/core/src/bus/bus.ts` 的 `PheromoneBus` 和 `packages/api/src/daemon.ts` 的 `startDaemon`。

建议先沿[快速开始](./quickstart)跑一次只读任务，再打开[五种蚁种与分工](../architecture/castes)了解各角色的实际工具边界。[信息素总线与调度](../architecture/pheromone)解释信号怎么影响派工，[蚁群通信与项目记忆](../architecture/collaboration)解释怎么追踪定向消息和管理跨会话记忆。

## 版本与可用范围 {#versions}

| 使用方式 | 可用范围与入口 |
| --- | --- |
| `v0.0.1` 安装预览版 | Windows 10/11 x64 使用 MSI，Linux x64 使用压缩包。安装后从项目目录运行 `codant` 进入终端界面。 [安装预览版](./quickstart#install) |
| 从源码构建 | 仓库提供 Windows、Linux 和 macOS 的构建入口。可运行构建出的 CLI，并对照当前源码核对架构和接口行为。 [构建步骤](./quickstart#source-build) · [源码导读](../project/source-code) |
| 自建终端界面（TUI） | 用 `codant bridge` 经 stdio 向同一个本机后台发送 JSON-RPC 请求。 [stdio 接入](../integration/stdio#first-request) |
| 实验性 VS Code 扩展 | 使用本地 VSIX 和 `codant serve --ide` 连接本机后台。扩展清单要求 VS Code `^1.113.0`。 [VS Code 接入](../integration/vscode) |
| 独立官方 GUI | 待发布。 |

用 `codant --version` 确认当前运行的 CLI。开发接入时，以 `daemon/initialize` 回执中的 `serverVersion`、`protocolVersion` 和 `capabilities` 核对当前连接可用的接口。[初始化与能力协商](../reference/initialize#response)
