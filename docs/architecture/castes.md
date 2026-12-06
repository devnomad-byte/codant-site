# 五种蚁种怎样分工

Codant 用蚁种区分职责，用蚁个体表示一次实际运行。任务卡和信号由同一个本地后台维护，智能体各自处理分到的工作。负责父任务的工蚁可以提出子任务，运行时检查能否派发，蚁后负责新实例的生命周期。这样既能让多个模型实例分头调查、执行或审查，也能从一份共享记录核对它们的结果。

## 职责与容量 {#roles-and-capacity}

| 内置蚁种 | 负责的工作 | 蚁种配置的并发上限 |
| --- | --- | ---: |
| 蚁后 `queen` | 注册和启动新实例，处理取消，回收符合条件的空闲实例 | 1 |
| 侦察蚁 `scout` | 用只读工具定位代码和测试，把发现交给父任务 | 4 |
| 工蚁 `worker` | 在实际获准的工具和写入范围内完成任务，或委派范围明确的子任务 | 4 |
| 兵蚁 `soldier` | 在独立上下文中审查候选差异，记录结构化发现 | 2 |
| 保育蚁 `nurse` | 后台整理会话与任务记忆，提取可供后续任务复用的知识 | 1 |

这些上限定义在 `BUILTIN_CASTES`。`AntRegistry` 另设 16 个已注册句柄的总量上限，并检查父蚁是否存在、子代深度是否允许。子任务调度还有自己的上限，源码默认最多 3 个并行子蚁、每个子任务最多 20 轮。实际同时运行的数量受这些限制以及写入范围、模型预算和告警共同约束。

官网动画中的围猎队形演示多角色协作。运行时内置蚁种由上表五项定义。源码见 `packages/core/src/ant/caste.ts:53`、`packages/core/src/ant/registry.ts:27`、`packages/core/src/ant/registry.ts:83` 和 `packages/core/src/ant/scheduler.ts:23`。

## 谁负责决定下一步 {#who-decides}

在[统一导入和导出默认编码的示例](./swarm#walkthrough)中，后台受理目标后启动负责根任务的工蚁。工蚁掌握这张卡及清楚的验收要求，可以通过 `spawn_ant` 请求 `scout` 或 `worker` 子任务。它会描述工作、任务类型、写入文件和轮次预算。运行时绑定父任务的执行身份，校验权限与文件范围，把新卡列为父任务的依赖，并给出派发、排队或拒绝的决定。

条件允许派发后，注册入口可以通过 `QueenAnt.spawn` 取得新句柄。蚁后用注册表执行容量和谱系检查，登记孵育事件，也处理 `interrupt` 和空闲回收。子任务是否满足派工条件由 `ScoutSubtasks.evaluateAndDispatch` 计算。实际模型工作由获准的蚁个体执行。

源码见 `delegateToolSpecs` 和 `spawnSubtask`，位于 `packages/core/src/ant/delegate.ts:134` 和 `packages/api/src/scout-subtasks.ts:540`。注册、派发和回收见 `packages/api/src/scout-ant-registration.ts:18`、`packages/api/src/scout-subtasks.ts:407`、`packages/core/src/ant/queen.ts:80` 和 `packages/core/src/ant/queen.ts:259`。

## 线索怎样回到其他蚁 {#shared-and-directed}

侦察蚁的成果可以交回父任务，真正的终态还会在任务记录里形成可查询的结果。后续派工可以读取[信息素总线](./pheromone#dispatch-decision)上的 `trail` 和 `doubt`。例如，导入、导出需要共享一个编码辅助函数时，先交回这条发现，父任务即可重新划定子任务范围。该选择和实际任务结果都有记录。

需要直接讨论时，已启用协作工具的任务可以通过邮箱给同一任务树内的直接父、直接子或同级任务发消息。后台绑定发送任务、租约世代和请求 ID。用同一个请求 ID 重试原目标和正文时会查询原记录。消息受理、写入历史、进入模型请求分别有可观察记录。消息内容属于工作上下文，工具权限仍由实际执行授权控制。

源码见 `finalizeSubtask` 和 `ScoutCollaboration.sendMessage`，位于 `packages/api/src/scout-subtask-finalization.ts:25` 和 `packages/api/src/scout-collaboration.ts:142`。存史与模型请求确认见 `packages/api/src/scout-collaboration.ts:319` 和 `packages/api/src/scout-collaboration.ts:339`。 [了解定向消息与记忆](./collaboration)

## 审查和记忆为何有各自入口 {#review-and-memory}

兵蚁读取任务卡和候选差异，在单独的模型请求里给出审查报告。这样可以把执行者的过程和评审者观察到的差异独立记录。候选能否发布还需要选定检查、当前执行身份和审批。保育蚁随后台记忆流水线处理已完成任务或退出会话产生的作业，把可复用的经验提供给后续上下文。

源码见 `reviewDiff`、`ScoutReview.review` 和 `scheduleTaskMemory`，位于 `packages/core/src/ant/soldier.ts:59`、`packages/api/src/scout-review.ts:101` 和 `packages/api/src/scout-memory.ts:655`。 [查看执行到交付](./execution)

源码定位以 Codant 开发版本中的符号和行号为准。
