# 跑一项围猎任务

围猎是把目标交给本地蚁群执行的 CLI 入口。它使用配置好的模型，并把任务和验收记录留在本地后台。先完成[模型设置](./quickstart#configure-model)，在项目目录打开交互式终端。不同构建的功能可能不同，可以先用 `codant --help` 确认当前版本的围猎选项。 [CLI 入口](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/index.ts#L376) · [围猎参数](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/hunt-arguments.ts)

想从零开始做一遍，可以先创建示例项目，沿同一个任务 ID 查看候选、验收和交付。[跟完一次围猎](./hunt-walkthrough)

## 先选交付物 {#deliverable}

| 目标 | 入口 | 你可以核对的结果 |
| --- | --- | --- |
| 调查代码或解释行为 | `codant hunt --answer "你的调查目标"` | 一份解答。后台在交付前确认本次执行没有改变工作区。 |
| 修改文件并验收 | `codant hunt --check 检查ID "你的修改目标"` | 任务、候选差异、选定检查和发布记录。检查 ID 来自当前用户配置。 |

例如，先调查一个配置字段的读取路径。任务描述给出要找的文件或行为，能让结论更容易核对。

```sh
codant hunt --answer "找出项目读取默认编码的入口，列出配置字段、相关文件和覆盖该行为的测试。"
```

是否派出子蚁取决于实际任务与派工条件。回答型围猎在未选择检查时可以沿只读答复路径收束。文件交付还要经过候选审查和检查。 [回答与文件路径](https://github.com/devnomad-byte/codant/blob/HEAD/packages/api/src/scout-execution.ts#L739) · [派工条件](../architecture/pheromone#dispatch-decision)

## 配置一个可复现的检查 {#trusted-check}

假设一个测试用 Git 项目里已有 `settings.json`，根对象含有 `"encoding": "latin1"`。这次只修改这个字段。打开 Codant 的**用户配置文件**，默认路径是 `~/.codant/config.toml`。将下面的配置追加进去，再把 `project_roots` 换成测试项目的实际绝对路径。例子中的 TOML 单引号保留 Windows 路径里的反斜杠，项目内路径用 `/` 分隔。 [配置加载](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/model/config.ts) · [检查配置格式](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/model/hunt-check-config.ts)

```toml
[[hunt_checks]]
id = "verify-encoding"
checker = "artifact"
project_roots = ['D:\work\codant-demo']
input_paths = ["settings.json"]

[[hunt_checks.conditions]]
kind = "json"
path = "settings.json"
pointer = "/encoding"
condition = { operator = "equals", value = "UTF-8" }
```

这个 `artifact` 检查直接读取候选中的 JSON，核对 `/encoding` 的值。它只验证定义的字段。项目文件可以推荐检查，实际选择的 ID 必须来自用户配置，后台会核对项目根并在执行前固定检查计划。 [JSON 条件实现](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/ant/hunt-check-artifact.ts) · [检查计划 `freeze`](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/ant/hunt-check-plan.ts#L204)

## 提交改动并查看证据 {#workspace-change}

在刚配置的项目目录运行下面的命令。需要审批时，交互终端会显示待决动作和预览。文件成果先形成候选差异，后台对同一份候选记录兵蚁审查和选定检查，通过后才可能进入工作区发布。 [围猎终端审批](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/hunt-approval.ts) · [执行、验收与发布](../architecture/execution)

```sh
codant hunt --check verify-encoding "仅把 settings.json 的 encoding 字段改为 UTF-8，保留其他字段，不改其他文件。"
```

把下面的 `TASK_ID` 换成这次提交的任务 ID。用 `show` 对照任务状态，用 `evidence` 看验收记录，用 `changes --source delivered` 核对记录为已交付的文件。还可以在 TUI 输入 `/ants changes TASK_ID`。 [任务命令](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/task.ts) · [文件成果筛选](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/task-change-args.ts)

```sh
codant task show TASK_ID
codant task evidence TASK_ID
codant task changes TASK_ID --source delivered
```

## 遇到失败或只有候选时 {#inspect-outcome}

- **找不到检查 ID**。检查是否写入 Codant 实际读取的用户配置，并核对 `project_roots` 与命令运行目录对应的项目根。
- **检查没通过或发布未确认**。先查验收记录，再用 `codant task changes TASK_ID --source candidate` 检视保留的候选（若有）。候选记录和已交付记录对应不同阶段。
- **想接着用已有成果**。在同一项目先用 `codant task artifacts --task TASK_ID` 查看保留工件。工作区围猎支持 `--from-task`。如果原任务有多份保留成果，需要用 `--from-artifact` 选定原工件，运行时仍会核对来源和现场。

详见[配置与状态排查](./troubleshooting#task-state)、[原候选工件核验](https://github.com/devnomad-byte/codant/blob/HEAD/packages/api/src/hunt-artifact-reuse.ts#L160)和[任务取消与历史](./terminal#review)。
