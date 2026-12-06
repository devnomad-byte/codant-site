# Swarm communication and project memory

During a task, agents can leave pheromone signals that inform scheduling and send specific questions to collaborators in the same task tree. After a task or session ends, a Nurse can extract lessons from work with verifiable records for later use in the same project. [The five castes](./castes.md) · [Pheromone bus](./pheromone.md)

## When to use signals, mail, and memory {#coordination-channels}

| Mechanism | Purpose | Example |
| --- | --- | --- |
| [Pheromone bus](./pheromone.md#signals-and-ttl) | Leave signals on a task card with a strength and expiration so the scheduler can account for them | A Scout records a `trail` after making progress on an investigation. |
| Task mailbox | Send text to a specific authorized task and retain acceptance and delivery evidence | One running subtask tells a running sibling which entry file it found. |
| Project memory | Extract reusable information from verified work for retrieval in later sessions or tasks | Capture the project's testing convention for the import flow. |

## Message a collaborator in the same task tree {#task-mailbox}

An execution with collaboration tools enabled can use `list_collaborators` to see its direct parent, direct children, and siblings in the same task tree. The list shows whether each target can currently receive a message. `send_message` queues up to 4 KiB of UTF-8 text by task ID. Sending authority is bound to the active lease and generation. Queued mail waits for the original recipient's own execution flow and carries no user authorization. [Collaboration tool definitions](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/ant/collaboration.ts#L33) · [Target and sender checks](https://github.com/devnomad-byte/codant/blob/HEAD/packages/api/src/scout-collaboration.ts#L108)

A send uses a UUID as its `requestId`. In the same sender generation, resubmitting the same ID, target, and body returns the original record. Changing the target or body is refused. Use `message_receipt` to query the original result. If the original recipient cannot receive the message, the receipt shows `recipient-unavailable`, and the text remains in the task evidence. Check the following stages to see how far the message reached. [Sending and receipt lookup](https://github.com/devnomad-byte/codant/blob/HEAD/packages/api/src/scout-collaboration.ts#L142)

| Receipt stage | What it confirms |
| --- | --- |
| `accepted` | The original message has been stored in collaboration evidence. Queue delivery may still be unconfirmed. |
| `queued` | The message entered the original recipient's mailbox queue. |
| `recorded` | The message was saved in the recipient's original history. |
| `model-request` | An actual model request included some or all of the message, and the original response was saved. The receipt shows the visible and total bytes. |

When a subtask ends, the daemon can also use the mailbox to register a terminal notice for its direct parent. If the parent's original execution has ended, the notice stays in task evidence. The task card and delivery records retain the subtask's acceptance and results. [Terminal notice handling](https://github.com/devnomad-byte/codant/blob/HEAD/packages/api/src/scout-collaboration.ts#L264)

To inspect a submitted task, open `/ants <task ID>` in the terminal UI and press `m` for **Collaboration**. A script can read the root task's original evidence with `codant task evidence <root task ID>`. After a model receipt appears, check the actual work against the [execution and delivery acceptance criteria](./execution.md#completion). [Delivery and history confirmation](https://github.com/devnomad-byte/codant/blob/HEAD/packages/api/src/scout-collaboration.ts#L291) · [Receipt fields and evidence command](https://github.com/devnomad-byte/codant/blob/HEAD/packages/api/src/scout-message-evidence.ts#L199) · [Task detail shortcuts](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/task-view.ts#L374)

## How Nurses create project memory {#project-memory}

The daemon schedules background memory jobs from eligible terminal task records and exited sessions. The pipeline verifies the source identity and version, builds a bounded view of the records, and asks a model to extract candidates. Candidates become memory cards after consolidation and commit. The pipeline rechecks the source and scope before committing. Memory work has its own evidence and result, while the delivery workflow remains the source of the original task acceptance. [Task and session scheduling](https://github.com/devnomad-byte/codant/blob/HEAD/packages/api/src/scout-memory.ts#L531) · [Task memory processing](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/memory/task-pipeline.ts#L42) · [Extraction and consolidation](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/memory/pipeline.ts#L189)

Automatically extracted memory is scoped to its source project. Codant normally uses the exact resolved workspace path. On Windows, differently spelled paths can share a scope when Codant verifies that they refer to the same local directory. The original session or task also needs evidence for that shared scope. Otherwise, new candidates stay in the exact-path scope. A direct child of the root task must additionally pass checks on the original delegation, parent history, child acceptance, and artifact evidence before using the shared scope. A second clone in a different directory has its own project scope. [Directory scope calculation](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/memory/project-scope.ts#L40) · [Session scope verification](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/memory/pipeline.ts#L732) · [Child task source verifier](https://github.com/devnomad-byte/codant/blob/HEAD/packages/api/src/scout-memory-child.ts#L21)

## Browse, save, or disable memory {#memory-controls}

Enter these commands individually in the Codant terminal UI. Memory switches apply to all connections to the current daemon and persist across restarts. [Terminal memory commands](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/root-memory-command.ts#L105) · [Browsing and manual saves](https://github.com/devnomad-byte/codant/blob/HEAD/packages/cli/src/tui/inventory-commands.ts#L4)

| Action | Command |
| --- | --- |
| Browse current project, user, or all memory cards | `/memory project`, `/memory user`, `/memory all` |
| Save a project convention | `/remember <text>` |
| Save a personal preference for use across projects | `/remember --scope user <text>` |
| Delete one card | `/forget <complete card ID>` |
| Stop future memory writes | `/memory write off` |
| Stop future model retrieval and context injection | `/memory read off` |

`/memory write off` waits for accepted writes to settle before taking effect. With `/memory read off`, context already in the session remains available. Setting `CODANT_MEMORY=off` in the daemon process environment disables both reads and writes. Deleting a card removes the card and updates the index. Task evidence, message history, and requests already sent to a model have their own records. [When settings take effect](https://github.com/devnomad-byte/codant/blob/HEAD/packages/api/src/scout-memory.ts#L409) · [Environment variable and settings](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/memory/settings.ts#L7) · [Card deletion](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/memory/automatic-mutations.ts#L336)

Memory cards and the index are stored in the daemon data directory. Extraction and consolidation send requests to the daemon's selected model, so a remote model receives the corresponding content. The pipeline masks recognizable paths when it builds record views for the model. Separate rules mask common credential formats when saving cards. Each set of rules covers the patterns it matches. [Local storage layout](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/memory/store.ts#L141) · [Memory model calls](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/memory/model-call.ts#L36) · [Record view and path handling](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/memory/pipeline-candidates.ts#L84) · [Card saving](https://github.com/devnomad-byte/codant/blob/HEAD/packages/core/src/memory/store.ts#L436)
