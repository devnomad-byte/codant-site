# 详细设计与创新点

Codant 从零搭建了自己的智能体 Harness。这个本地运行时把模型调用、工具执行、任务状态、审批和验收连在一起。第一版做的是群智能体协作的最小实现。先让一项编码任务可以拆分，智能体可以沿同一棵任务树交接，后续派工可以使用已记录的反馈，用户可以按任务 ID 核对交付。运行时的组装入口是 `packages/api/src/default-swarm.ts` 的 `createDefaultSwarm`。本文的源码路径从产品仓库根目录算起。[群智能体与设计构想](./swarm) · [Codant 源码导读](../project/source-code)

非洲行军蚁的集体觅食启发了 Codant 的协作设计。智能体把任务线索和执行反馈记在共享看板上，方便其他角色接手。调度器根据有效信号和运行条件决定如何派工。围猎时，调度器可以根据父任务的 `alarm` 强度降低后续派工的并行上限。[行军蚁与围猎队形](./swarm#army-ant-formation) · [围猎调度源码](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/ant/scheduler.ts)

```text
任务卡
  ↓ 评估信号、阈值、容量、预算和写入范围
派工 → 认领租约 → 执行 → 结果
                           ├→ 信息素 → 后续派工
                           └→ 候选 → 审查和检查 → 写回回执
```

## 去中心化分工，本机后台管理任务状态 {#local-authority}

去中心化发生在任务协作层。具备委派能力的工蚁可以提出子任务，把目标、验收要求和文件范围交给后台。子卡带有父任务和根任务标识，后续协作者可以沿任务树读到结果和反馈。每个数据目录由一个本机后台持有运行锁，信息素总线使用同一份任务存储，后台确认认领和状态迁移。委派建卡见 `packages/api/src/scout-subtasks.ts` 的 `spawnSubtask`，总线见 `packages/core/src/bus/bus.ts` 的 `PheromoneBus`。

租约携带执行者、代次和有效期。后台在提交执行进度时检查有效租约，旧轮次的迟到结果无法作为当前认领者的执行结果。终端和 VS Code 接到同一个运行环境时可以观察同一组任务。实时快照用于看当前工作面，追溯完整经过可按任务 ID 查看记录。运行锁见 `packages/api/src/daemon.ts`，租约见 `packages/core/src/bus/lease-commands.ts`，快照见 `packages/api/src/swarm-hub.ts`。[跟踪任务](../guide/terminal#trace-task)

## 用信息素调节派工，保留独立的验收条件 {#signal-guided-dispatch}

蚁群优化（ACO）给 Codant 的启发是通过共享环境留痕，让已有执行反馈影响后续行动。子任务结束后可以给父卡留下信号。派工时，`evaluateAndDispatch` 读取生效信号。计算刺激值时，`trail` 可加分，`doubt` 可减分，排队时长也可加分。调度器用这个值与蚁种和任务类型的响应阈值比较，较强的 `alarm` 会收紧新派工的并发上限。`packages/api/src/scout-subtasks.ts` · `packages/core/src/ant/scheduler.ts`

运行时检查子任务的模型预算，再结合蚁种槽位、蚁群总容量、委派深度、文件写入冲突、轮次上限和刺激阈值，决定派发、排队或拒绝。派工会留下原因，便于核对是哪条约束生效。任务被认领时，`claim` 确认任务可认领、依赖已完成，再发放新一代租约。[从信号到派工决定](./pheromone#dispatch-decision) · [受理、租约和写入范围](./execution#admission-and-scope)

调度只读取生效信号，验收还会查看任务及其后代有无未解决的告警。比如告警过期后，调度可以依据当下信号重新评估容量，`stageCompletion` 仍会阻止带着未解决告警的任务完成。这样短期反馈可以消退，尚待处理的交付问题仍然有据可查。`packages/core/src/bus/views.ts` · `packages/core/src/bus/lease-commands.ts`

## 并行规模随文件范围和预算收敛 {#bounded-parallelism}

以新增一个界面状态为例，两个工蚁可以分别负责协议校验和界面呈现，前提是写入范围可以分开且有可用容量。如果它们都需要改共享类型文件，其中一个可以排队等待写入范围释放。如果该文件已经由仍在运行的祖先占用，`spawnSubtask` 会拒绝这次重叠委派，父任务可以自己处理它。实现见 `packages/api/src/scout-subtasks.ts`。

根任务与子任务共用模型预算，围猎执行器也会限制委派深度。这样切分任务时需要同时考虑可核对的文件边界和可负担的工作量。遇到共享改动或紧张预算时，流程会自然收敛到更少的执行者。`packages/api/src/scout-subtask-budget.ts` · `packages/api/src/scout-worker.ts` · [委派与异步收集](./execution#delegation-and-waiting)

## 审查、检查和写回绑定同一候选 {#evidence-bound-delivery}

围猎执行过程中，用户也可能继续修改工作区。候选生成器读取任务开始时保留的基线、当前目标和隔离执行结果，尝试三方合并。无法得到完整候选时，这条路径会停在候选阶段，并保留可检查的成果和历史。`packages/core/src/ant/hunt-merge-candidate.ts` · [三方候选与同一份证据](./execution#candidate-and-evidence)

`ScoutReview.review` 把候选、差异和审查报告的摘要写入证据，检查完成后再记录检查证书摘要。写回需要就这一次动作获得审批，并重新核对候选与目标。比如等待审批期间候选或目标已经变动，系统会中止这次写回。`packages/api/src/scout-review.ts` · `packages/api/src/scout-publication.ts` · [配置可复现检查](../guide/hunt#trusted-check)

共享任务卡的完成状态也由运行时判定。`stageCompletion` 要求验收记录属于当前租约代次，依赖任务已经完成，租约和活动动作已经收束，且没有取消、阻塞或未解决告警。终端和接入端可以沿任务记录核对候选、检查、写回和完成状态。`packages/core/src/bus/lease-commands.ts` · [怎样判定任务已完成](./execution#completion)

## 失败后保留已知事实，按条件恢复 {#recoverable-failure}

后台重启时，`planTaskRecovery` 会把中断的任务记录为失败并撤销旧租约。如果一个动作已有开始记录、缺少最终回执，恢复过程会保存其原始身份并把结果标为 `unknown`。例如一个写入可能已经落盘，可以先核对保留下来的动作记录、候选与当前工作区，再决定下一步。`packages/core/src/bus/task-recovery.ts` · [查看任务历史与证据](../guide/terminal#review)

对已经结案且满足重试条件的必需子任务，父任务可以通过 `retry_ant` 说明要换一种什么做法并申请替代任务。替代任务有自己的记录，原任务的失败和证据继续保留。存在未知副作用时，需先查清结果。这个取舍让失败后的下一步稍慢一些，但能追溯每一次尝试的范围、证据和结果。`packages/api/src/scout-subtask-decisions.ts` · [失败、取消和恢复](./execution#failure-and-recovery)
