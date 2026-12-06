# 初始化后台连接

客户端打开 Codant 后台连接后，先发送带非空字符串 ID 的 JSON-RPC 2.0 请求 `daemon/initialize`，并等待同 ID 的成功回执。对于 [stdio 接入](../integration/stdio.md)，每条请求用一行 UTF-8 JSON 编码，行尾加 `LF`。分发器在初始化成功前拒绝其他带 ID 的请求。依据见 `packages/api/src/connection.ts` 和 `packages/api/test/protocol.test.ts`。[协议结构源码](https://github.com/devnomad-byte/codant/blob/HEAD/packages/api/src/protocol.ts)

## 请求 {#request}

以下握手使用基础协议 `0.1`。初始化在当前连接上只成功一次。新连接需要重新握手，在握手成功前可纠正参数或改用客户端已实现的协议版本。依据见 `packages/api/src/protocol-initialization.ts` 和 `packages/api/test/protocol.test.ts`。

```json
{"jsonrpc":"2.0","id":"init","method":"daemon/initialize","params":{"protocolVersion":"0.1"}}
```

## 成功回执 {#response}

成功响应沿用请求的 `id`，将以下字段放在 `result` 中。`protocolVersion` 与服务端接受的请求版本一致。依据见 `initializeResponseSchema` 和 `ConnectionProtocol.initialize`，两者位于 `packages/api/src/protocol-initialization.ts`。

| 字段 | 含义 |
| --- | --- |
| `protocolVersion` | 本连接获得的协议版本，示例为 `0.1`。 |
| `serverVersion` | 后台报告的软件版本。当前实现的 `SERVER_VERSION` 为 `0.0.1`。 |
| `instanceId` | 后台实例标识。通过同一后台执行 `daemon/ping` 会返回相同的标识。 |
| `capabilities` | 本连接声明支持的能力标识数组，包含可调用方法，也可能包含 `session/event` 等通知标识。 |

按回执启用后续功能，同时核对所用版本的请求结构。能力列表取决于已接受的版本和服务端能力。例如技能运行时不可用时，基础协议回执会省略 `skills/list` 和 `skills/toggle`。存在可选协商参数的版本，应使用客户端实际实现的参数组合。依据见 `capabilitiesForProtocol` 和 `ConnectionProtocol.initialize`，以及 `packages/api/test/protocol.test.ts` 中对技能标识的断言。

如果回执包含 `daemon/ping`，可以发送下列请求并核对返回的 `instanceId`。对应的参数结构是空对象 `{}`，结果结构为 `{ "instanceId": "…" }`。依据见 `packages/api/src/daemon-lifecycle-rpc.ts` 和 `packages/cli/test/bridge-cli.test.ts`。

```json
{"jsonrpc":"2.0","id":"ping","method":"daemon/ping","params":{}}
```

## 错误与恢复 {#errors}

错误响应包含整数 `error.code`、说明 `error.message` 及可选的 `error.data`。有效请求的错误通常带回请求 ID。JSON 解析失败与无效请求使用 `id: null`。下表列出初始化路径以及本示例后续调用涉及的错误，依据见 `packages/api/src/protocol.ts`、`packages/api/src/connection.ts`、`packages/api/src/protocol-initialization.ts` 和 `packages/api/test/protocol.test.ts`。

| 代码 | 在本流程中的含义 |
| --- | --- |
| `-32700` | 无法解析这一行 JSON。 |
| `-32600` | 请求封装不符合 Codant 的协议结构，例如发送数组批次或使用数字 ID。 |
| `-32601` | 目标方法未找到。 |
| `-32602` | 请求参数无效。 |
| `-32001` | 在初始化阶段，请求的版本不受支持，或显式请求的部分可选能力不可用。 |
| `-32002` | 当前连接尚未初始化，后台拒绝后续请求。 |
| `-32003` | 在初始化阶段，当前连接已经成功握手。 |

收到 `-32001` 或 `-32602` 时，可在握手仍未成功的连接上按客户端实际支持的版本与参数重试，等待成功回执后继续。发送无 ID 的 `daemon/initialize` 只会被当作通知忽略。连接在初始化期限内仍未完成握手时，后台会关闭它，需要新连接。依据见 `packages/api/src/protocol-initialization.ts`、`packages/api/src/connection.ts` 和 `packages/api/test/protocol.test.ts`。
