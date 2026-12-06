# 模型配置

Codant 通过模型别名选择提供商、接口协议和模型 ID。安装后先在模型向导完成配置，再用固定输入的连接检查确认提供商可用。

## 首次配置 {#setup}

在 Codant 的终端界面输入 `/model setup`，也可从交互式终端运行 `codant model setup`。按向导选择提供商，按需输入凭证，再从目录选择模型或手动填入实际模型 ID。向导内可用 `Ctrl+L` 切换中文和英文。需要查询提供商预设、接口类型和凭证环境变量名时，运行 `codant model providers`。

选择「显式运行固定检查」。检查通过后，继续设置保存别名，决定是否将它设为全局默认。如果输入了新凭证，还需选择存储位置。最后选择「确认保存上述已测试候选」，并查看保存结果。 [向导选项](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/model-setup-state.ts) · [检查和保存逻辑](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/model-setup-controller.ts)

本地服务已启动时，可以在另一终端用 `codant model discover ollama` 或 `codant model discover lmstudio` 读取其目录。请先确认 Codant 后台已运行。发现结果中的别名供后续选择，服务列出某模型表示它对当前连接可见。实际对话能力应通过模型测试核实。 [模型命令 `runModelCommand`](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/model.ts) · [向导操作](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/model-setup-view.ts)

## 配置路径与选模范围 {#configuration}

用户模型配置默认在 `~/.codant/config.toml`。设置 `CODANT_DATA_DIR` 会改变默认的 `config.toml` 所在目录，`CODANT_CONFIG_FILE` 指定的文件优先于这两种默认路径。在这份用户配置里定义提供商、模型别名和 `default_model`。项目的 `codant.toml` 可以通过 `[castes]` 将蚁种指向用户配置里的别名，例如 `worker = "my-model"`。源码入口为 `packages/core/src/model/config.ts` 的 `configFilePath`、`loadUserConfig` 和 `loadProjectConfig`。

| 操作 | 作用范围 |
| --- | --- |
| `codant model use <别名>` | 保存用户默认模型。所选别名必须在 `[models]` 中。 |
| 终端内 `/model` 或 `/model <别名>` | 打开选模面板，选择并确认当前会话使用的模型。 |
| 终端内 `/model --inherit` | 打开当前会话的恢复继承选项，确认后先读取项目的 `worker` 映射，再使用用户默认模型。 |
| `codant exec --model <别名> "提示词"` | 为本次非交互执行指定模型。 |

终端会话优先使用已生效的会话选择，其次读取会话所用工作区的 `codant.toml` 中的 `[castes].worker`，最后使用用户配置的 `default_model`。`codant exec` 按 `--model`、执行工作目录的 `[castes].worker`、`default_model` 的顺序选模。源码入口为 `packages/core/src/ant/session-model-selection.ts` 的 `SessionModelSelections.target` 和 `packages/api/src/exec-runtime.ts` 的 `ExecRuntime`。

用 `codant model list` 离线核对当前命令行能读到的别名、提供商／模型 ID、协议和凭证来源，星号标记用户默认模型。确认终端会话实际选中的模型时，打开 `/model`，查看面板上的当前别名、解析来源和后台回执。回执显示待确认时，可以在原会话按 `r` 查询原选择。源码入口为 `packages/api/src/model.ts` 的 `listModelsLocal`、`packages/cli/src/tui/model-view.ts` 的 `modelOverlay`，以及同目录的 `model-browser.ts`。

## 配置兼容接口 {#custom-endpoint}

对于兼容 OpenAI Chat Completions 的接口，可在用户配置里声明提供商和模型。下面的地址、模型 ID 和环境变量名都是示例值。将它们换成服务实际使用的值，并确保后台从受信任的环境读取凭证。

```toml
[providers.my-vendor]
type = "openai-chat-completions"
base_url = "https://api.example.com/v1"
api_key_env = "MY_VENDOR_KEY"

[models.my-model]
provider = "my-vendor"
model = "actual-model-id"
origin = "manual"
```

提供商表决定接口协议和基础地址。模型表里的 `my-model` 是供 Codant 使用的别名，`model` 必须是提供商识别的真实 ID。配置变更后，用下文的固定输入检查验证该别名。 [提供商和模型配置模式](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/model/config.ts)

## 管理凭证 {#credentials}

对于启用凭证认证的提供商，Codant 优先读取已配置的环境变量，其次检查本地 `auth.toml` 中的密钥或系统凭证库标记。默认的认证文件是 `~/.codant/auth.toml`，可用 `CODANT_AUTH_FILE` 指定路径。认证文件中的密钥字段使用明文，凭证文件和可能含旧值的原文件备份都应限制访问。

`codant model login <提供商> --keyring` 使用系统凭证库，交互输入时会隐藏密钥。显式选用系统凭证库时，若凭证库不可用，命令会报错。可用 `codant model logout <提供商>` 管理已存的提供商凭证。将真实密钥留在受信环境或凭证存储中，避免把它们放进模型提示、命令参数或项目配置。 [凭证读取 `CredentialManager.resolve`](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/model/credential-manager.ts) · [登录与退出参数](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/model-credentials.ts) · [认证文件字段 `credentialSection`](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/model/auth-codec.ts)

## 验证模型连接 {#test}

模型发现和测试由正在运行的 Codant 后台执行。它使用自己的配置文件、环境变量和凭证。若刚在新终端修改环境变量，等当前任务妥善结束后，从带有正确环境的终端启动后台，再运行检测。

```sh
codant model list
codant model test my-model
```

把 `my-model` 换成当前的已配置别名。测试使用固定输入，依次报告普通回复、流式输出、工具调用、JSON 模式的通过、失败或超时。诊断连接时，先读取具体失败项，再核对服务地址、模型 ID、凭证以及模型的相应能力。 [发现和测试命令](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/model.ts) · [能力检查 `runSmoke`](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/model/smoke.ts)

## 处理图片输入 {#vision}

`codant model capabilities my-model` 显示图片能力声明。已确认提供商支持对应模型的图片输入时，可以用 `codant model capabilities my-model --vision on` 更新声明，再运行 `codant model test my-model --vision`。该专项使用一张固定的内置图片，结果适用于本次测试的配置和账户。 [能力声明命令](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/model-vision.ts) · [图片测试实现](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/model/smoke.ts)

[快速开始](./quickstart) · [后台和模型故障排查](./troubleshooting#model) · [使用指南总览](./overview)
