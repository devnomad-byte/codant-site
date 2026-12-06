# 故障排查

先确定问题在哪一段出现。命令入口、后台连接、模型请求和沙箱执行可以分别检查。下面的只读检查也可用于收集多人能够核对的诊断结果。

## 终端找不到 Codant {#installation}

安装后重新打开终端，查看 `codant --version`。在 PowerShell 用 `Get-Command codant` 查看实际命中的入口，在 Linux shell 可用 `command -v codant`。如有多个安装，先核对当前执行文件的路径和版本。Linux 安装器会提示如何设置 `PATH`，Windows MSI 将程序入口添加到当前用户的 PATH。源码运行方式见[快速开始](./quickstart#source-build)。 [Windows MSI 用户 PATH 配置](https://github.com/devnomad-byte/codant/blob/HEAD/scripts/build-windows-msi.mjs) · [Linux 安装器](https://github.com/devnomad-byte/codant/blob/HEAD/scripts/unix-distribution/install.mjs)

如果命令可找到但交互界面未打开，检查当前终端是否支持 ANSI/VT，并且有可以交互的标准输入和标准输出。需要去掉启动动画时，可用 `codant --no-animation`。需要 ASCII 图案时，可用 `codant --ascii`。 [交互检测 `canInteract` 与显示选项](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/index.ts)

## 后台连接失败或协议版本不匹配 {#daemon}

`codant ping` 检查现有的后台。终端界面内的 `/status` 可以查看当前连接。若后台尚未启动，可用 `codant serve` 前台启动并读取错误，再在另一个终端运行 `codant ping`。连接同一后台的进程应使用同一个数据根。设置了 `CODANT_DATA_DIR` 时，确认每个入口使用相同的值。

升级后遇到协议不匹配时，确认客户端和后台来自预期的安装，再检查是否仍有旧后台在运行。若需要重启，在当前任务处理完毕后正常停止原后台。前台 `codant serve` 可用 `Ctrl+C` 停止，后台可用 `codant stop`。随后用正确版本再次启动并检查连通性。 [后台命令与帮助](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/index.ts) · [运行目录与连接端点](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/platform.ts)

## 模型目录为空或测试失败 {#model}

先运行 `codant model list` 查看当前终端能读到的配置和凭证状态。若还没有别名，在交互界面运行 `/model setup` 或用 `codant model discover <提供商>` 读取已运行服务的目录。模型发现和测试读取的是后台的配置及环境。如目录结果打印的后台配置路径与预期不同，先核对后台的启动环境和 `CODANT_CONFIG_FILE`。

对已配置的模型运行 `codant model test <别名>`。按结果区分鉴权、超时或单项能力失败。模型 ID 应使用当前服务列出的实际 ID。更换凭证或端点后，从相应环境启动后台，并使用固定输入重新检查。 [模型发现与测试](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/model.ts) · [模型能力检查](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/model/smoke.ts)

## 文件写入、命令或网络请求受限 {#sandbox}

用 [权限指南](./permissions) 定位阻塞的环节。先检查当前会话模式和原任务的权限上限，再核查是否有待处理的审批。只读诊断可以从实际项目目录运行。

```sh
codant sandbox status --offline
codant sandbox resources --offline --limit 10
```

离线诊断读取本机状态，后台的实际运行状态仍未确认。已启动后台时，可另用 `codant sandbox status` 和 `codant network status` 读取在线结果。工具网络策略和模型供应商的连接分别排查。Windows 如果报告首次安装尚未完成，可按提示显式运行 `codant sandbox setup` 并处理系统授权。 [沙箱命令与覆盖范围](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/sandbox-args.ts) · [在线工具网络查询](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/network-command.ts)

## 任务输入结果或改动不明 {#task-state}

若后台重连后受理状态仍待确认，保留并查回原提交 UUID。终端界面用 `/ants --submission <UUID>`，命令行用 `codant task show --submission <UUID>`。已知道任务 ID 时，可以直接查看任务和证据。

```sh
codant task show TASK_ID
codant task evidence TASK_ID
codant task changes TASK_ID
```

把 `TASK_ID` 换成原任务 ID。需要查看实时工作区差异时使用 `/diff`。对于任务中断后的调查，使用所记录的改动和验收证据核对实际完成的动作。 [原提交及任务查询](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/task.ts) · [终端接收回执](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/daemon-submission.ts)

## VS Code 侧栏未连接 {#vscode}

确认本机 VS Code 和已安装的实验性扩展符合[扩展要求](../integration/vscode.md#requirements)。在本机运行 `codant serve --ide` 并保持原终端运行。在侧栏点击「选择桥记录」，选择本次命令输出的 `ide-bridge-UUID.json`。IDE 桥重启后，重新选择本次返回的记录。桥记录及其凭证留在本机。要发消息和操作会话，请打开受信任的工作区。多根工作区中还需选择会话所属的文件夹。

如果在编写自己的本机客户端，可以先用 [stdio 连接教程](../integration/stdio) 核对基本后台行为，再诊断 WebSocket 配置。 [VS Code 连接步骤](../integration/vscode.md#connect)

## 收集可分享的诊断 {#logs}

在线的日志命令只查询已运行的后台。希望读取本机历史时，可用下面的离线命令。在列表返回后，把 `FILE_ID` 换成要读的条目 ID。

```sh
codant logs status --offline
codant logs list --kind daemon --limit 10 --offline
codant logs read FILE_ID --offline
```

`logs list` 支持 `--kind model|daemon|network` 及任务或请求 ID 筛选。即使当前页没有匹配项，也可能有 `nextCursor`，此时保留原筛选参数继续。报告故障时提供 Codant 版本、操作系统、触发步骤、相关结果和所需复现条件。分享前去除密钥、桥记录、私密路径和项目内容。 [日志查询 `runLogsCommand`](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/logs-command.ts) · [输出脱敏 `redactEventText`](https://github.com/devnomad-byte/codant/blob/HEAD/packages/api/src/event-redaction.ts)

[使用指南总览](./overview) · [诊断模型配置](./models) · [权限、审批与沙箱](./permissions)
