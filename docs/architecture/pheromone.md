# 信息素总线与调度

信息素总线给同一个本地后台里的智能体提供一份共享任务状态。任务卡记录目标、依赖和执行状态，信号为调度提供线索，验收证据记录实际交回的成果。把三者分开，调度就可以对新线索作出反应，同时保留独立的完成条件。先看[一项任务在蚁群中怎样流转](./swarm#walkthrough)，再用下面的规则追踪其中一次派工决策。

## 任务卡与租约 {#task-cards-and-leases}

`TaskCard` 记录任务 ID、根任务 ID、父任务 ID、目标、验收要求、依赖和状态。子任务继承根任务 ID，父任务把新建的子卡列为依赖。卡片从 `pending` 进入 `claimed` 和 `running`，终态是 `completed`、`failed` 或 `cancelled`。这些字段描述的是任务和它的当前授权，某一只蚁退出时可以继续从任务卡追溯这次执行。

认领待执行的卡片时，所有依赖必须完成、祖先必须允许执行。总线在同一个命令中写入持有人、递增的世代、默认 120 秒的到期时间和一条 `intent`。执行期间可以续约，续约延长到期时间并沿用原世代。过期刷新会撤销租约，原来处于 `claimed` 或 `running` 的卡退回 `pending`。旧执行即使稍后返回，仍会因为持有人、世代或到期时间校验失败而无法提交受保护的更新。新的认领重置本卡的验收状态，防止上一世代的结果被当作本次验收。

源码 `TaskCard` 在 `packages/core/src/bus/task.ts:30`，父子关系在 `packages/core/src/bus/bus.ts:393`，`requireLease`、`renew` 和 `claim` 在 `packages/core/src/bus/lease-commands.ts:44`、`packages/core/src/bus/lease-commands.ts:59` 和 `packages/core/src/bus/lease-commands.ts:232`。

## 五类信号如何生效 {#signals-and-ttl}

每次沉积记录任务、信号类型、来源、强度、写入和到期时间，可附简短说明。执行中的卡片要求写入方出示当前租约。后台的 `depositExternal` 可向待执行或已终态的卡片登记观测，仍需通过相同的信号限额，且不会推进任务状态。

| 类型 | 记录的事实 | 默认有效期 | `sniff` 权重 |
| --- | --- | ---: | ---: |
| `alarm` | 执行或审查遇到的阻塞 | 5 分钟 | 5 |
| `intent` | 即将采取的动作，例如认领 | 2 分钟 | 4 |
| `doubt` | 待核实的判断或失败带来的不确定性 | 30 分钟 | 3 |
| `trail` | 已有进展或可沿用的线索 | 60 分钟 | 2 |
| `success` | 某个动作成功，例如候选审查与所选检查完成 | 30 分钟 | 1 |

有效浓度是在读取时对尚未过期、尚未解决的条目求和。单条强度在有效期间保持原值，在到期后退出求和。累计沉积量则统计保留记录中的全部条目，包含已到期或已解决的信号。默认单次沉积为 1 到 10 的整数，每张卡最多存 512 条，同一任务同一类型的有效浓度最多为 100。超过任一上限时拒绝这次沉积。这些上限给反复强化的线索设定了边界。

源码见 `DEFAULT_TTL_SECONDS`、`ARBITRATION_WEIGHT` 和 `DEFAULT_BUS_LIMITS`，分别位于 `packages/core/src/bus/signals.ts:24`、`packages/core/src/bus/signals.ts:33` 和 `packages/core/src/bus/signals.ts:58`。写入与视图见 `packages/core/src/bus/signal-commands.ts:51`、`packages/core/src/bus/signal-commands.ts:120` 和 `packages/core/src/bus/views.ts:99`。

## 从信号到派工决定 {#dispatch-decision}

总线的 `sniffTasks` 从依赖已完成的待执行任务中按有效浓度加权排序，默认最多返回 8 项。这是可认领任务的观察视图。实际委派子任务时，运行时以父任务的 `trail` 和 `doubt` 计算刺激值，在模型预算、注册表容量、写入互斥、轮次上限及当前并行度都满足的情况下，再与当前蚁种和任务类型的阈值比较。

```text
基础刺激值 = 5 + min(trail / 10, 3) - doubt / 10
将结果舍入到一位小数，下限为 1
```

例如，父任务的有效 `trail` 为 10，`doubt` 为 4，基础刺激值就是 5.6。默认工蚁的编码阈值为 5，默认侦察蚁的代码类阈值为 6。这一步放行第一个决定，第二个仍需等待。排队每满 10 秒可增加 1 点等待加成，加成受同一 9 点阈值上界约束。一次正式收束的子任务还会反馈结果。成功尝试沉积 2 点 `trail`，失败尝试沉积 4 点 `doubt`，并使对应蚁种和任务类型的阈值分别乘以 0.9 或 1.1，限制在 2 到 9。

源码 `sniffTasks` 在 `packages/core/src/bus/views.ts:153`，`stimulusOf`、`ThresholdTable.reinforce` 和 `schedule` 在 `packages/core/src/ant/scheduler.ts:160`、`packages/core/src/ant/scheduler.ts:58` 和 `packages/core/src/ant/scheduler.ts:233`。实际父任务取值和结果反馈见 `packages/api/src/scout-subtasks.ts:430` 和 `packages/api/src/scout-subtask-finalization.ts:25`。

## 活动告警与未解决告警 {#alarm-vs-expiry}

父任务的有效 `alarm` 达到 3 时，子任务并行上限最多为 2，达到 7 时最多为 1。调度器观测到浓度达到 12，会开启 5 分钟的新派工熔断。期限结束时，调度器可根据原告警来源的当前浓度重新评估。以默认并行上限 3 为例，有效 `alarm` 为 7 时，已经在运行的工作有自己的执行生命周期，等待派出的工作继续排队。

调度的有效浓度和任务关闭条件各有一份判断。告警到期后，有效浓度可以降为 0，但告警依然会影响任务验收，直到有权限的当前租约持有人记录 `resolved`。关闭任务时，运行时检查本任务和后代的未解决告警，同时还要检查当前世代验收、依赖和活动执行。 [查看执行与验收](./execution#completion)

源码见 `packages/core/src/ant/scheduler.ts:169`、`packages/core/src/ant/scheduler.ts:273` 和 `packages/api/src/scout-threshold-state.ts:40`。`resolveAlarm` 和 `stageCompletion` 在 `packages/core/src/bus/signal-commands.ts:223` 和 `packages/core/src/bus/lease-commands.ts:164`。

另见[五种蚁种的职责](./castes)。源码定位以 Codant 开发版本中的符号和行号为准。
