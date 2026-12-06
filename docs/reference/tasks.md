# 查询任务与成果

在已初始化的连接上，使用 `task/list` 查找任务卡，再用 `task/get` 读取一张卡和相关信号。基础协议 `0.1` 声明这两个方法，客户端仍应按[初始化回执](./initialize.md#response)确认能力。依据见 `packages/api/src/protocol-initialization.ts` 的 `CAPABILITIES`、`packages/api/src/connection.ts` 及 `packages/api/test/swarm.test.ts`。[参数和回执源码](https://github.com/devnomad-byte/codant/blob/HEAD/packages/api/src/protocol.ts)

## 读取当前任务卡 {#current-tasks}

确认回执包含 `task/list` 后发送下面的只读请求。`limit` 可取 `1` 到 `100`，省略时为 `20`。从 `result.data` 取得当前页。如果回执带 `nextCursor`，用这个值作为下一次请求的 `params.cursor`。服务端也可能为了满足帧大小上限而缩短当前页。依据见 `packages/api/src/protocol.ts` 的 `taskListParamsSchema` 和 `packages/api/src/connection.ts` 的 `sendTaskList`。

```json
{"jsonrpc":"2.0","id":"tasks-1","method":"task/list","params":{"limit":5}}
```

确认回执包含 `task/get` 后，将示例参数 `TASK_ID` 替换为实际的 `data` 条目 `id`。结果包含 `task`、`signals` 和可选的 `lease`。任务卡提供 `rootTaskId`、可选 `parentTaskId`、`acceptance`、`acceptanceMet` 和可选的 `acceptanceEvidence`。状态值包括 `pending`、`claimed`、`running`、`completed`、`failed`、`cancelled`。租约在存在时包含 `agentId`、`generation` 和 `expiresAt`。依据见 `packages/api/src/protocol.ts` 的 `taskGetResponseSchema`、`taskCardSchema` 和 `leaseViewSchema`。

```json
{"jsonrpc":"2.0","id":"task-1","method":"task/get","params":{"taskId":"TASK_ID"}}
```

## 需要原始记录时 {#additional-queries}

以下方法依赖服务端装配并按连接协商。查看同一任务的当前卡、计划、日志记录或成果时，保留各自来源和回执中的分页位置。依据见 `packages/api/src/task-query-rpc.ts` 的 `TaskQueryRequests.handle`、`packages/api/src/protocol-initialization.ts` 的 `capabilitiesForProtocol`。

| 需要查看 | 方法与依据 |
| --- | --- |
| 调度轨迹和验收证据 | `task/inspect`、`task/evidence`。`task/inspect` 接收一个 `taskId` 或 `submissionId`，`task/evidence` 按 `taskId` 查询。见 `packages/api/src/scheduler-protocol.ts`。 |
| 任务计划 | `task/plan`。用 `status` 和 `state` 判断回执，只有确认且带来源的计划应显示为确认计划。分页可用 `confirmed.nextCursor`。见 `packages/api/src/task-plan-protocol.ts` 的 `taskPlanResponseSchema`。 |
| 持久任务历史 | `task/catalog`、`task/history`。当前实现的 `0.14` 初始化支持显式 `requestTaskHistory: true`，调用前应确认回执包含对应方法。见 `packages/api/src/protocol-initialization.ts` 的 `initializeTaskHistoryParamsSchema` 和 `packages/api/src/task-history-protocol.ts`。 |
| 文件成果和审查材料 | `task/changeList`、`task/changeRead`。当前实现的 `0.14` 初始化支持显式 `requestTaskChanges: true`，以实际回执为准。见 `packages/api/src/task-change-protocol.ts` 和 `packages/api/src/protocol-initialization.ts` 的 `initializeTaskChangesParamsSchema`。 |

观察任务时按 [事件订阅](./events.md#task-events)管理当前连接。取消任务是单独的写操作，`task/cancel` 的 `{ "ok": true }` 表示请求已受理，后续使用任务状态核实结果。依据见 `packages/api/src/task-observe-rpc.ts` 和 `packages/api/src/connection.ts` 的 `task/cancel` 分支。
