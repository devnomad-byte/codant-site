# 蚁群如何协作

Codant 在本机后台内运行蚁群。终端、SDK 和实验性的 VS Code 扩展通过同一套 API 访问后台。后端按数据目录取得运行锁，并维护一份共享的任务状态。这里的去中心化体现在协作方式：负责不同工作的智能体可以提出子任务、留下线索、交回成果，后续分工由这些共享记录和调度规则共同决定。

```text
终端 / SDK / VS Code 扩展
          │ JSON-RPC
          ▼
       本地后台
          │ 受理任务 · 推送事件
          ▼
任务看板 ── 任务卡 · 租约 · 信号 · 证据
          │
          ├─ 调度器检查容量、预算和写入范围
          ├─ 蚁后启动、取消和回收蚁个体
          ├─ 侦察蚁调查，工蚁执行和交接
          └─ 兵蚁审查，保育蚁整理记忆

候选差异 → 审查与检查 → 审批 → 交付
```

源码入口见 `packages/api/src/daemon.ts:254`、`packages/api/src/default-swarm.ts:107` 和 `packages/api/src/default-swarm.ts:295`。

## 为什么要让蚁群分工 {#design-motivation}

调查、修改、复核需要的上下文和权限各不相同。一项编码任务可以先由侦察蚁定位代码与测试，再把范围明确的改动交给工蚁。兵蚁审查工蚁交回的候选差异，报告会成为任务记录的一部分。保育蚁可以在任务结束后整理可复用的发现。

并行的前提是工作能够拆开。以统一 UTF‑8 默认值为例，导入、导出改动各写自己的文件时，可以分别派出工蚁。如果两处都要改同一个编码辅助文件，调度会让冲突的写任务排队。遇到这种情况，可以先让侦察蚁查清依赖，再由父任务重新划分范围。

委派参数和写范围检查见 `packages/core/src/ant/delegate.ts:134`、`packages/api/src/scout-subtasks.ts:447`。候选差异的独立审查见 `packages/api/src/scout-review.ts:133`。

## 去中心化协作如何运作 {#decentralized-coordination}

负责父任务的智能体可以提出子任务，写明目标、完成标准和文件范围。后台把子任务记在共享看板上，并加入父任务的依赖。子任务结束后，父卡可以收到结果记录和 `trail` 或 `doubt` 信号。后续派工会读取父卡的有效信号，结合容量、写入范围和预算，决定派发、排队或拒绝，并把决定记下来。

协作来自各角色提出的工作和交回的结果。对同一数据目录而言，任务状态、租约和派工决定由一个本地后台管理。认领时产生带世代的租约，运行时核对当前租约后才允许更新受保护的执行状态。信号让后续工作响应新发现，文件写入和成果验收分别受写入范围、审批及检查约束。

