import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const output = new URL('_site/', root);
const previewInvite = process.env.CODANT_SITE_PREVIEW_FEISHU_INVITE;
const inviteOutput = new URL('assets/codant-feishu-invite-preview.jpg', output);
const chineseTemplate = await readFile(new URL('index.html', root), 'utf8');
const chinese = previewInvite ? chineseTemplate : chineseTemplate.replace(
  /[ \t]*<!-- feishu-invite-preview:start -->[\s\S]*?<!-- feishu-invite-preview:end -->\r?\n/,
  '',
);

async function readStarCount(repo, token) {
  try {
    const response = await fetch(`https://api.github.com/repos/devnomad-byte/${repo}`, {
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return undefined;

    const { private: isPrivate, stargazers_count: count } = await response.json();
    if (isPrivate === false && Number.isSafeInteger(count) && count >= 0) return count;
  } catch {
    // The published site can still link to the repository if a count is unavailable.
  }
  return undefined;
}

const githubToken = process.env.CODANT_SITE_GITHUB_TOKEN;
const starCounts = new Map(githubToken ? await Promise.all(
  ['codant', 'codant-site'].map(async (repo) => [repo, await readStarCount(repo, githubToken)]),
) : []);

function renderStarCounts(html, locale) {
  const formatter = new Intl.NumberFormat(locale);
  return html.replace(/ data-github-star-count="(codant|codant-site)" hidden><\/span>/g, (placeholder, repo) => {
    const count = starCounts.get(repo);
    return count === undefined ? placeholder : `>★ ${formatter.format(count)}</span>`;
  });
}

const englishCopy = {
  'Codant 码蚁 — 群体编码智能体': 'Codant — Swarm coding agents',
  'Codant 码蚁是自研的本地编码智能体 harness。蚁群通过共享任务卡、信息素调度和认领租约协作，交付过程可在终端追查。': 'Codant is a locally running harness built for swarm coding agents. Agents cooperate through shared task cards, pheromone-guided scheduling, and claim leases. Follow delivery from the terminal.',
  '点击进入正式项目概览': 'Open the project overview',
  '主导航': 'Main navigation',
  '设计构想': 'Design',
  '文档': 'Docs',
  '社群': 'Community',
  '切换蚁群机械加工厂实景': 'Toggle the swarm simulation',
  '实景': 'Simulation',
  '安装 CLI →': 'Install CLI →',
  'Codant 编码工作场景演示': 'Animated Codant coding workflow',
  '码蚁': 'Codant',
  '编码工作场景演示': 'Coding demo',
  '蚁群从中央看板认领任务，分工调查、改动、审查与检查。': 'Agents share a board to investigate, edit, review, and check code.',
  '进入项目概览 →': 'Explore Codant →',
  '动画中的蚁种与围猎定位': 'Find roles and hunt formations in the animation',
  '全部': 'All',
  '蚁后管理智能体的登记、取消与回收': 'The queen registers, cancels, and reclaims agents',
  '蚁后': 'Queen',
  '侦察蚁只读调查仓库并回传线索': 'Scouts investigate read-only and return findings',
  '侦察': 'Scout',
  '工蚁执行获准的改动并交回结果': 'Workers make authorized changes and return results',
  '工蚁': 'Worker',
  '兵蚁独立审查候选差异': 'Soldiers independently review candidate diffs',
  '兵蚁': 'Soldier',
  '保育蚁整理可复用的会话记忆': 'Nurses organize reusable session memory',
  '保育': 'Nurse',
  '示意多个角色协作处理一个围猎任务': 'Illustrates multiple roles working on one hunt',
  '围猎': 'Hunt',
  '↺ 重演苏醒': '↺ Replay',
  '+ 大任务': '+ Large task',
  '触发围猎': 'Start hunt',
  '轨迹视图': 'Trails',
  '让蚁群分工': 'Share the work',
  '让任务留下证据': 'Keep the evidence',
  'Codant GitHub 源码仓库': 'Codant source on GitHub',
  'Codant 码蚁是我们为群体编码智能体设计的本地执行引擎（harness）。初版把任务认领、信息素派工、隔离执行和可核对的交付串成一条流程，在终端就能运行和追查。这是 Codant 群体协作的最小实现。': 'Codant is a local execution harness we designed for swarm coding agents. The initial release brings task claims, pheromone-guided dispatch, isolated execution, and verifiable delivery into one workflow you can run and trace in the terminal. It is a minimal implementation of swarm coordination.',
  '快速开始 →': 'Quickstart →',
  '复制启动命令 codant': 'Copy the codant launch command',
  '浏览设计构想': 'Explore the design',
  'Codant 吉祥物，一只举着代码牌的红橙色蚂蚁': 'The Codant mascot, a red and orange ant holding a code placard',
  '任务看板 · 信息素总线': 'Task board · pheromone bus',
  '蚁后 · 侦察蚁 · 工蚁 · 兵蚁 · 保育蚁': 'Queen · Scout · Worker · Soldier · Nurse',
  '终端 TUI · VS Code（实验性） · 自建客户端': 'Terminal UI · VS Code (experimental) · Custom clients',
  '蚁群怎样完成一项任务': 'How the swarm completes a task',
  '工蚁在执行中可以提出范围明确的子任务。后台根据任务信号、模型预算、空闲容量和文件占用，决定哪些工作先派发、哪些排队。分工和成果都可以沿同一棵任务树追查。': 'Workers can propose scoped subtasks as they run. The daemon uses task signals, model budgets, available capacity, and file reservations to decide which work starts and which work queues. Follow the handoffs and results in the same task tree.',
  '在任务看板共享线索': 'Share findings on the task board',
  '跟完一次真实围猎 →': 'Follow a real hunt from request to delivery →',
  '信息素总线是蚁群的共享黑板，记录线索、意图、疑问、告警和成功信号。任务认领后，后台用租约核对执行者和认领代次。': 'The pheromone bus is the swarm’s shared blackboard. It carries trail, intent, doubt, alarm, and success signals. For a claimed task, the daemon checks the agent and claim generation against the lease.',
  '五种内置蚁种': 'Five built-in roles',
  '蚁后管理智能体生命周期，侦察蚁只读调查，工蚁执行改动，兵蚁审查候选差异，保育蚁整理会话记忆。': 'Queens manage the agent lifecycle, scouts investigate, workers make changes, soldiers review candidate diffs, and nurses maintain session memory.',
  '按范围分工与验收': 'Split work by scope and verify the results',
  '互不冲突的子任务可在预算和容量允许时并行。改动汇入候选，兵蚁审查差异，后台对同一份候选运行选定检查，再请求写回审批。': 'Subtasks with disjoint write scopes can run in parallel when budget and capacity allow. Their changes form a candidate. A soldier reviews the diff, the daemon runs the selected checks against that candidate, and then requests approval to write it back.',
  '本地后台保存任务现场': 'Keep task state in a local daemon',
  '后台维护任务、会话和事件。运行中可以排队新输入或指导当前任务，也可通过终端打开历史、成果和验收记录。': 'The daemon maintains tasks, sessions, and events. Queue new input or steer an active task, then inspect history, results, and acceptance evidence from the terminal.',
  '多个客户端，共用同一个本地后台': 'Many clients, one local daemon',
  '内置 TUI 和实验性的 VS Code 面板可连接同一个后台。自建 TUI 和桌面工具可通过 stdio JSON-RPC 读取任务、订阅事件。官方独立 GUI 待发布。': 'The built-in TUI and experimental VS Code panel can use the same daemon. Custom TUIs and desktop tools can read tasks and subscribe to events over stdio JSON-RPC. The official standalone GUI is pending release.',
  '终端 TUI': 'Terminal UI',
  '在自己的项目目录启动': 'Start from your project directory',
  '进入终端界面后': 'Inside the terminal UI',
  '找出导入和导出在哪里设置默认编码': 'Find where import and export set their default encodings',
  'VS Code 与本地 API': 'VS Code and local API',
  '为实验性 VS Code 面板开启本机 IDE 桥': 'Start the local bridge for the experimental VS Code panel',
  '在面板中选择命令返回的 IDE 桥记录': 'Select the returned IDE bridge record in the panel',
  'STDIO 客户端连接运行中的后台': 'Connect a stdio client to the running daemon',
  '其等价命令为 codant serve --stdio': 'Equivalent command: codant serve --stdio',
  '终端使用指南 →': 'Terminal guide →',
  'VS Code 接入 →': 'VS Code integration →',
  '开发自己的 TUI 或桌面工具 →': 'Build your own TUI or desktop tool →',
  '码蚁的设计灵感来自非洲行军蚁的集体觅食。我们自研的执行引擎（harness）让智能体从共享看板认领任务，通过信息素总线留下线索。不同蚁种沿同一棵任务树交接调查、改动和审查的结果。任务结束后，保育蚁可以整理可复用的经验。初版已实现这套协作流程。': 'Codant draws inspiration from how African army ants forage together. In our harness, agents claim tasks on a shared board and leave signals on the pheromone bus. Different castes use the same task tree to hand off findings, edits, and review results. After a task ends, nurse agents can save lessons for future work. The first version implements this workflow.',
  '阅读详细设计与创新点 →': 'Read the detailed design and innovations →',
  '阅读 Codant 源码导读 →': 'Read the Codant source guide →',
  '了解蚁群通信与记忆 →': 'Explore swarm communication and memory →',
  '去中心化协作与信息素总线': 'Decentralized coordination and the pheromone bus',
  '两侧动画演示集中派工与信息素协作。调整衰减或蚁群数量，再模拟节点停止，可以对照两种模型的表现。计数、延迟和衰减滑块是演示参数。': 'The animations compare centralized dispatch with pheromone-based coordination. Adjust the decay or agent count, then simulate an outage. Counts, latency, and the decay slider are simulation parameters.',
  '让智能体接力': 'Let agents hand off work',
  '工蚁可提出有范围的子任务，侦察结果和候选改动回到同一棵任务树。其他角色从看板接手。一套本地后台检查容量、模型预算、写入范围和认领租约，终端与 VS Code 查看同一份任务状态。': 'Workers can propose scoped subtasks. Findings and candidate changes return to the same task tree, where other roles can pick up the work. One local daemon checks capacity, model budgets, write scopes, and claim leases. Both the terminal and VS Code see the same task state.',
  '把 ACO 的信息素机制用到任务上': 'Apply ACO’s pheromone ideas to tasks',
  '受蚁群优化（ACO）的留痕和反馈启发，Codant 把线索写到任务卡。成功可留下 ': 'Inspired by the trails and feedback of ant colony optimization (ACO), Codant records clues on task cards. A success can leave a ',
  '，失败可留下 ': ', and a failure can leave ',
  '，影响后续派工。信号到期就退出有效浓度，调度器按阈值和运行条件决定派发。': '. These signals influence later dispatch. A signal drops out of the effective concentration at expiry, and the scheduler checks thresholds and runtime conditions before dispatching work.',
  '了解 ACO 的启发 →': 'Read about the ACO inspiration →',
  '模拟 30% 节点中断与中心停机': 'Simulate 30% node loss and a central outage',
  '五种内置蚁种与围猎场景': 'Five built-in roles and a hunt formation',
  '点选蚁种，查看工作、待机和蓝图姿态。每个角色有自己的职责与工具范围。面板上的评分和日志是演示数据。': 'Select a caste to see its work, idle, and blueprint poses. Each role has its own responsibilities and tools. Scores and logs use demo data.',
  '登记、取消并回收实例，管理蚁群的生命周期。': 'Manages agent lifecycles by registering, canceling, and reclaiming instances.',
  '侦察蚁': 'Scout',
  '只读定位代码和测试，把发现回传给父任务。': 'Finds code and tests with read-only tools and returns findings to the parent task.',
  '执行获准的改动，必要时委派范围明确的子任务，交回成果。': 'Makes authorized changes, delegates scoped subtasks when needed, and returns results.',
  '在独立上下文中审查候选差异，记录结构化审查意见。': 'Reviews candidate diffs in a separate context and records structured findings.',
  '保育蚁': 'Nurse',
  '从已结束的任务和会话中提取、合并可复用的记忆。': 'Extracts and consolidates reusable memory from completed tasks and sessions.',
  '查看各蚁种的工具与权限 →': 'Read about caste tools and permissions →',
  '任务卡 · 候选差异': 'Task card · candidate diff',
  '按授权执行': 'Authorized changes',
  '行军蚁与围猎': 'The army-ant formation and the swarm hunt',
  '围猎动画借鉴行军蚁的队形，演示不同蚁种怎样分工处理同一项任务。容量和预算允许时，互不冲突的子任务可以并行，写入范围冲突时则排队。父任务的告警升高时，调度器可以收紧后续派工的并行上限。改动汇成候选差异，由兵蚁审查，后台对同一份候选运行选定的检查。': 'The hunt animation uses an army-ant formation to show how different castes share one task. When capacity and budget allow, subtasks can run in parallel if their write scopes do not conflict. The scheduler queues subtasks with conflicting write scopes. Higher alarm levels on the parent task can lower the concurrency limit for new subtasks. The resulting changes form a candidate diff. A soldier reviews it, and the daemon runs the selected checks on that same candidate.',
  '查看围猎怎样调节并行度 →': 'See how a hunt adjusts concurrency →',
  '从派工读到验收与交付 →': 'Read about dispatch, validation, and delivery →',
  'Codant 的设计创新点': 'Codant’s design innovations',
  '让信息素参与派工': 'Use pheromone signals in dispatch',
  '任务线索能改变后续派工的刺激值，活跃告警能收紧并行度。信号到期会退出调度计算，未解决的告警仍会卡住验收。': 'Findings can change the stimulus used for dispatch, and active alarms can reduce concurrency. Expired signals drop out of scheduling calculations, while unresolved alarms can still block acceptance.',
  '查看信号与派工规则 →': 'Read the signal and dispatch rules →',
  '让并行服从工作范围': 'Keep parallel work within its scope',
  '工蚁提出有范围的委派。运行时核对写入冲突和根任务的模型预算，决定哪些子任务可以同时执行，哪些需要排队。': 'Workers propose scoped subtasks. The runtime checks write conflicts and the root task’s model budget to decide which subtasks can run together and which must queue.',
  '查看并行与委派边界 →': 'Read the concurrency and delegation limits →',
  '围绕同一份候选验收': 'Validate a single candidate throughout',
  '兵蚁审查候选差异，后台对同一份候选运行可信检查。发布审批绑定这次改动，发布前再核对候选与目标是否符合原计划。': 'The soldier reviews the diff, and the runtime runs trusted checks against the same candidate. Publication approval is bound to this change, and the runtime rechecks the candidate and target against the original plan before applying it.',
  '查看从候选到交付的证据 →': 'Follow the evidence from candidate to delivery →',
  '让中断后的状态可追查': 'Keep interrupted work traceable',
  '操作结果无法确认时，后台会留下原任务与动作记录。重启收束旧租约，保留未知回执，方便按原任务核对进度。': 'When an action’s outcome cannot be confirmed, the daemon keeps the original task and action records. Restart recovery retires stale leases and preserves unknown outcome receipts so you can inspect the original task.',
  '查看失败与恢复流程 →': 'Read about failure and recovery →',
  '侦查标定': 'Scout',
  '行军合围': 'Divide the work',
  '拆解与保育': 'Prepare changes',
  '压印与挥发': 'Review and verify',
  '码蚁（Codant）是个人开发的独立开源项目，以非商业、非盈利目的维护。': 'Codant is an independent open-source project developed by an individual for non-commercial, non-profit purposes.',
  '了解项目由来与许可 →': 'Read about the project and its license →',
  'Codant 飞书群': 'Codant Feishu group',
  '在飞书交流 Codant 的使用、设计和开发。': 'Discuss using, designing, and developing Codant on Feishu.',
  '邀请二维码永久有效，仅限企业内部成员扫码加入。': 'The invitation QR code does not expire. Only organization members can scan to join.',
  '打开飞书邀请大图': 'Open the full-size Feishu invitation',
  'Codant 飞书群邀请二维码': 'Codant Feishu group invitation QR code',
  'Codant 产品源码': 'Codant source',
  '命令行、终端界面、后台协议和 VS Code 扩展的源码将公开在产品仓库。': 'The product repository will host the source for the CLI, terminal UI, daemon protocol, and VS Code extension.',
  '产品仓库 →': 'Product repository →',
  '安装包与校验值': 'Installers and checksums',
  'Windows x64 MSI、Linux x64 压缩包和 SHA-256 校验清单发布在 GitHub Releases。': 'Find the Windows x64 MSI, Linux x64 archive, and SHA-256 checksums on GitHub Releases.',
  '查看发行版 →': 'View the release →',
  '产品反馈': 'Product feedback',
  '反馈时可附上 Codant 版本、系统与架构、复现步骤和经过脱敏的诊断信息。': 'Include the Codant version, operating system and architecture, reproduction steps, and redacted diagnostics.',
  '查看产品 Issues →': 'Product issues →',
  '官网项目': 'Website repository',
  '在官网仓库跟进站点改动，反馈文档、链接或演示页面的问题。': 'Track website changes and report problems with documentation, links, or demos.',
  '查看官网仓库 →': 'View the website repository →',
  '在自己的项目里试一次': 'Try it on your project',
  '从文档里的快速开始进入终端，或了解如何连接实验性的 VS Code 面板。': 'Follow the quickstart in your terminal or connect the experimental VS Code panel.',
  '重播机械加工厂实景': 'Replay the simulation',
  'CODANT 码蚁 · SWARM CODING AGENTS · APACHE-2.0': 'CODANT · SWARM CODING AGENTS · APACHE-2.0',
  '概览': 'Overview',
  '重播开屏工厂': 'Replay intro',
  '查看安装步骤 →': 'Open installation steps →',
  'CLI 安装与验证': 'CLI installation and verification',
  '关闭安装提示': 'Close installation panel',
  '复制版本检查命令': 'Copy the version check command',
};

const escapePattern = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const copyPattern = new RegExp(
  Object.keys(englishCopy).sort((a, b) => b.length - a.length).map(escapePattern).join('|'),
  'g',
);
let english = chinese
  .replace('<html lang="zh-CN">', '<html lang="en">')
  .replace(copyPattern, (source) => englishCopy[source])
  .replace(/(href|src)="((?:assets|js|styles)\/[^"]+)"/g, '$1="../$2"')
  .replace(/href="docs\//g, 'href="../docs/en/')
  .replace('hreflang="zh-CN" href="./"', 'hreflang="zh-CN" href="../"')
  .replace('hreflang="en" href="en/"', 'hreflang="en" href="./"')
  .replace('href="en/" lang="en" hreflang="en" data-language-switch>English',
    'href="../" lang="zh-CN" hreflang="zh-CN" data-language-switch>简体中文')
  .replace('<span class="portal-highlight-block">CODANT</span>',
    '<span class="portal-highlight-block">SWARM</span>');

const left = english.replace('>简体中文</a>', '></a>').match(/[^<>\r\n]*\p{Script=Han}[^<>\r\n]*/gu);
if (left) throw new Error(`Untranslated website copy:\n${left.join('\n')}`);

await mkdir(new URL('en/', output), { recursive: true });
await Promise.all([
  writeFile(new URL('index.html', output), renderStarCounts(chinese, 'zh-CN')),
  writeFile(new URL('en/index.html', output), renderStarCounts(english, 'en')),
  ...['assets', 'js', 'styles'].map((name) => cp(new URL(name, root), new URL(name, output), { recursive: true })),
]);
if (previewInvite) {
  await cp(previewInvite, inviteOutput);
} else {
  await rm(inviteOutput, { force: true });
}
console.log(`Staged the Chinese and English homepages in ${fileURLToPath(output)}`);
