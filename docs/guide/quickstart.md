# 快速开始

在项目目录启动 Codant 码蚁，配置模型，然后提交一项只读任务。你可以在终端查看任务进度和蚁群分工。

## 安装 0.0.1 预览版 {#install}

发行包面向 **Windows 10/11 x64** 和 **Linux x64**。发行页提供两个安装包和 `SHA256SUMS` 校验文件。 [GitHub 发行页](https://github.com/devnomad-byte/codant/releases/tag/v0.0.1)

### Windows x64 {#windows-x64}

安装目标为 Windows 10 x64 1809 或更新版本，以及 Windows 11 x64。下载 `Codant-Windows-x64.msi` 后，在下载目录计算文件的 SHA-256 并与 `SHA256SUMS` 的同名条目核对。

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath .\Codant-Windows-x64.msi
```

双击 MSI 完成安装，再打开一个新终端。首次启动时按提示完成本机沙箱初始化，Windows 可能要求管理员确认。 [Windows 安装说明](https://github.com/devnomad-byte/codant/blob/HEAD/scripts/windows-distribution/README-MSI.txt)

### Linux x64 {#linux-x64}

下载 `codant-linux-x64.tar.gz`，在下载目录计算 SHA-256 并与 `SHA256SUMS` 的同名条目核对，然后解压。

```sh
sha256sum codant-linux-x64.tar.gz
tar -xzf codant-linux-x64.tar.gz
```

进入包含 `install.sh` 的目录，运行安装脚本并按提示设置 `PATH`。脚本使用归档内附带的 Node 运行时。 [Linux 安装脚本](https://github.com/devnomad-byte/codant/blob/HEAD/scripts/unix-distribution/install.sh)

```sh
sh install.sh
```

### 确认安装 {#verify-installation}

在新终端查看版本。如果终端找不到 `codant`，检查安装目录是否已加入 `PATH`。

```sh
codant --version
```

## 从源码构建 {#source-build}

仓库有 Windows、Linux 和 macOS 的源码构建入口。使用 **Node.js 22.23.4** 和 **pnpm 10.34.5**，在 Codant 源码根目录执行下面的命令。 [项目构建说明](https://github.com/devnomad-byte/codant/blob/HEAD/README.zh-CN.md#快速开始)

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm codant --version
```

原生工具使用 Rust 1.95.0 和对应平台的构建工具，通过 `pnpm build:native` 构建。Windows x64 还需要准备清单中的固定版本 Git/WASI 输入。准备好原生工具后，可在 Bun 已加入 `PATH` 的环境运行 `pnpm build:binary` 构建独立程序。 [原生构建说明](https://github.com/devnomad-byte/codant/blob/HEAD/README.zh-CN.md#安装发行版) · [Windows 构建输入清单](https://github.com/devnomad-byte/codant/blob/HEAD/scripts/windows-git-release-inputs.json)

## 启动终端并配置模型 {#configure-model}

在你准备查看的 Git 仓库中打开支持 ANSI/VT 的交互式终端，例如 Windows Terminal。已安装的版本运行 `codant`。源码构建可用下面的命令，把示例路径换成产物的实际绝对路径。 [CLI 入口](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/index.ts) · [源码启动方式](https://github.com/devnomad-byte/codant/blob/HEAD/README.zh-CN.md#快速开始)

```sh
node "/absolute/path/to/codant/packages/cli/dist/index.js"
```

在 Codant 的输入框运行 `/model setup`。按向导配置模型提供商和凭证，选择要用的模型，再选「显式运行固定检查」。检查通过后，继续设置别名和默认模型选项，然后选择「确认保存上述已测试候选」。看到保存结果后再继续。 [模型配置指南](./models.md) · [向导选项源码](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/model-setup-state.ts)

```text
/model setup
```

在常规交互终端中，Codant 默认显示中文。`codant --ascii` 启用 ASCII 图案和英文设置、会话及审批控件，部分后台消息仍使用原文。模型设置向导内可按 `Ctrl+L` 切换语言。英文 Windows 的传统 CMD 可能会自动使用英文 ASCII 界面。 [终端选项](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/index.ts) · [向导语言提示](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/model-setup-view.ts) · [Windows 安装说明](https://github.com/devnomad-byte/codant/blob/HEAD/scripts/windows-distribution/README-MSI.txt)

实验性 VS Code 扩展目前使用中文面板标签。仓库提供从源码构建 VSIX、在本机安装及连接同一个 Codant 后台的步骤。 [VS Code 扩展说明](https://github.com/devnomad-byte/codant/tree/HEAD/packages/vscode)

## 提交第一个只读任务 {#first-task}

在 Codant 终端界面逐条输入下面的命令。`/mode plan` 将工作区操作切换为只读。示例任务要求给出项目入口、调用路径和相关测试，方便你核对调查结果。 [权限模式](https://github.com/devnomad-byte/codant/blob/HEAD/README.zh-CN.md#权限)

```text
/mode plan
```

计划模式生效后，提交调查任务。

```text
/task 找出当前项目的入口文件，列出关键调用路径和相关测试。
```

收到任务回执后，打开蚁群面板。

```text
/ants
```

`/ants` 显示蚁群和任务进度。知道任务 ID 后，可用 `/ants <任务 ID>` 查看具体任务。 [任务命令](https://github.com/devnomad-byte/codant/blob/HEAD/README.zh-CN.md#快速开始)

![Codant 终端蚁群面板中的示例任务、蚁种分组和信息素浓度](../../assets/codant-tui.webp)

*Codant 终端蚁群面板，使用演示数据。*

| 命令 | 用途 |
| --- | --- |
| `/task <目标与验收要求>` | 提交一项需要跟踪的任务。 |
| `/ants changes <任务 ID>` | 查看指定任务记录的文件改动。 |
| `/diff` | 查看当前工作区的差异。 |
| `/sessions`、`/resume` | 浏览或恢复会话。 |
| `/help` | 查看当前版本支持的终端命令。 |

## 深入了解 {#next-steps}

- [跟踪终端任务和会话](./terminal)
- [跑一项带可信检查的围猎任务](./hunt)
- [配置模型与凭证](./models)
- [理解权限、审批与沙箱](./permissions)
- [蚁群如何分工与交接](../architecture/swarm)
- [通过 stdio 连接本机后台](../integration/stdio)
- [在 VS Code 接入本机后台](../integration/vscode)
