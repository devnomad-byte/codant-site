# 权限、审批与沙箱

在 Codant 中，会话权限、命令审批、文件沙箱和工具网络策略分别约束具体操作。选择会话模式后，后台仍会在执行时检查该操作适用的其他边界。

## 选择会话模式 {#modes}

默认模式为 `confirm`。启动时用 `codant --mode <模式>` 设置，也可在终端界面内输入 `/mode <模式>`。

| 模式 | 行为 |
| --- | --- |
| `plan` | 使用只读工作区工具调查。文件写入、shell、网页和外部 MCP 工具会被拒绝。 |
| `confirm` | 读取工作区无需额外确认。文件写入、shell、网页和外部 MCP 工具会进入相应审批。 |
| `auto` | 在允许的工作区内自动编辑文件。符合只读安全命令判定的 shell 命令可直接运行，其他命令按审批处理。 |
| `full` | 会话模式默认放行常规操作。适用的工作区、命令、沙箱和网络约束继续生效。 |

对于需要了解代码和测试的数据调查，先用 `plan` 取得文件线索。需要审核具体写入时，用 `confirm` 发起一项带范围和验收要求的任务。 [权限矩阵 `checkPermission`](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/ant/permission.ts) · [终端模式参数](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/index.ts)

## 审批当前操作 {#approvals}

审批面板显示待决操作。当工具动作需要确认时，按界面给出的选项审核原操作，关注命令、路径和目标工作区。收到中断或拒绝结果后，使用任务详情和差异核对已经发生的变化。非交互 `codant exec` 遇到需要用户审批的操作会拒绝该操作，因此只读自动化可显式使用 `--mode plan`。

在支持权限上限的会话中，已接收任务的有效模式受当时记录的执行上限约束。提高会话模式后，新提交的任务使用新的会话设置，已接收任务仍按其原上限与当前模式中更严格的一档执行。 [执行上限计算 `SessionPermissionModes`](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/ant/session-permission-modes.ts) · [非交互审批行为](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/index.ts)

## 查看与撤销命令规则 {#command-rules}

持久命令规则来自原命令的审批流程。它按照精确命令、逻辑与物理工作区以及执行目录匹配，可以跨会话生效。

```text
/rules list
/rules revoke <规则 UUID>
```

终端外可用 `codant rules list` 和 `codant rules revoke <规则 UUID>`。撤销对后续派发生效。对已经开始的命令，使用对应任务的中断操作管理其生命周期。列表带有游标，规则变更后从首页重新读取。 [命令规则帮助和回执](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/rules-command.ts)

## 检查本机沙箱 {#sandbox}

在实际项目目录执行 `codant sandbox status --offline`，可不启动后台并读取本机安装及隔离诊断。在线的 `codant sandbox status` 和 `codant sandbox resources` 查询已运行的后台。可用 `--workspace <绝对路径>` 指定要检查的项目。资源列表有下一页时，继续使用返回的 `nextCursor`，并保留原工作区和分页限制。

Windows 首次初始化可显式运行 `codant sandbox setup`。系统可能显示 UAC。离线输出描述本机已知安装状态，运行时隔离能力仍需按目标平台与工作区核对。 [沙箱参数与离线语义](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/sandbox-args.ts) · [平台隔离诊断 `SandboxDiagnostics`](https://github.com/devnomad-byte/codant/blob/HEAD/packages/api/src/sandbox-diagnostics.ts)

## 查看工具网络状态 {#tool-network}

`codant network status` 读取当前后台的工具网络策略。工具网络通过用户配置的 `[sandbox.network]` 设置，模式包括 `off`、`proxy` 和 `full`。修改后会在重启后台时加载。即使网络模式允许连接，命令审批与文件沙箱仍分别判定。模型提供商请求和 MCP 连接使用各自的通道。

本地会话与任务记录默认存放在 `~/.codant`。模型提供商和获准的外部工具可能接收授权范围内的项目上下文。连接第三方服务时，根据其数据处理要求选择工作范围。 [工具网络命令](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/network-command.ts) · [网络配置定义](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/model/config.ts) · [模型配置与请求实现](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/model/client.ts)

## 管理屏幕与剪贴板授权 {#desktop-access}

这两项宿主能力使用单独的交互授权。用 `/computer help` 查看终端入口。命令行中可用 `codant computer help` 查看授权、状态与停止命令。进行授权时，需要在本机交互终端确认，并保持原授权连接。

要核对或撤回某个会话的权限，可以用 `codant computer status --session <会话 ID>` 或 `codant computer revoke --session <会话 ID>`。 [宿主能力命令与授权范围](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/computer.ts)

[终端工作流](./terminal) · [沙箱与后台故障排查](./troubleshooting#sandbox) · [使用指南总览](./overview)
