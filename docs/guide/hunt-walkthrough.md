# 从一项改动读懂围猎

这个实操把两个文本入口的默认编码从 `latin1` 改为 `UTF-8`，并保留调用方显式指定编码的行为。用同一个任务 ID 核对实际改动、验收证据和交付记录，再在另一个测试仓库里复现检查失败。

先准备 Git、Node.js 和已配置模型的 Codant。本页按当前开发树的命令与检查设置编写。开始前用 `codant --version`、`codant --help` 确认本机版本，确认具备 `hunt --check`、`task evidence` 和 `task changes`。围猎命令在支持交互审批的终端中运行。[安装与模型设置](./quickstart) · [围猎命令说明](./hunt)

## 准备独立的测试仓库 {#prepare-demo}

<a href="../hunt-walkthrough/create-demo.mjs" download>下载示例生成器 create-demo.mjs</a>，将它放在你准备用来存放两个测试仓库的父目录，打开终端进入这个目录。生成器要求目标目录尚不存在。

```sh
node create-demo.mjs codant-hunt-demo
cd codant-hunt-demo
git init -q
node -e "require('node:fs').writeFileSync('.git/codant-demo-exclude', '')"
git config --local core.excludesFile .git/codant-demo-exclude
git add -- import-options.json export-options.json text-io.mjs verify.mjs
git -c user.name="Codant Demo" -c user.email=demo@example.invalid -c commit.gpgsign=false commit -qm baseline
node verify.mjs latin1
git rev-parse --show-toplevel
```

`import-options.json` 和 `export-options.json` 各管一个入口的默认编码。`text-io.mjs` 实际读写文件，并让显式参数优先。`verify.mjs` 用临时文件核对导入解码和导出字节，分别测试默认编码与显式的 `latin1`、`utf16le`，检查结束后清理这些临时文件。

示例将 `core.excludesFile` 指向仓库自己的空文件，使 Codant 捕获 Git 基线时无需读取用户目录里的全局忽略文件。这项设置只对新建的示例仓库生效。

## 登记候选检查 {#configure-check}

在 Codant 用户配置中追加下面的检查，默认文件为 `~/.codant/config.toml`。如已自定义数据目录，配置文件位于 `CODANT_DATA_DIR` 下。显式设置的 `CODANT_CONFIG_FILE` 优先。把 `project_roots` 改为刚才 `git rev-parse` 输出的绝对路径。Linux 或 macOS 也用当前测试仓库的实际路径。

```toml
[[hunt_checks]]
id = "verify-utf8-defaults"
checker = "artifact"
project_roots = ['D:/work/codant-hunt-demo']
input_paths = ["import-options.json", "export-options.json"]

[[hunt_checks.conditions]]
kind = "json"
path = "import-options.json"
pointer = "/defaultEncoding"
condition = { operator = "equals", value = "UTF-8" }

[[hunt_checks.conditions]]
kind = "json"
path = "export-options.json"
pointer = "/defaultEncoding"
condition = { operator = "equals", value = "UTF-8" }
```

