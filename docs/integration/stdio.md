# 通过 stdio 接入 Codant

自建 TUI、桌面客户端或本地脚本可以启动 `codant bridge` 子进程，通过标准输入和标准输出向正在运行的 Codant 后台发送 JSON-RPC 请求。`codant serve --stdio` 使用同一个中继实现。后台按数据目录定位，使用自定义 `CODANT_DATA_DIR` 时，让后台与客户端子进程使用同一值。实现见 `packages/api/src/bridge.ts` 和 `packages/core/src/platform.ts` 的 `runtimePaths`。 [CLI 入口源码](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/index.ts)

## 发出第一个请求 {#first-request}

先在一个终端运行 `codant serve`。在另一个能运行 Node.js 的终端，将下面的内容保存为 `codant-ping.mjs`，再运行 `node codant-ping.mjs`。Windows MSI 将 `codant.cmd` 加入 `PATH`，因此示例在 Windows 上以固定命令 `codant bridge` 调用 `cmd.exe`。

指定可执行文件时，运行 `node codant-ping.mjs "<原生可执行文件路径>"`，Windows 上应传入 `.exe`。使用源码构建时，运行 `node codant-ping.mjs node "<Codant 源码仓库>/packages/cli/dist/index.js"`。这两种写法直接启动指定程序，并将参数逐个传递。两个中继入口经同一后台完成 `daemon/initialize` 和 `daemon/ping` 的路径见 `packages/cli/test/bridge-cli.test.ts`。 [Windows MSI 启动脚本](https://github.com/devnomad-byte/codant/blob/HEAD/scripts/windows-distribution/msi-codant.cmd)

示例先按协议 `0.1` 初始化，确认回执包含 `daemon/ping`，再发送空参数 `{}` 的探测请求并核对 `instanceId`。它按回执 ID 匹配请求，并在收到结果后关闭桥的输入。请求和回执的字段见 `packages/api/src/protocol.ts`、`packages/api/src/daemon-lifecycle-rpc.ts` 和 [初始化协议](../reference/initialize.md)。

```js
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';

const [program, ...prefix] = process.argv.slice(2);
const useWindowsShim = process.platform === 'win32' && program === undefined;
const command = useWindowsShim ? process.env.ComSpec || 'cmd.exe' : program ?? 'codant';
const args = useWindowsShim ? ['/d', '/s', '/c', 'codant bridge'] : [...prefix, 'bridge'];
const bridge = spawn(command, args, {
  shell: false,
  stdio: ['pipe', 'pipe', 'inherit'],
});
const started = once(bridge, 'spawn');
const exited = new Promise(resolve => bridge.once('close', resolve));
const lines = createInterface({ input: bridge.stdout, crlfDelay: Infinity });
const replies = lines[Symbol.asyncIterator]();
let writeError;
bridge.stdin.on('error', error => {
  writeError = error;
  lines.close();
});
const timeout = setTimeout(() => bridge.kill(), 10_000);

async function call(id, method, params) {
  await new Promise((resolve, reject) => {
    const line = JSON.stringify({ jsonrpc: '2.0', id, method, params });
    bridge.stdin.write(`${line}\n`, error => error ? reject(error) : resolve());
  });
  while (true) {
    const { value, done } = await replies.next();
    if (done) throw writeError ?? new Error(`Bridge closed before reply ${id}`);
    const frame = JSON.parse(value);
    if (frame?.jsonrpc !== '2.0') throw new Error('Invalid JSON-RPC frame');
    if (frame.id !== id) continue;
    if (frame.error) {
      throw new Error(`${method}: ${frame.error.code} ${frame.error.message}`);
    }
    return frame.result;
  }
}

try {
  await started;
  const init = await call('init', 'daemon/initialize', { protocolVersion: '0.1' });
  if (init?.protocolVersion !== '0.1' || typeof init.instanceId !== 'string' ||
      !init.instanceId || !Array.isArray(init.capabilities) ||
      !init.capabilities.includes('daemon/ping')) {
    throw new Error('Expected protocol 0.1 with daemon/ping capability');
  }
  const ping = await call('ping', 'daemon/ping', {});
  if (ping?.instanceId !== init.instanceId) throw new Error('Daemon identity mismatch');
  bridge.stdin.end();
  if (await exited !== 0) throw new Error('Bridge exited unsuccessfully');
  console.log(JSON.stringify(ping));
} finally {
  clearTimeout(timeout);
  lines.close();
  if (bridge.exitCode === null && bridge.signalCode === null) bridge.kill();
}
```

## 消息与退出 {#messages-and-exit}

- 输入和输出都使用 UTF-8 JSONL。每行放一个完整 JSON-RPC 对象，用换行符 `LF` 结束。来自后台的协议帧在 stdout，中继诊断在 stderr。后台按流组装消息，入站行上限为 65,536 字节，计数不含结尾的 `LF`。依据见 `packages/api/src/framing.ts`、`packages/api/src/bridge.ts` 和 `packages/api/test/protocol.test.ts`。
- 等到 `daemon/initialize` 成功后再发后续请求。客户端请求使用非空字符串 ID。收到没有 ID 的通知时，与等待中的回执分开处理。根据本连接返回的能力启用功能。依据见 `packages/api/src/connection.ts`、`packages/api/src/protocol.ts` 和 `packages/api/test/client-notification-interleave.test.ts`。
- 单独关闭桥只结束该连接。连接不到后台时，桥以状态码 `1` 退出，并在 stderr 提示先运行 `codant serve`。这些行为在 `packages/cli/test/bridge-cli.test.ts` 有对应测试。

接着可以沿用同一连接读取快照、订阅总线事件，并检查断线后的恢复状态。[用 Node.js 观察任务](./observer)

## 选择接入方式 {#integration-options}

| 使用场景 | Codant 入口 |
| --- | --- |
| 自建 TUI、桌面客户端或本地脚本 | `codant bridge` 或 `codant serve --stdio`。客户端发送 `daemon/initialize`。依据见 `packages/cli/src/index.ts` 和 `packages/api/src/bridge.ts`。 |
| [实验性的官方 VS Code 扩展](./vscode.md) | `codant serve --ide` 提供本机 WebSocket，扩展从用户选择的 IDE 桥记录读取连接信息，在宿主内使用 Bearer 凭证。 |
| MCP 客户端希望调用 Codant 提供的 MCP 工具 | `codant mcp-server` 启动独立的 MCP stdio 入口，使用 MCP 的工具目录和协议。依据见 `packages/cli/src/index.ts` 和 `packages/api/src/mcp-server-protocol.ts`。 |

## 连接 VS Code 面板 {#vscode}

构建 VSIX、选择 IDE 桥记录和打开会话的步骤见 [VS Code 接入指南](./vscode.md)。官方独立 GUI 待发布。

自建桌面客户端如果使用网页界面，需要用本机宿主启动并持有 stdio 桥，再把视图数据传给前端。浏览器里的静态文档页可用来下载示例。启动桥进程时，请在本机终端运行脚本，或由自己的本机宿主执行。
