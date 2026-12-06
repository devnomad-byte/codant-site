# 蚁群通信与项目记忆

任务进行时，智能体可以通过信息素留下影响调度的线索，也可以把具体问题发给同一任务树里的协作者。任务或会话结束后，保育蚁可从有来源记录的工作中提取经验，供同一项目的后续工作查阅。 [五种蚁种](./castes.md) · [信息素总线](./pheromone.md)

## 信息素、邮箱和记忆各自记录什么 {#coordination-channels}

| 机制 | 用途 | 示例 |
| --- | --- | --- |
| [信息素总线](./pheromone.md#signals-and-ttl) | 在任务卡上留下带强度和有效期的信号，供调度判断 | 侦察已有进展，记录一条 `trail`。 |
| 任务邮箱 | 给有权限的具体任务传递文字，并保留受理和投递证据 | 两项并行子任务都在运行时，一项向同级任务说明它发现的入口文件。 |
| 项目记忆 | 从已核验的工作来源提取可复用信息，供后续会话或任务检索 | 提取该项目导入路径的测试约定。 |

## 给同一任务树的协作者发消息 {#task-mailbox}

启用了协作工具的执行者可以用 `list_collaborators` 查看同一任务树里的直接父任务、直接子任务和同级任务。列表会标出目标当前能否接收。`send_message` 按目标任务 ID 排队发送最多 4 KiB 的 UTF-8 正文。发送权限绑定当前执行的租约和世代。队列投递会等待原接收者自己的执行流程，消息内容也不会获得用户授权。 [协作工具定义](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/ant/collaboration.ts#L33) · [目标与发送校验](https://github.com/devnomad-byte/codant/blob/HEAD/packages/api/src/scout-collaboration.ts#L108)

发送时指定 UUID 格式的 `requestId`。同一发送世代内，重复提交相同 ID、目标和正文会返回原记录，换目标或正文则被拒绝。用 `message_receipt` 查询原受理结果。目标没有可接收的原执行者时，回执显示 `recipient-unavailable`，原内容留在任务证据中。要判断消息是否确实进入了工作上下文，可按下面的阶段核对。 [发送及回执查询](https://github.com/devnomad-byte/codant/blob/HEAD/packages/api/src/scout-collaboration.ts#L142)

| 回执阶段 | 已确认的事实 |
| --- | --- |
| `accepted` | 原消息已经持久写入协作证据，入队结果可能尚未确认。 |
| `queued` | 消息进入原接收者的邮箱队列。 |
| `recorded` | 消息写入接收方原始历史。 |
| `model-request` | 接收方的实际模型请求包含消息的一部分或全文，原响应已保存。回执列出可见字节数和正文总字节数。 |

子任务结束时，后台也可以经同一邮箱向直接父任务登记终态通知。父任务的原执行已结束时，通知留在任务证据中。子任务的验收和成果仍可从任务卡及交付记录核对。 [终态通知处理](https://github.com/devnomad-byte/codant/blob/HEAD/packages/api/src/scout-collaboration.ts#L264)

如果你提交了任务，可以在终端用 `/ants <任务 ID>` 打开详情，再按 `m` 查看「协作消息/回执」。脚本也可以用 `codant task evidence <根任务 ID>` 读取根任务中的原始证据。收到模型回执后，仍用[执行与交付的验收条件](./execution.md#completion)核对工作成果。 [投递及历史确认](https://github.com/devnomad-byte/codant/blob/HEAD/packages/api/src/scout-collaboration.ts#L291) · [回执字段和证据入口](https://github.com/devnomad-byte/codant/blob/HEAD/packages/api/src/scout-message-evidence.ts#L199) · [终端详情按键](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/task-view.ts#L374)

## 保育蚁怎样留下项目记忆 {#project-memory}

后台从合格的任务终态记录或退出的会话中安排后台记忆作业。流水线核对来源身份和版本，生成有大小限制的记录视图，再请模型提取候选。候选经过整理和提交后才形成记忆卡。来源或当前范围发生变化时，提交前会重新核验。这项后台工作有自己的证据和结果，任务的原验收记录继续以交付流程为准。 [任务与会话调度](https://github.com/devnomad-byte/codant/blob/HEAD/packages/api/src/scout-memory.ts#L531) · [任务记忆处理](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/memory/task-pipeline.ts#L42) · [模型提取与整理](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/memory/pipeline.ts#L189)

自动提取的记忆归到来源项目。Codant 通常用解析后的确切工作区路径确定项目范围。Windows 上，只有能核验为同一个本机目录时，路径写法有差异的会话才可能使用同一范围。原会话或原任务的证据也必须支持这一范围，否则新候选仍限在确切路径范围内。根任务的直接子任务走共享范围时，还要核对原委派、父任务历史、子任务验收和产物证据。将另一个克隆放在不同目录下，便有了独立的项目范围。 [目录范围计算](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/memory/project-scope.ts#L40) · [会话范围核验](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/memory/pipeline.ts#L732) · [子任务来源校验](https://github.com/devnomad-byte/codant/blob/HEAD/packages/api/src/scout-memory-child.ts#L21)

## 查看、保存或关闭记忆 {#memory-controls}

以下命令在 Codant 终端界面里逐条输入。记忆开关对当前后台的所有连接生效，并在后台重启后保留。 [终端记忆命令](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/root-memory-command.ts#L105) · [查看和手动保存](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/inventory-commands.ts#L4)

| 操作 | 命令 |
| --- | --- |
| 浏览当前项目、用户级或全部记忆卡 | `/memory project`、`/memory user`、`/memory all` |
| 主动保存一条项目约定 | `/remember <内容>` |
| 主动保存跨项目的个人习惯 | `/remember --scope user <内容>` |
| 删除一张卡 | `/forget <完整卡片 ID>` |
| 停止后续记忆写入 | `/memory write off` |
| 停止后续模型检索和上下文注入 | `/memory read off` |

`/memory write off` 等待已受理的写入结算后生效。`/memory read off` 生效后，先前已进入会话的上下文仍然保留。后台进程的环境中设置 `CODANT_MEMORY=off` 会同时禁用记忆读写。删除单张记忆卡处理的是卡片和索引，任务证据、历史消息和已发送的模型请求各有自己的记录。 [开关生效顺序](https://github.com/devnomad-byte/codant/blob/HEAD/packages/api/src/scout-memory.ts#L409) · [环境变量与设置](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/memory/settings.ts#L7) · [删除卡片实现](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/memory/automatic-mutations.ts#L336)

记忆卡和索引保存在后台数据目录。提取和整理会向后台选用的模型发出请求，配置的是远程模型时，相应内容会发往该服务。生成供模型使用的记录视图时，流水线会遮盖可识别的路径。保存卡片时，另有针对常见密钥格式的遮盖规则。两类规则各自只覆盖匹配的模式。 [本地存储位置](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/memory/store.ts#L141) · [记忆模型调用](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/memory/model-call.ts#L36) · [记录视图与路径处理](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/memory/pipeline-candidates.ts#L84) · [卡片保存逻辑](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/memory/store.ts#L436)