后台在执行前固定所选检查，在候选里读取两份 JSON 并核对字段。`node verify.mjs` 是后续独立运行的行为验证，覆盖实际字节与显式覆盖参数。[可信检查与项目根](./hunt#trusted-check)

## 提交围猎并核对审批 {#run-hunt}

在 `codant-hunt-demo` 目录执行下面的命令，保存受理消息里的完整任务 ID。

```sh
codant hunt --check verify-utf8-defaults "只把 import-options.json 和 export-options.json 的 defaultEncoding 改为 UTF-8，保留显式编码覆盖行为，其余文件保持原样。"
```

两个文件的修改范围可以拆分。后台是否派出子任务取决于执行时的委派、预算、容量和文件范围。如果出现候选写回审批，确认预览只改动指定的两个字段，再批准本次写回。[受限并行与候选交付](../architecture/design#bounded-parallelism) · [审批与回执](../architecture/execution#approval-and-publication)

## 从任务 ID 核对工作区和证据 {#inspect-evidence}

把 `TASK_ID` 换成这一次围猎的完整任务 ID。

```sh
codant task show TASK_ID
codant task evidence TASK_ID
codant task changes TASK_ID --source delivered
git status --short
git --no-pager diff -- import-options.json export-options.json
node verify.mjs
```

| 观察位置 | 如何核对 |
| --- | --- |
| 任务记录 | 看任务状态。有子任务时沿 `children` 查看范围与结果。若有派工决定，可在 `latestDecisions` 继续查原因。 |
| 验收证据与已交付成果 | 检查这次记录是否包含候选审查、所选检查与写回结果。若证据返回 `nextCursor`，用 `codant task evidence TASK_ID --cursor CURSOR` 接着查。 |
| Git 与行为验证 | `git status --short` 应只列出两个配置文件，差异各把 `latin1` 改为 `UTF-8`。`node verify.mjs` 成功退出才说明这次独立验证覆盖的导入、导出和显式覆盖行为符合预期。 |

在 Codant 交互终端，可以用 `/ants TASK_ID` 打开同一任务。在 VS Code 连上同一个后台后，打开「蚁群」并点击「刷新蚁群」。如果该任务仍在当前工作集中，可以按 ID 对照状态。查已归档的验收或交付，仍使用上面的任务查询命令。开发自己的本机界面时，可以沿只读观察器示例接入。[终端跟踪任务](./terminal#trace-task) · [VS Code 蚁群面板](../integration/vscode#trace-task) · [开发只读任务观察器](../integration/observer)

## 复现一次失败的检查 {#failed-check}

回到示例生成器所在的父目录，把第一步的 `codant-hunt-demo` 改成 `codant-hunt-fail`，重做建仓、提交基线和 `node verify.mjs latin1`。让成功案例保留上一轮的工作区与任务记录。

在同一个 Codant 用户配置里追加下面的**实验检查**，将 `project_roots` 换成第二个仓库的绝对路径。这个检查同时要求导入配置的同一个字段等于 `UTF-8` 和 `utf16le`。一旦检查运行，至少一条条件会失败。

```toml
[[hunt_checks]]
id = "reject-utf8-defaults"
checker = "artifact"
project_roots = ['D:/work/codant-hunt-fail']
input_paths = ["import-options.json", "export-options.json"]

[[hunt_checks.conditions]]
kind = "json"
path = "import-options.json"
pointer = "/defaultEncoding"
condition = { operator = "equals", value = "UTF-8" }

[[hunt_checks.conditions]]
kind = "json"
path = "import-options.json"
pointer = "/defaultEncoding"
condition = { operator = "equals", value = "utf16le" }

[[hunt_checks.conditions]]
kind = "json"
path = "export-options.json"
pointer = "/defaultEncoding"
condition = { operator = "equals", value = "UTF-8" }
```

在第二个仓库提交相同的改动目标，用这次新受理的 `FAILED_TASK_ID` 查询。

```sh
codant hunt --check reject-utf8-defaults "只把 import-options.json 和 export-options.json 的 defaultEncoding 改为 UTF-8，保留显式编码覆盖行为，其余文件保持原样。"
codant task show FAILED_TASK_ID
codant task evidence FAILED_TASK_ID
codant task changes FAILED_TASK_ID --source candidate
codant task changes FAILED_TASK_ID --source delivered
git status --short
node verify.mjs latin1
```

走到检查失败时，交付会在写回前停止。应能核对未通过的检查记录，并在有保留成果时查看候选差异。已交付列表应为空，第二个仓库仍应通过 `latin1` 基线验证。如果任务先停在模型、审批或候选生成阶段，先用任务状态和证据定位停在哪一步。[检查失败与候选查询](./hunt#inspect-outcome) · [围猎执行源码导读](../project/source-code#hunt-lifecycle)

如果 Windows 上的任务状态显示原生隔离启动失败，先用当前任务 ID 查看失败记录，再检查本机沙箱状态。[检查本机沙箱](./permissions#sandbox)
