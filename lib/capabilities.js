// One truthful, bilingual capability map used by the host API, tools and UI.
// "Inspired by" is deliberate: v6 is a native re-composition, not a rebrand of
// the four upstream plugins, and it does not claim their affiliation.
export const PRODUCT_VERSION = '6.0.0';

export const CAPABILITIES = [
  {
    id: 'ledger',
    icon: 'reconcile',
    source: 'AllWays Reconcile Board v4.2',
    sourceUrl: 'https://awesome-dsh-plugin.com/',
    zh: {
      title: '六相符实时对账',
      summary: '四本账、六维核对、从 P0 接口到 P2 幂等同步的可执行升级路径。',
      detail: '内置 v4.2 离线引擎：证据扫描、跨行业配置、分层汇总、基线漂移对比与哈希链审计。',
    },
    en: {
      title: 'Six-way reconciliation',
      summary: 'Four ledgers, six dimensions and a practical P0→P2 upgrade path.',
      detail: 'Ships the v4.2 offline engine: evidence scan, industry profiles, layered summary, baseline drift and hash-chained audit.',
    },
    action: 'reconcile',
  },
  {
    id: 'context',
    icon: 'context',
    source: 'DSH Context 0.99.1 · Billion Context 0.1.219',
    sourceUrl: 'https://github.com/bowenliang123/dsh-context',
    zh: {
      title: '分层上下文账本',
      summary: '先看上下文构成，再把选中文档压成可追溯的分层摘要。',
      detail: '组合扫描器对齐 DSH Context 的构成视图；Billion Context 的压缩思路落成离线、抽取式、证据可回溯的 ledger。',
    },
    en: {
      title: 'Layered context ledger',
      summary: 'See what fills the window, then fold selected documents into traceable layers.',
      detail: 'The composition scanner mirrors a context inspector; the compression idea becomes an offline extractive ledger with citations.',
    },
    action: 'context',
  },
  {
    id: 'workbench',
    icon: 'workbench',
    source: 'Better Sidebar 0.36.0',
    sourceUrl: 'https://github.com/omdsh-dev/DSH-better-sidebar',
    zh: {
      title: '侧栏工作台',
      summary: '文件树、搜索、文本编辑、保存与 Git 状态，在一个带边界校验的侧栏空间里完成。',
      detail: '对齐 Better Sidebar 的侧栏工作流：路径隔离、符号链接防逃逸、软换行编辑器、快速筛选。',
    },
    en: {
      title: 'Sidebar workbench',
      summary: 'File tree, filter, editor, save and git status in one contained workspace panel.',
      detail: 'A Better Sidebar-style workflow: path containment, symlink escape checks, text editor and quick filter.',
    },
    action: 'workbench',
  },
  {
    id: 'market',
    icon: 'market',
    source: 'DSH Market 1.88.8',
    sourceUrl: 'https://github.com/dsh-market/dsh-market',
    zh: {
      title: '插件市集聚合',
      summary: '查看已装四件套，搜索公开社区索引，并一键前往 DSH Market 与管理页面。',
      detail: '只读搜索 dsh-plugin-catalog 公共索引；安装、升级仍在 DSH Market 中完成，避免两套管理器互相打架。',
    },
    en: {
      title: 'Marketplace hub',
      summary: 'See the four installed building blocks, search the public catalog and jump to DSH Market.',
      detail: 'Read-only search over the public dsh-plugin-catalog index. Install and update stay in DSH Market so there is one manager.',
    },
    action: 'market',
  },
  {
    id: 'security',
    icon: 'lock',
    source: 'AllWays native · v6 security layer',
    sourceUrl: 'https://awesome-dsh-plugin.com/',
    zh: {
      title: '数据与网络安全体检',
      summary: '离线扫描证据，13 项控制覆盖评分，16 条可执行的网络与数据韧性建议，并给出合规参考映射。',
      detail: '凭据与个人信息只显示脱敏位置；不发送工作区数据。报告覆盖访问、数据、审计、网络、供应链与治理；合规映射不是认证，体检不是渗透测试。',
    },
    en: {
      title: 'Data + cyber-security review',
      summary: 'An offline evidence scan, a 13-control coverage score, 16 actionable resilience recommendations and compliance references.',
      detail: 'Masked credential and personal-data locations only; no workspace data leaves the machine. Covers access, data, audit, network, supply chain and governance. A mapping is not a certification; this is not a penetration test.',
    },
    action: 'security',
  },
];

export const INSTALLED_BUNDLE_VERSIONS = {
  dshmarket: '1.88.8',
  'dsh-better-sidebar': '0.36.0',
  'dsh-context': '0.99.1',
  'billion-context': '0.1.219',
};

export const LINKS = {
  market: 'https://dshmarket.com/',
  awesome: 'https://awesome-dsh-plugin.com/',
  awesomeRepo: 'https://github.com/awesome-dsh-plugin/awesome-dsh-plugin',
  catalog: 'https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json',
  source: 'https://awesome-dsh-plugin.com/',
};