子卡登记见 `packages/core/src/bus/bus.ts:459`，结果反馈见 `packages/api/src/scout-subtask-finalization.ts:25`、`packages/api/src/scout-subtask-finalization.ts:68`，派工留痕见 `packages/api/src/scout-subtasks.ts:430`、`packages/api/src/scout-subtasks.ts:464`。租约和验收细节见[信息素总线与调度](./pheromone#task-cards-and-leases)和[执行、验收与交付](./execution)。

## 从蚁群优化理解信息素 {#aco-inspiration}

经典蚁群优化（Ant Colony Optimization，ACO）提供了一个理解间接协作的参照。以 Ant System 为例，多只人工蚂蚁按概率选择下一步，各自逐步构造候选解。质量较好的解会强化对应路径上的信息素，信息素也会随迭代挥发，从而影响后续搜索。参见 Dorigo、Maniezzo 和 Colorni 的 *Ant System: Optimization by a Colony of Cooperating Agents*（1996，DOI `10.1109/3477.484436`）。

在 Codant 中，信息素是挂在任务卡上的带类型信号。一次子任务成功可以留下 `trail`，在下一次派工时提高刺激值。失败留下的 `doubt` 会压低刺激值。运行时只累加未到期、未解决的信号，过期时整条信号退出有效浓度。调度器据此对已有子卡做确定性判断。刺激值达到对应蚁种和任务类型的响应阈值，并通过其他约束，子卡才会派发。

以原始刺激值计算为例，基线为 5，`trail` 的有效浓度每 10 点加 1 分，最多加 3 分，`doubt` 每 10 点减 1 分，结果最低为 1。子任务的排队等待时间还有机会提高最终用于派工的刺激值。

源码见 `packages/core/src/bus/views.ts:118`、`packages/core/src/ant/scheduler.ts:159`、`packages/core/src/ant/scheduler.ts:293` 和 `packages/api/src/scout-subtasks.ts:433`。 [了解信号和派工决策](./pheromone#dispatch-decision)

## 五种内置角色 {#built-in-roles}

| 蚁种 | 负责的工作 |
| --- | --- |
| 蚁后（Queen） | 注册新实例、处理取消、回收空闲实例。创建实例时检查蚁种容量和谱系深度。 |
| 侦察蚁（Scout） | 使用只读工具调查代码与测试，把相关位置和发现交回父任务。 |
| 工蚁（Worker） | 在工作区权限允许的范围内执行任务，可以提出有明确范围和验收要求的子任务。 |
| 兵蚁（Soldier） | 在独立模型上下文中审查差异，把发现转成结构化报告。 |
| 保育蚁（Nurse） | 从已结束的任务和会话中提取、合并可复用的记忆。 |

角色定义见 `packages/core/src/ant/caste.ts:53`。蚁后生命周期见 `packages/core/src/ant/queen.ts:80`，记忆任务调度见 `packages/api/src/scout-memory.ts:655`。 [查看各蚁种的工具与容量](./castes#roles-and-capacity)

## 行军蚁与围猎队形 {#army-ant-formation}

Codant 的协作设计受非洲行军蚁集体觅食的启发。觅食时，行军蚁可以沿信息素轨迹聚集，协同行动。官网的围猎动画借鉴这种队形，演示不同蚁种怎样分工。实际围猎由上表中的内置蚁种参与，使用 `codant hunt` 向后台提交任务。

东非两种行军蚁的猎物构成见 Schöning、Njagi 和 Kinuthia 的 *Prey spectra of two swarm-raiding army ant species in East Africa*（2008，DOI `10.1111/j.1469-7998.2007.00360.x`）。行军蚁集体觅食的演化见 Chandra、Gal 和 Kronauer 的 *Colony expansions underlie the evolution of army ant mass raiding*（2021，DOI `10.1073/pnas.2026534118`）。

调度记录里的「群猎面」与「纵队」对应并行上限。当父卡的 `alarm` 有效浓度低于 3 时，使用配置的并行上限。达到 3 时收紧到至多两个子任务，达到 7 时至多一个。浓度达到 12 时，调度器可以开启五分钟的熔断，暂停新派工。这样，同一组角色可以在工作范围清晰时并行，在告警上升时收紧派工，回到可逐项核对的节奏。

队形和阈值见 `packages/core/src/ant/scheduler.ts:169`、`packages/core/src/ant/scheduler.ts:275`。父卡告警的输入见 `packages/api/src/scout-subtasks.ts:430`，命令入口见 `packages/cli/src/index.ts:376`。

## 一次改动怎样从调查走到交付 {#walkthrough}

假设你的仓库有导入、导出两条命令。你希望默认编码统一为 UTF‑8，同时保留显式指定编码的行为。先在项目目录打开终端，按[快速开始](../guide/quickstart)配置模型和本地工具。如果已经配置了 ID 为 `import-export-tests` 的可信检查，可以选中它来验收这次文件改动。第一次配置检查可跟着[围猎操作指南](../guide/hunt#trusted-check)做一个 JSON 验收示例。

```sh
codant hunt --check import-export-tests "导入和导出默认使用 UTF-8，保留显式指定编码的行为"
```

### 1. 调查并确定范围 {#inspect}

后台创建记录目标的根任务卡，启动负责这项任务的工蚁。工蚁可以请侦察蚁定位导入、导出和现有测试，再把能够独立处理的工作委派出去。持有当前租约的父任务创建子卡时，运行时会把子卡加入父任务的依赖。

受理和委派见 `packages/api/src/scout-task-executor.ts:89`、`packages/core/src/ant/delegate.ts:134` 和 `packages/core/src/bus/bus.ts:459`。

### 2. 派工、认领和反馈 {#dispatch}

假设导入和导出各有自己的实现文件。两个只修改各自文件的兄弟子任务可以并行，前提是调度允许。若两个子任务都声明要写同一个编码辅助文件，工作区写入范围检查会阻止同时派发，冲突方留在队列里。调度也会检查容量、模型预算和响应阈值。

子任务认领时，系统登记 `intent` 和一份带负责人、世代、到期时间的租约。旧世代或已经到期的租约无法继续更新受保护的执行状态。子任务成功可在父任务上留下 `trail`，失败可留下 `doubt`，这两类信号会影响后续派工的刺激值。

调度和写入范围见 `packages/api/src/scout-subtasks.ts:415` 和 `packages/api/src/scout-subtasks.ts:499`。租约与状态写入见 `packages/core/src/bus/lease-commands.ts:44` 和 `packages/core/src/bus/lease-commands.ts:232`。结果反馈见 `packages/api/src/scout-subtask-finalization.ts:25` 和 `packages/core/src/ant/scheduler.ts:159`。

### 3. 核对候选改动并确认完成 {#verify}

文件成果先形成候选差异。兵蚁审查这份差异，后台对同一个候选执行选定检查，并记录审查报告和检查证据。审查无阻断项且检查通过时，后台会记录 `success` 信号。发布到工作区前，后台会请求本次发布的审批，再次核验候选。

调度按未到期、未解决的信号计算有效浓度。一个 `alarm` 到期后不再计入有效浓度，但任务仍会被未解决的告警拦住。完成还要求本世代的验收成立、依赖任务已经完成，以及活动执行与租约已收束。启动终端界面后，可以用 `/ants changes <任务 ID>` 查看任务记录的成果。

候选审查和发布见 `packages/api/src/scout-review.ts:133`、`packages/api/src/scout-review.ts:214` 和 `packages/api/src/scout-publication.ts:156`。信号和完成门见 `packages/core/src/bus/views.ts:118` 和 `packages/core/src/bus/lease-commands.ts:164`。

## 深入设计与接口 {#interfaces}

- [详细设计与创新点](./design)
- [蚁种分工与工具边界](./castes)
- [信息素总线、租约和调度](./pheromone)
- [蚁群通信与记忆](./collaboration)
- [执行、验收和交付](./execution)
- [stdio 接入](../integration/stdio)
- [任务协议参考](../reference/tasks)
- [Codant 源码导读](../project/source-code)

源码位置基于 Codant 的开发版本。
