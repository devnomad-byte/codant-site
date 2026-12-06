# Contributing and feedback

Codant is maintained by an individual. Readers can open issues and submit patches in the product repository. The website repository tracks site content, links, and demo issues. [Product issues](https://github.com/devnomad-byte/codant/issues) · [Website repository](https://github.com/devnomad-byte/codant-site)

## Report a problem {#feedback}

For ordinary feedback, include the output of `codant --version`, your operating system and CPU architecture, the entry point you used (TUI, VS Code, or your integration), steps to reproduce, and the expected and observed results. For a task-specific problem, you can attach a redacted status or log excerpt. Check environment variables, model credentials, session content, and personal paths for sensitive details before sharing. [Project feedback guidance](https://github.com/devnomad-byte/codant/blob/HEAD/README.md) · [Troubleshooting](../guide/troubleshooting)

For a potential security issue, check whether the product repository's Security page offers private reporting. If a private reporting channel is unavailable, open an issue with no vulnerability details or secrets and ask for a private channel.

## Find the relevant code {#source-tree}

| Directory | Code and documentation |
| --- | --- |
| `packages/core` | Pheromone bus, task cards, scheduler, caste configuration, models, tool permissions, and sandboxing. Start with the [pheromone bus](../architecture/pheromone). |
| `packages/api` | Local daemon, task runtime, JSON-RPC protocol, and method registration. Start with the [task API](../reference/tasks). |
| `packages/cli` | CLI commands and terminal UI components. See [Terminal tasks and sessions](../guide/terminal). |
| `packages/ui` | Client and protocol exports for UI code. See the [package guide](./source-code#packages). |
| `packages/sdk` | TypeScript client wrappers and transport interface. See [Use the TypeScript SDK](../integration/sdk). |
| `packages/vscode` | Extension Host, IDE bridge connection, and webview panel. See [VS Code integration](../integration/vscode). |

Use the [Codant source guide](./source-code) to trace a task to the implementation and its tests. See the [source directories](https://github.com/devnomad-byte/codant/tree/HEAD/packages) for individual package entry points and dependencies.

## Prepare a change {#development}

1. Reproduce the problem with a minimal project or short sequence of steps. Identify a behavior you can verify independently.
2. Follow the [source build instructions](../guide/quickstart#source-build). For a protocol change, find the request schema and the method registration. For a scheduling change, check how claims, timeouts, and completion interact.
3. Validate the affected behavior under the repository's contribution rules. Prefer real IPC or subprocesses for protocol and lifecycle validation. In your submission, describe the resulting behavior, what you tested, and what remains unverified.

The [root package.json](https://github.com/devnomad-byte/codant/blob/HEAD/package.json) lists available scripts.
