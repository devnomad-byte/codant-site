# 在 VS Code 中连接 Codant

Codant 的实验性扩展从本机扩展宿主连接现有后台，在侧栏提供对话、历史、计划、上下文、用量、只读差异和蚁群视图。各视图依赖握手回执和当前连接提供的数据。扩展界面当前使用简体中文，下面按实际按钮名称说明。依据见 `packages/vscode/src/panel-html.ts` 的 `renderWebviewHtml`、`packages/vscode/src/bridge-client.ts` 和扩展清单。 [扩展入口源码](https://github.com/devnomad-byte/codant/blob/HEAD/packages/vscode/src/extension.ts)

## 准备扩展 {#requirements}

扩展清单的 `engines.vscode` 为 `^1.113.0`，扩展包使用 ESM。扩展需要验证桥记录的本机权限，缺少目标平台的原生权限能力时会拒绝读取。可以使用现有的本地 VSIX，或按本页的[源码构建步骤](#build-vsix)打包。依据见 `packages/vscode/package.json` 和 `packages/api/src/ide-record-reader.ts` 的 `checkPrivate`。

## 连接本机桥 {#connect}

1. 在本机终端运行 `codant serve --ide`，保留终端输出的 IDE 桥记录路径，保持该进程运行。该命令先确认后台可用，再开启绑定 `127.0.0.1` 的 WebSocket。依据见 `packages/cli/src/serve-ide.ts` 的 `runIdeServe` 和 `packages/api/src/ide-bridge-owner.ts`。
2. 在 VS Code 扩展视图安装本地 VSIX，打开 Codant 侧栏。点击「选择桥记录」，或在命令面板运行 `Codant: 选择 IDE 桥记录`，选择终端给出的 `ide-bridge-UUID.json`。宿主验证记录，通过记录中的凭证连接，并核对返回的后台实例。依据见 `packages/vscode/package.json` 中的 `codant.selectBridge`、`packages/vscode/src/extension.ts` 和 `packages/vscode/src/bridge-client.ts`。
3. 在受信任的本机工作区中，连接就绪后选择「新会话」或恢复已有会话。多根工作区需要选择会话所属的文件夹。依据见 `packages/vscode/src/extension.ts` 的 `workspace` 和 `packages/vscode/src/panel-host-controller.ts`。

![Codant VS Code 面板，显示会话、计划、历史和差异等视图](../../assets/codant-gui.webp)

*Codant VS Code 面板。截图采用模拟连接和演示数据。*

## 跟踪任务与核对改动 {#trace-task}

1. 在「对话」的提交回执里保存任务 ID。提交状态未知时，使用「查询原提交」核对受理状态，查到任务时保存其 ID。 [提交回执与查询按钮](https://github.com/devnomad-byte/codant/blob/HEAD/packages/vscode/src/webview/panel-conversation.js#L97-L150) · [原提交查询](https://github.com/devnomad-byte/codant/blob/HEAD/packages/vscode/src/panel-draft-controller.ts#L711-L747)
2. 打开「蚁群」，点击「刷新蚁群」读取后台的当前工作集。可以查看蚁的 ID、蚁种、状态和动作，任务的状态和认领者，以及五类信息素的有效浓度和条数。「原匹配租约」目前留空，认领者字段可用于定位是谁领了任务。 [快照解码](https://github.com/devnomad-byte/codant/blob/HEAD/packages/vscode/src/panel-inspect-controller.ts#L67-L81) · [蚁群面板](https://github.com/devnomad-byte/codant/blob/HEAD/packages/vscode/src/webview/panel-inspect.js#L129-L168)
3. 「计划」读取当前会话的计划，「历史」读取所选会话或归档，「差异」捕获当前会话工作区的只读差异。要按任务 ID 查父子任务树、任务计划、协作证据或保留的文件成果，请在连接同一本机后台的终端按[任务追踪指南](../guide/terminal.md#trace-task)操作。 [会话计划读取](https://github.com/devnomad-byte/codant/blob/HEAD/packages/vscode/src/panel-read-controller.ts#L494-L533) · [会话历史读取](https://github.com/devnomad-byte/codant/blob/HEAD/packages/vscode/src/panel-read-controller.ts#L221-L234) · [工作区差异读取](https://github.com/devnomad-byte/codant/blob/HEAD/packages/vscode/src/panel-inspect-controller.ts#L131-L178)

## 信任与重连 {#trust}

- 桥记录和 Bearer 凭证由扩展宿主处理。网页只接收面板展示的数据，IDE 桥拒绝带 `Origin` 的 WebSocket 握手。记录留在本机，选择来源为终端刚返回的文件。受信任工作区下，扩展从用户全局设置读取已选记录路径。依据见 `packages/vscode/src/bridge-client.ts`、`packages/vscode/src/extension.ts`、`packages/api/src/ide-record-reader.ts` 和 `packages/api/src/ide-bridge-owner.ts`。
- VS Code 受限模式只允许本机桌面宿主显式选择桥记录并只读查看历史。发送消息、操作会话、引用文件和处理审批需要受信任工作区。依据见 `packages/vscode/package.json` 的 `untrustedWorkspaces` 和 `packages/vscode/src/bridge-client.ts` 的 `READ_ONLY_HISTORY_METHODS`。
- 后台实例变化或记录失效时，重新选择新桥输出的记录。提交受理状态未知时，使用面板的原操作查询入口在原会话查回回执。依据见 `packages/vscode/src/bridge-client.ts` 和 `packages/vscode/src/panel-originals-controller.ts`。

## 从源码打包 VSIX {#build-vsix}

从 Codant 源码仓库根目录运行构建器。下面以 Windows x64 为例，输出路径的父目录须已存在，最后一级目录需全新。目标需要匹配本机已经安装的原生依赖及对应许可证。依据见 `packages/vscode/esbuild.mjs`、`packages/vscode/delivery-output.mjs` 和 `packages/vscode/delivery-assets.mjs`。

```powershell
node packages/vscode/esbuild.mjs --output "C:\CodantBuild\codant-win32-x64-001" --target win32-x64 --publisher codant-local --vsix
```

生成后，在 VS Code 扩展视图选择「从 VSIX 安装」，选中本地文件。其它本机工具如需直接发送 JSON-RPC，可从 [stdio 接入](./stdio.md)开始。相应实现见 `packages/vscode/delivery-vsix.mjs` 和 `packages/api/src/bridge.ts`。
