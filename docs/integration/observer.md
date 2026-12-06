# 用 Node.js 观察 Codant 蚁群

用一个本地脚本读取蚁群快照，再订阅任务状态、租约和信息素变化。脚本走 Codant 的 stdio 桥，初始快照和订阅都可以在尚未配置模型时查看。

自建 TUI 或桌面客户端可以复用这个 stdio JSON-RPC 入口。桌面应用若用网页渲染界面，由本机宿主启动并持有桥连接，再把视图数据传给前端。本页提供脚本下载，脚本在本机终端运行。实验性的官方 VS Code 扩展使用 IDE 桥，官方独立 GUI 待发布。[选择接入方式](./stdio.md#integration-options)

## 启动观察器 {#run-observer}

准备可运行的 Codant 和 Node.js 22 或 24。使用源码构建时，按[快速开始](../guide/quickstart.md#source-build)选择当前源码支持的 Node.js 版本并完成构建。打开一个终端启动后台。

```sh
codant serve
```

<a href="../examples/codant-observer.mjs" download="codant-observer.mjs">下载 codant-observer.mjs</a>。在另一个终端切换到文件所在目录，再执行下面的命令。Windows MSI 用户直接运行即可，脚本用固定的 `codant bridge` 命令启动安装器提供的 `codant.cmd`。

```sh
node codant-observer.mjs
```

如果使用源码构建，用绝对路径指向同一份 CLI。先用该 CLI 运行 `serve`，再把同一路径传给观察器。

```sh
node "/path/to/codant/packages/cli/dist/index.js" serve
node codant-observer.mjs node "/path/to/codant/packages/cli/dist/index.js"
```

上面两行分别在两个终端执行。也可以用 `node codant-observer.mjs "<原生 Codant 可执行文件路径>"` 指定程序，Windows 上请传入 `.exe`。如果设置了 `CODANT_DATA_DIR`，两个终端应使用同一个值。按 `Ctrl+C` 关闭脚本和它的桥连接，后台仍可供其他客户端使用。[启动参数和桥协议](./stdio.md)

## 看清快照与事件 {#snapshot-and-events}

脚本以 JSONL 打印三种记录。下面摘自连接本机 Codant 后台的一次运行，实例和任务 ID 已用占位值替换。

```jsonl
{"type":"snapshot","instanceId":"example","lastSeq":3,"tasks":1,"signals":1,"agents":0}
{"type":"subscribed","fromSeq":4,"lastSeq":3}
{"type":"event","seq":4,"kind":"task/created","taskId":"example-task"}
```

- `snapshot` 显示 `bus/state` 返回的任务、信号、智能体数量，以及快照的总线序号。需要读取单张任务卡或持久记录时，可用[任务查询接口](../reference/tasks.md)。
- `subscribed` 显示请求的起始序号和服务端建立订阅时的序号。快照的 `lastSeq` 加一就是订阅的包含式起点。上面的快照到 `3`，因此从 `4` 开始订阅。用每条事件的 `seq` 更新已读位置。
- `event` 显示单次变化，包括事件类型、序号及该事件携带的任务状态或信息素类型。脚本输出选定字段，任务标题和信号备注留在后台记录里。[事件通知结构](../reference/events.md#bus-events)

后台没有新工作时，看到 `snapshot` 和 `subscribed` 后等待是正常状态。配置模型后，可以在第三个终端按[围猎实战](../guide/hunt-walkthrough.md)提交一次只读调查，再回到观察器看真实事件。任务行为和事件数量以这次执行为准。

## 核对任务证据与 VS Code 面板 {#task-evidence-and-vscode}

从事件取得真实的 `taskId` 后，把下面的 `TASK_ID` 换成该值，读取验收与执行证据。自建客户端调用相同的 `task/evidence` 时，先核对初始化回执是否包含该方法。

```sh
codant task evidence TASK_ID
```

VS Code 蚁群面板走 `swarm/snapshot` 和 `swarm/subscribe`。面板把快照的 `seq` 原样传给 `fromSeq`，服务端在回执的 `replay` 中返回严格晚于该序号的变更。回执中的 `replay: null` 表示需要刷新快照。此处的 Node.js 示例使用总线游标，将 `bus/state` 的 `lastSeq + 1` 作为包含式起点，事件作为独立通知到达。两个序号各自跟随相应的数据源。实现见 `packages/api/src/swarm-hub.ts`、`packages/api/src/connection.ts` 和 `packages/vscode/src/panel-inspect-controller.ts`。[任务证据接口](../reference/tasks.md#additional-queries) · [VS Code 任务视图](./vscode.md#trace-task)

## 让连接从新快照恢复 {#recover}

观察器逐行读取 JSON-RPC，分别处理带请求 ID 的回执和服务器通知。每个请求最多等待 10 秒，订阅建立后可以一直等待事件。

如果事件序号出现缺口、服务端发来 `bus/dropped`、游标移出保留窗口（RPC 错误 `-32013`）、请求超时或桥意外关闭，脚本退出原桥，间隔 500 毫秒尝试重连一次。新连接重新初始化，读取新快照，再从新快照的 `lastSeq + 1` 订阅。新快照恢复的是当前状态，断线期间未保留的通知无法补回。第二次连接也遇到问题时，脚本退出并打印错误。

读源码时，从 `packages/api/src/bridge.ts` 找 stdio 转发，从 `packages/api/src/protocol.ts` 找 `busStateResponseSchema` 和 `busEventNotificationSchema`，从 `packages/api/src/bus-subscription-pump.ts` 找事件补发与队列溢出处理。重放窗口由 `packages/core/src/bus/events.ts` 的 `replayFrom` 管理。[初始化接口](../reference/initialize.md) · [Codant 源码导读](../project/source-code.md)
