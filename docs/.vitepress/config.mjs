import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitepress';

const site = fileURLToPath(new URL('../../', import.meta.url));
const siteBase = (process.env.CODANT_SITE_PREFIX ?? '').replace(/^\/+|\/+$/g, '');
const home = siteBase ? `/${siteBase}/` : '/';
const media = fileURLToPath(new URL('../../assets/', import.meta.url));

const sections = [
  ['入门', 'Get started', [
    ['guide/overview', '认识 Codant', 'What is Codant?'],
    ['guide/quickstart', '快速开始', 'Quickstart'],
  ]],
  ['使用指南', 'User guides', [
    ['guide/terminal', '终端任务与会话', 'Terminal tasks and sessions'],
    ['guide/hunt', '跑一项围猎任务', 'Run a swarm hunt'],
    ['guide/hunt-walkthrough', '跟完一次围猎', 'Follow a hunt from request to delivery'],
    ['guide/models', '模型与凭证', 'Models and credentials'],
    ['guide/permissions', '权限、审批与沙箱', 'Permissions, approvals, and sandboxing'],
    ['guide/troubleshooting', '故障排查', 'Troubleshooting'],
  ]],
  ['架构与原理', 'Architecture', [
    ['architecture/swarm', '一项任务怎样在蚁群中完成', 'How the swarm completes a task'],
    ['architecture/design', '详细设计与创新点', 'Detailed design and innovations'],
    ['architecture/castes', '五种蚁种与分工', 'The five castes'],
    ['architecture/pheromone', '信息素总线与调度', 'Pheromone bus and scheduling'],
    ['architecture/collaboration', '蚁群通信与记忆', 'Swarm communication and memory'],
    ['architecture/execution', '执行、验收与交付', 'Execution, validation, and delivery'],
  ]],
  ['开发者接入', 'Developer integration', [
    ['integration/stdio', '通过 stdio 接入后台', 'Connect over stdio'],
    ['integration/observer', '用 Node.js 观察任务', 'Observe tasks with Node.js'],
    ['integration/vscode', 'VS Code 与 IDE 桥', 'VS Code and the IDE bridge'],
    ['integration/sdk', '使用 TypeScript SDK', 'Use the TypeScript SDK'],
  ]],
  ['协议参考', 'Protocol reference', [
    ['reference/initialize', 'daemon/initialize', 'daemon/initialize'],
    ['reference/tasks', '任务与子任务', 'Tasks and subtasks'],
    ['reference/events', '事件与订阅', 'Events and subscriptions'],
  ]],
  ['项目与贡献', 'Project and contributions', [
    ['project/about', '项目由来与许可证', 'Project origins and license'],
    ['project/source-code', 'Codant 源码导读', 'Read the Codant source'],
    ['project/contribute', '贡献与反馈', 'Contributing and feedback'],
  ]],
];

function sidebar(prefix, language) {
  return sections.map(([zh, en, pages]) => ({
    text: language === 'zh' ? zh : en,
    collapsed: false,
    items: pages.map(([path, zhTitle, enTitle]) => ({
      text: language === 'zh' ? zhTitle : enTitle,
      link: `${prefix}/${path}`,
    })),
  }));
}

// VitePress serializes this function into the browser's search configuration.
function tokenizeSearch(text) {
  const terms = text.split(/[\n\r\p{Z}\p{P}]+/u);
  const hasHan = /\p{Script=Han}/u;
  if (!hasHan.test(text) || typeof Intl.Segmenter !== 'function') return terms;

  const segmenter = new Intl.Segmenter('zh-CN', { granularity: 'word' });
  return terms.flatMap((term) => {
    if (!hasHan.test(term)) return [term];

    return term.match(/\p{Script=Han}+|[^\p{Script=Han}]+/gu).flatMap((part) =>
      hasHan.test(part) ? Array.from(segmenter.segment(part), ({ segment }) => segment) : [part],
    );
  });
}

export default defineConfig({
  title: 'Codant',
  base: `${home}docs/`,
  outDir: `${site}_site/docs`,
  appearance: 'dark',
  vite: { publicDir: media },
  head: [['link', { rel: 'icon', href: `${home}assets/codant-mark.png` }]],
  themeConfig: {
    logo: '/codant-mark.png',
    search: {
      provider: 'local',
      options: {
        miniSearch: { options: { tokenize: tokenizeSearch } },
        locales: {
          root: {
            translations: {
              button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
              modal: {
                displayDetails: '显示详细结果',
                resetButtonTitle: '清除搜索',
                backButtonTitle: '关闭搜索',
                noResultsText: '没有结果',
                footer: { selectText: '选择', navigateText: '切换结果', closeText: '关闭' },
              },
            },
          },
        },
      },
    },
    outline: { level: [2, 3] },
  },
  locales: {
    root: {
      label: '简体中文',
      lang: 'zh-CN',
      title: 'Codant 码蚁',
      description: 'Codant 码蚁的安装、终端使用、蚁群架构、信息素总线和开发者接入文档。',
      themeConfig: {
        nav: [
          { text: '快速开始', link: '/guide/quickstart' },
          { text: '开发者接入', link: '/integration/stdio', activeMatch: '/(?:integration|reference)/' },
        ],
        sidebar: sidebar('', 'zh'),
        outline: { level: [2, 3], label: '本页目录' },
        sidebarMenuLabel: '文档目录',
        returnToTopLabel: '返回顶部',
        langMenuLabel: '切换语言',
        docFooter: { prev: '上一篇', next: '下一篇' },
      },
    },
    en: {
      label: 'English',
      lang: 'en',
      description: 'Install and use Codant, explore its swarm and pheromone bus, and connect your own local tools.',
      themeConfig: {
        nav: [
          { text: 'Quickstart', link: '/en/guide/quickstart' },
          { text: 'Developer integration', link: '/en/integration/stdio', activeMatch: '/en/(?:integration|reference)/' },
        ],
        sidebar: sidebar('/en', 'en'),
        outline: { level: [2, 3], label: 'On this page' },
      },
    },
  },
});
