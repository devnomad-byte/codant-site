# 订阅后台事件

后台把异步事件作为 JSON-RPC 通知发送。通知带 `method` 和 `params`，使用它们分发事件。带 `id` 的回执按原请求匹配。连接需要先完成[初始化](./initialize.md)，按协商版本与能力解析后续通知。依据见 `packages/api/src/protocol.ts`、`packages/api/src/connection-session-events.ts` 和 `packages/api/test/client-notification-interleave.test.ts`。[会话事件结构](https://github.com/devnomad-byte/codant/blob/HEAD/packages/api/src/session-event-protocol.ts)

## 看板与信号总线 {#bus-events}

连接同时具备 `bus/state` 和 `bus/subscribe` 时，先调用 `bus/state` 并传入 `{}`，取得任务、信号投影、智能体状态和 `lastSeq`。用 `lastSeq + 1` 作为 `bus/subscribe` 的 `fromSeq`，服务器从该序号起补发保留窗口内的事件，再发送实时事件。`fromSeq` 是包含式起点。省略该字段时仅接收订阅建立之后的事件。依据见 `packages/api/src/protocol.ts` 的 `busStateResponseSchema`，`packages/core/src/bus/events.ts` 的 `replayFrom`，以及 `packages/api/test/bus-subscription-pump.test.ts`。

下面的请求接续 `lastSeq` 为 `42` 的示例快照，实际使用当前快照返回的数字。订阅回执也带一个 `lastSeq`，表示订阅建立时的水位。应用用 `bus/event` 的 `params.seq` 跟踪已处理位置，`params.kind` 标识如 `task/statusChanged` 或 `signal/deposited` 的事件。依据见 `packages/api/src/bus-subscription-pump.ts` 和 `packages/api/src/protocol.ts` 的 `busEventNotificationSchema`。

```json
{"jsonrpc":"2.0","id":"bus-1","method":"bus/subscribe","params":{"fromSeq":43}}
```

每条连接可建立一个总线订阅。序号离开保留窗口时重新读 `bus/state`。慢客户端造成队列溢出时，后台会尝试发出 `bus/dropped` 并关闭该连接。此时从新连接的最新快照恢复。依据见 `packages/api/src/bus-subscription-pump.ts` 的 `handle`、`#enqueueEvent` 和 `packages/core/src/bus/events.ts` 的 `subscribe`。

## 会话过程事件 {#session-events}

`session/event` 用于已有绑定的会话。后端以 `sessionId`、`turnId`、`seq`、`type`、`at` 标识一次事件，附加字段随事件类型及协议而变。工具、文本和终态可按 `tool/started`、`model/text-delta`、`turn/completed` 等 `type` 展示。依据见 `packages/api/src/session-event-protocol.ts` 的 `sessionEventNotificationSchema` 和 `packages/api/src/session-events.ts` 的 `SessionEventRouter`。

```json
{"jsonrpc":"2.0","method":"session/event","params":{"sessionId":"session-example","turnId":"turn-example","seq":1,"type":"turn/started","at":1760000000}}
```

文本增量适合做过程预览。写缓冲积压时，路由器可跳过部分增量。显示最终结果时使用原操作回执或受支持的会话读取接口，并按会话与轮次识别事件。审批通知中的 `approvalId` 用于关联原审批，审批关闭通知也只报告审批状态。依据见 `packages/api/src/session-events.ts`、`packages/api/src/connection-session-events.ts` 和 `packages/api/src/approval-notice-protocol.ts`。

## 任务过程事件 {#task-events}

连接具备 `task/observe`、`task/event` 和 `task/unobserve` 时，可以观察已有任务的原始事件来源。示例中的 `TASK_ID` 使用 [任务查询](./tasks.md)得到的实际标识。成功回执带 `taskId`、`status: "observing"` 和 `recovery: "task/plan"`。当前实现按日常协议能力装配该通道。依据见 `packages/api/src/task-observe-rpc.ts`、`packages/api/src/task-observe-protocol.ts` 和 `packages/api/src/protocol-initialization.ts` 的 `capabilitiesForProtocol`。

```json
{"jsonrpc":"2.0","id":"observe-1","method":"task/observe","params":{"taskId":"TASK_ID"}}
```

`task/event` 的 `params.taskId` 对应观察目标，`params.event` 携带原任务的事件结构。漏收事件时依据回执的 `recovery`，在当前连接支持的情况下查询 `task/plan` 恢复已记录的计划。查看完毕时用相同的 `taskId` 调用 `task/unobserve`，解除这条连接上的观察。依据见 `taskEventNotificationSchema` 和 `TaskObservationRequests.handle`。
