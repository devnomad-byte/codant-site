# 在源码工作区使用 TypeScript SDK

`@codant/sdk` 当前是 Codant 源码工作区里的 ESM 包，当前可随源码构建。它通过 `workspace:*` 依赖内部 `@codant/api`，构建后从 `dist/index.js` 暴露模块，从 `dist/index.d.ts` 暴露类型。在 Codant 源码工作区按[快速开始](../guide/quickstart.md)安装依赖并构建。依据见 `packages/sdk/package.json` 的 `private`、`exports` 和 `dependencies`。[SDK 导出源码](https://github.com/devnomad-byte/codant/blob/HEAD/packages/sdk/src/index.ts)

## 建立并协商连接 {#connection}

自己的本机应用先提供 RPC 传输，例如 [stdio](./stdio.md)。SDK 的常用客户端接收已有连接，应用负责写入请求帧、匹配回执、接收通知，以及在连接关闭时终止等待。`negotiateSessionProtocol` 接收 `call`、当前连接检查函数和识别服务端拒绝的函数，返回验证过的连接能力。已经收到初始化成功回执的连接可直接把结果传给相应客户端。依据见 `packages/api/src/session-handshake.ts` 的 `negotiateSessionProtocol`、`packages/api/src/plan-client.ts` 的 `PlanClientConnection` 和 `packages/sdk/src/index.ts`。

以初始化结果为准启用功能。高级能力可能需要显式协商和服务器侧数据来源。`negotiateSessionProtocol` 只在相应的明确 RPC 拒绝后继续尝试；传输中断、连接失效或回执无法验证时应让原调用失败。依据见 `packages/api/src/session-handshake.ts`、`packages/api/src/protocol-initialization.ts` 和 [初始化协议](../reference/initialize.md)。

## 读取已存在的任务计划 {#read-plan}

示例接收经过初始化的 `rpc`、`negotiateSessionProtocol` 的能力结果和现有任务 ID。它门控 `task/plan`，读取最多十个步骤的首个请求页，并将实际回执交给调用方处理。`isCurrent()` 应检查这条连接仍有效且仍属原连接。依据见 `packages/api/src/plan-client.ts` 的 `createPlanClient`、`packages/api/src/task-plan-protocol.ts` 和 [任务查询](../reference/tasks.md)。

```ts
import { createPlanClient, type PlanClientConnection } from '@codant/sdk';

type Rpc = Pick<PlanClientConnection, 'call' | 'isCurrent'>;
type PlanFeatures = Pick<PlanClientConnection,
  'supportsTaskPlan' | 'supportsSessionPlan' | 'supportsTaskObservation'>;

export async function readTaskPlan(rpc: Rpc, negotiated: PlanFeatures, taskId: string) {
  const plans = createPlanClient({
    ...negotiated,
    call: (method, params, timeoutMs) => rpc.call(method, params, timeoutMs),
    isCurrent: () => rpc.isCurrent(),
  });
  if (!plans.supportsTaskPlan) {
    return { status: 'unsupported' as const, reason: 'Task plan unavailable on this connection' };
  }
  return plans.task({ taskId, limit: 10 });
}
```

保留同一个计划客户端来读取后续页，将原回执的 `confirmed.nextCursor` 传回同一任务。客户端会核对连接、任务归属、读取水位和原事实。任务观察能力获准时，`observe` 和 `unobserve` 管理本连接上的订阅，外层传输仍负责分发 `task/event`。依据见 `packages/api/src/plan-client.ts` 和 [事件订阅](../reference/events.md)。
