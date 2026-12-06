# 贡献与反馈

Codant 是个人维护的项目。读者可以通过产品仓库提交问题和补丁。站点内容、链接和演示的问题可在独立的官网仓库跟进。[产品 Issues](https://github.com/devnomad-byte/codant/issues) · [官网仓库](https://github.com/devnomad-byte/codant-site)

## 怎样提交反馈 {#feedback}

普通反馈请附上 `codant --version` 的结果、操作系统与处理器架构、使用的入口（TUI、VS Code 或接入程序）、操作步骤、预期结果与实际结果。如果问题发生在某个任务上，可以附脱敏后的状态或日志片段。环境变量、模型密钥、会话内容和个人路径应先检查并去掉敏感信息。[项目反馈说明](https://github.com/devnomad-byte/codant/blob/HEAD/README.zh-CN.md) · [故障排查](../guide/troubleshooting)

发现可能影响安全的问题时，先查看产品仓库的 Security 页是否提供私密报告入口。缺少私密入口时，可用不含漏洞细节或秘密的 issue 请求建立私密沟通渠道。

## 在哪里读代码 {#source-tree}

| 目录 | 相关代码与文档 |
| --- | --- |
| `packages/core` | 信息素总线、任务卡、调度器、蚁种配置、模型、工具权限和沙箱。先看[信息素总线](../architecture/pheromone)。 |
| `packages/api` | 本机后台、任务运行时、JSON-RPC 协议与方法注册。先看[任务接口](../reference/tasks)。 |
| `packages/cli` | CLI 命令和 TUI 界面组件。先看[终端任务与会话](../guide/terminal)。 |
| `packages/ui` | 供界面使用的客户端与协议类型导出。先看[源码包分工](./source-code#packages)。 |
| `packages/sdk` | TypeScript 客户端封装和传输接缝。先看[使用 TypeScript SDK](../integration/sdk)。 |
| `packages/vscode` | Extension Host、IDE 桥连接、Webview 面板。先看[VS Code 接入](../integration/vscode)。 |

想从一项任务追到具体实现和测试，可以从 [Codant 源码导读](./source-code) 入手。各包入口和依赖见[源码目录](https://github.com/devnomad-byte/codant/tree/HEAD/packages)。

## 如何准备改动 {#development}

1. 用最小项目或最短操作步骤复现问题，把改动缩小为可以独立验证的一项行为。
2. 按[源码构建步骤](../guide/quickstart#source-build)准备环境。修改协议时定位请求的 schema 和方法注册，修改调度时同时检查认领、超时和完成条件。
3. 按仓库要求验证改动涉及的行为。涉及协议或生命周期的验证优先用实际 IPC 或子进程。提交说明写清最终行为、验证结果及待验证项。

可用的构建和检查脚本见[根目录 package.json](https://github.com/devnomad-byte/codant/blob/HEAD/package.json)。
