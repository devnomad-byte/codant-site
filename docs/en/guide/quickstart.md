# Quickstart

Run Codant in a project directory, configure a model, and submit a read-only task. The terminal shows the task's progress and the swarm's work.

## Install the 0.0.1 preview {#install}

The preview has installers for **Windows 10/11 x64** and **Linux x64**. The [release page](https://github.com/devnomad-byte/codant/releases/tag/v0.0.1) includes both installers and a `SHA256SUMS` file.

### Windows x64 {#windows-x64}

The installer targets Windows 10 x64 version 1809 or later and Windows 11 x64. Download `Codant-Windows-x64.msi`. In your download directory, calculate its SHA-256 hash and compare it with the matching entry in `SHA256SUMS`.

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath .\Codant-Windows-x64.msi
```

Run the MSI, then open a new terminal. Follow the first-launch prompts to set up the local sandbox. Windows may ask for administrator confirmation. [Windows installation notes](https://github.com/devnomad-byte/codant/blob/HEAD/scripts/windows-distribution/README-MSI.txt)

### Linux x64 {#linux-x64}

Download `codant-linux-x64.tar.gz` and compare its SHA-256 hash with the matching entry in `SHA256SUMS`. Then extract the archive.

```sh
sha256sum codant-linux-x64.tar.gz
tar -xzf codant-linux-x64.tar.gz
```

Open the directory containing `install.sh`, run the installer, and follow the prompts to update `PATH`. The installer uses the Node runtime bundled in the archive. [Linux installer source](https://github.com/devnomad-byte/codant/blob/HEAD/scripts/unix-distribution/install.sh)

```sh
sh install.sh
```

### Verify the installation {#verify-installation}

Check the version in a new terminal. If your shell cannot find `codant`, check that the installer’s command directory is on `PATH`.

```sh
codant --version
```

## Build from source {#source-build}

The repository provides source build entry points for Windows, Linux, and macOS. Use **Node.js 22.23.4** and **pnpm 10.34.5**. Run these commands from the Codant checkout. [Project build instructions](https://github.com/devnomad-byte/codant/blob/HEAD/README.md#quick-start)

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm codant --version
```

Run `pnpm build:native` with Rust 1.95.0 and your platform’s build tools to build native helpers. Windows x64 also needs the pinned Git/WASI inputs listed in the manifest. With the native helpers ready and Bun on `PATH`, run `pnpm build:binary` to build a standalone program. [Native build instructions](https://github.com/devnomad-byte/codant/blob/HEAD/README.md#install-a-release) · [Windows build inputs](https://github.com/devnomad-byte/codant/blob/HEAD/scripts/windows-git-release-inputs.json)

## Start the terminal and configure a model {#configure-model}

Open an interactive ANSI/VT terminal, such as Windows Terminal, in the Git repository you want to inspect. Run `codant` for an installed copy. For a source build, replace the example path below with the absolute path to your built entry point. [CLI entry point](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/index.ts) · [Running from source](https://github.com/devnomad-byte/codant/blob/HEAD/README.md#quick-start)

```sh
node "/absolute/path/to/codant/packages/cli/dist/index.js"
```

Enter `/model setup` in Codant. Configure the provider and credentials, select a model, and choose **Run the connection checks**. Once the checks pass, set the alias and default model option, then choose **Save the tested configuration**. Wait for the save result before continuing. [Model configuration guide](./models.md) · [Wizard options in source](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/model-setup-state.ts)

```text
/model setup
```

Codant defaults to Chinese in a regular interactive terminal. Use `codant --ascii` for ASCII art and English setup, session, and approval controls. Some daemon messages keep their original language. Press `Ctrl+L` inside the model setup wizard to switch its language. Classic CMD on English Windows may select English ASCII mode automatically. [Terminal options](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/index.ts) · [Setup wizard labels](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/model-setup-view.ts) · [Windows installer notes](https://github.com/devnomad-byte/codant/blob/HEAD/scripts/windows-distribution/README-MSI.txt)

The experimental VS Code extension currently uses Chinese panel labels. The repository guide covers building and installing the VSIX locally and connecting it to the same Codant daemon. [VS Code extension guide](https://github.com/devnomad-byte/codant/tree/HEAD/packages/vscode)

## Submit your first read-only task {#first-task}

Enter these commands one at a time in Codant. `/mode plan` puts workspace operations in read-only mode. The example asks for an entry point, call paths, and related tests you can check in the repository. [Permission modes](https://github.com/devnomad-byte/codant/blob/HEAD/README.md#permissions)

```text
/mode plan
```

When Plan mode is active, submit the investigation.

```text
/task Find the entry point of this project and list its main call paths and related tests.
```

After Codant acknowledges the task, open the swarm panel.

```text
/ants
```

`/ants` shows agents and task progress. Use `/ants <task ID>` to inspect a specific task once you have its ID. [Task commands](https://github.com/devnomad-byte/codant/blob/HEAD/README.md#quick-start)

![Codant's terminal swarm panel showing example tasks, agent roles, and pheromone levels](../../../assets/codant-tui.webp)

*Codant's terminal swarm panel with demo data.*

| Command | Purpose |
| --- | --- |
| `/task <goal and acceptance criteria>` | Submit a task you want to track. |
| `/ants changes <task ID>` | Review the file changes recorded for a task. |
| `/diff` | Inspect the current workspace diff. |
| `/sessions`, `/resume` | Browse or resume sessions. |
| `/help` | List terminal commands supported by your build. |

## Continue reading {#next-steps}

- [Track terminal tasks and sessions](./terminal)
- [Run a hunt with a trusted check](./hunt)
- [Configure models and credentials](./models)
- [Understand permissions, approvals, and sandboxing](./permissions)
- [How the swarm divides work and hands off results](../architecture/swarm)
- [Connect to the local daemon over stdio](../integration/stdio)
- [Connect VS Code to the local daemon](../integration/vscode)
