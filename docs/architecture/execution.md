# 执行、审查与验收

一项文件改动从任务卡走到工作区，需要记录谁在执行、哪些文件由它处理、审查和检查针对哪份候选，以及哪些发布操作已经确认。下面跟随[导入与导出默认 UTF‑8 的示例](./swarm#walkthrough)，说明 Codant 的 `hunt` 工作区交付路径。

```text
受理并认领 → 分工与执行 → 三方候选
          → 兵蚁审查与选定检查 → 审批与发布
          → 确认证据和资源收束 → 任务完成
```

## 受理、租约与写入范围 {#admission-and-scope}

后台受理任务时，保留原提交计划并创建根任务卡。启动执行时，运行时认领该卡，并把同一执行者和租约世代绑定到任务与写入范围。项目路径和模型在受理前确认。执行在为本次任务准备的目录中进行，运行时保留原基线以便随后计算差异。 [了解任务租约](./pheromone#task-cards-and-leases)

工蚁提出子任务时声明写入文件。运行时按实际工作区根、真实目标和可取得的文件身份判断冲突。侦察蚁的范围是只读，未声明文件的工蚁则按整个工作区计算写入范围。假设两个兄弟子任务只写各自的导入和导出实现，它们可以并行。若另一个兄弟子任务也需要现有任务保留的编码辅助文件，冲突方排队，派发前再次确认文件范围。与正在持有写入范围的父或祖先重叠时，委派会被拒绝，避免子任务等自己的父任务释放范围。

源码见 `ScoutTaskExecutor.submitHunt` 和 `ScoutRootDispatch.run`，位于 `packages/api/src/scout-task-executor.ts:67` 和 `packages/api/src/scout-root-dispatch.ts:77`。绑定租约见 `packages/api/src/scout-execution.ts:150`，范围规则见 `packages/core/src/ant/write-domain.ts:230`、`packages/core/src/ant/write-scope.ts:128` 和 `packages/api/src/scout-subtasks.ts:575`。

## 委派与异步收集 {#delegation-and-waiting}

根工蚁可用内部工具 `spawn_ant` 请求一层 `scout` 或 `worker` 子任务。宿主核对父任务的当前执行身份和注册谱系，再创建子卡。子任务与父任务共用根任务的模型 token 预算。若所需额度暂被其他请求占用，子卡可以排队，等额度释放后重新评估。永久不足会被拒绝。侦察子任务通过只读工具调查，返回答复，无需预留写入文件。写入子任务沿用父任务选定的检查，也可以从中选取子集。

派工或入队后，`spawn_ant` 返回任务 ID，父任务可以继续其他工作，再用 `wait_ants` 按直属子任务 ID 收集状态。`timeoutS=0` 只读取快照。正数等待到期后，运行时会对仍未进入终态的子任务请求取消。返回结果分别列出任务状态、取消请求和资源是否收束。只有已完成、已验收且原资源已收束的子任务，才可能附带可核对的原答复预览。

委派约束见 `packages/api/src/scout-worker.ts:115`、`packages/api/src/scout-subtasks.ts:540`、`packages/api/src/scout-subtask-plan.ts:44`，根预算见 `packages/core/src/model/token-budget.ts:170`、`packages/api/src/scout-subtask-budget.ts:62`。等待和取消见 `packages/core/src/ant/delegate.ts:375`、`packages/api/src/scout-subtask-wait.ts:30`、`packages/api/src/scout-subtask-wait.ts:65` 和 `packages/api/src/scout-subtask-wait.ts:127`。

## 三方候选与同一份证据 {#candidate-and-evidence}

运行时用三份树生成完整候选。`base` 是执行时保留的基线，`ours` 是此刻的合并目标，`theirs` 是这次执行产生的结果。这样可以识别用户在任务执行期间对工作区做出的修改。候选存在冲突或不完整时，宿主保留原工件信息，停止向交接或发布推进。通过验证的子任务候选可交回父任务的执行目录，再由根任务处理与实际工作区的发布。

兵蚁独立读取任务卡和候选差异，运行时记录任务、智能体和世代，以及候选、差异、审查报告的 SHA-256。报告为 `fail` 或包含 `critical` 发现时，会登记告警并阻止交付。审查无阻断项后，宿主对同一个候选运行用户配置并选定的检查，核验得到的检查证书，再把证书和候选关联到同一条证据。候选的 `success` 信号属于这个验证阶段。 [了解各蚁种的职责](./castes#review-and-memory)

三方输入见 `HuntMergeCandidateProducer`，位于 `packages/core/src/ant/hunt-merge-candidate.ts:137`。完整性与交接见 `packages/api/src/scout-execution.ts:734`、`packages/api/src/scout-handoff.ts:193`。候选审查和检查计划见 `packages/api/src/scout-review.ts:133`、`packages/api/src/scout-review.ts:164` 和 `packages/core/src/ant/hunt-check-plan.ts:204`。

## 审批、发布与回执 {#approval-and-publication}

向实际工作区发布有改动的候选时，宿主生成绑定原目标状态、候选和检查计划的发布计划。`hunt_publish` 审批带上这次发布的预览与动作身份。收到批准后，宿主再次核对当前执行授权、目标和候选的验证证书，再逐项安装已批准的改动。实际执行中的开始与确认事件逐项绑定原计划。只有目标和计划里的操作集合全部确认后，才记录发布成功回执。

如果批准被拒绝，候选与历史仍可用于检查。如果安装已经发出，但结果无法确认，宿主会保留原动作及工件记录。总线把未知动作标为阻塞，后续可按原任务和回执核对状态。这样的边界让用户能区分已受理、已有候选、候选已验证和工作区交付完成。

源码 `ScoutPublication` 在 `packages/api/src/scout-publication.ts:46`，其中审批入口、逐项确认和故障记录分别见 `packages/api/src/scout-publication.ts:156`、`packages/api/src/scout-publication.ts:195` 和 `packages/api/src/scout-publication.ts:254`。动作回执见 `packages/core/src/bus/action-commands.ts:181`。

## 失败后换法、停止和恢复 {#failure-and-recovery}

必要子任务失败后，父任务可以用 `retry_ant` 说明失败原因和明确的换法，申请一次替代尝试。运行时检查原任务及其后代的资源是否收束，动作结果是否明确，告警是否确实解决，以及原检查选择和写入范围能否复用。获准的替代尝试会生成新的任务 ID，并在创建新卡的同一笔事务中更新父卡依赖。原失败和成果保留。同一决定 ID 携带同一完整请求时只查询原决定。

父任务也可以用 `abandon_ant` 提交放弃原因，登记取消父任务及原后代的请求。若运行时判定原操作无法安全重放，或唯一的替代尝试再次失败，也可以进入取消流程。取消请求受理后，继续用原任务 ID 核实执行和资源是否已收束。

后台中断后，下次启动会核验任务记录，将未终态的卡标为中断失败，撤销旧租约。中断时还在进行的动作会保留原动作身份，并登记为结果未知、待核查。重启恢复的是任务记录，原动作不会自动重新执行。可以用 `codant task show <任务 ID>` 和 `codant task evidence <任务 ID>` 核对原任务。

重试与收束见 `packages/api/src/scout-subtask-decisions.ts:138`、`packages/api/src/scout-subtask-decisions.ts:239`、`packages/api/src/scout-subtask-decisions.ts:356`、`packages/api/src/scout-subtask-decisions.ts:377` 和 `packages/core/src/bus/delegation-commands.ts:250`。启动恢复见 `packages/core/src/bus/task-bootstrap.ts:27`、`packages/core/src/bus/task-recovery.ts:59`。

## 怎样判定这项任务已完成 {#completion}

宿主记录与原工件、候选和检查计划绑定的交付证据，确认检查和工件资源已收束，然后提交本世代的验收。`ActionCommands.complete` 把验收、释放租约和终态检查放入同一个总线命令。`stageCompletion` 检查验收世代与当前一致、依赖已经完成、没有活动动作或剩余租约、本任务和后代的告警均已解决。任一条件失败，这次命令不能提交为完成。告警过了有效期依旧需要解决。

交付后可以从 TUI 执行 `/ants changes <任务 ID>` 查看成果，也可以使用 `codant task show <任务 ID>` 和 `codant task evidence <任务 ID>` 核对状态和证据。源码见 `packages/api/src/scout-execution.ts:797`、`packages/core/src/bus/action-commands.ts:135`、`packages/core/src/bus/lease-commands.ts:164` 和 `packages/cli/src/task.ts:109`。

源码定位以 Codant 开发版本中的符号和行号为准。
