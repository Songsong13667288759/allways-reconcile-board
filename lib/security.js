// AllWays Reconcile Board v6.0.0 — data + cyber-security posture review.
//
// This is a deterministic, offline, evidence-based review built from the
// current DSH session workspace. It never sends workspace data over the
// network, never prints secret values, and never claims a certification.
// The report is advice and control-coverage evidence, not a penetration test.
import fsp from 'node:fs/promises';
import path from 'node:path';
import {
  walkWorkspace, isTextPath, safeResolve, HttpError, writeTextFile,
} from './workspace.js';
import { PACKAGE_ROOT, reconcileArtifacts, verifyAudit } from './reconcile.js';
import { computeComposition, CONTEXT_BUDGET_DEFAULT } from './context.js';
import { CAPABILITIES, LINKS } from './capabilities.js';

export const SECURITY_SCHEMA = 'allways-security-review/1';
export const SECURITY_VERSION = '6.0.0';
export const SECURITY_REPORT_FILE = '网络安全体检报告.md';
export const SECURITY_REPORT_FILE_EN = 'Security_Review_Report.md';

const SCAN_SKIP_DIRS = ['.git', 'node_modules', '__pycache__', '.workbuddy', '.allways'];
const SCAN_MAX_FILES = 2000;
const SCAN_MAX_FILE_BYTES = 1024 * 1024;
const SCAN_MAX_TOTAL_BYTES = 32 * 1024 * 1024;
const MAX_FINDINGS = 60;
const MAX_PER_FILE_PER_RULE = 8;

const t = (zh, en) => ({ zh, en });
const sel = (value, locale) => (value && typeof value === 'object' ? (locale === 'en' ? value.en : value.zh) || value.en || value.zh || '' : String(value ?? ''));

function fmt(value) {
  return Number(value).toLocaleString('en-US');
}

function clip(value, max = 260) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

const SECRET_RULES = [
  {
    id: 'private-key', label: t('私钥材料', 'Private key material'), severity: 'critical',
    re: new RegExp('-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY(?: BLOCK)?-----', 'g'),
  },
  {
    id: 'anthropic-key', label: t('Anthropic API 密钥', 'Anthropic API key'), severity: 'high',
    re: new RegExp('\\bsk-ant-[A-Za-z0-9_-]{20,}\\b', 'g'),
  },
  {
    id: 'model-api-key', label: t('模型服务 API 密钥', 'AI provider API key'), severity: 'high',
    re: new RegExp('\\bsk-(?!ant-)(?:proj-)?[A-Za-z0-9_-]{20,}\\b', 'g'),
  },
  {
    id: 'github-token', label: t('GitHub 访问令牌', 'GitHub token'), severity: 'high',
    re: new RegExp('\\bgh[pousr]_[A-Za-z0-9]{30,}\\b', 'g'),
  },
  {
    id: 'aws-access-key', label: t('AWS 访问密钥', 'AWS access key'), severity: 'high',
    re: new RegExp('\\b(?:AKIA|ASIA)[A-Z0-9]{16}\\b', 'g'),
  },
  {
    id: 'google-api-key', label: t('Google API 密钥', 'Google API key'), severity: 'high',
    re: new RegExp('\\bAIza[0-9A-Za-z_-]{35}\\b', 'g'),
  },
  {
    id: 'slack-token', label: t('Slack 令牌', 'Slack token'), severity: 'high',
    re: new RegExp('\\bxox[baprs]-[A-Za-z0-9-]{20,}\\b', 'g'),
  },
  {
    id: 'jwt', label: t('JWT 令牌', 'JWT token'), severity: 'high',
    re: new RegExp('\\beyJ[A-Za-z0-9_-]{10,}\\.[A-Za-z0-9_-]{10,}\\.[A-Za-z0-9_-]{10,}\\b', 'g'),
  },
  {
    id: 'bearer-token', label: t('Bearer 认证头', 'Bearer authorization header'), severity: 'high',
    re: new RegExp('Authorization\\s*:\\s*Bearer\\s+[A-Za-z0-9._~+/-]{20,}', 'gi'),
  },
  {
    id: 'assigned-secret', label: t('写入代码或配置的口令', 'Assigned secret or password'), severity: 'medium',
    re: new RegExp('(?:api[_-]?key|secret[_-]?key|access[_-]?token|client[_-]?secret|password|passwd)\\s*[:=]\\s*["\']([A-Za-z0-9_\\-./+]{16,})["\']', 'gi'),
  },
];

const PERSONAL_RULES = [
  {
    id: 'email', label: t('电子邮箱地址', 'Email address'), severity: 'low',
    re: new RegExp('[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}', 'g'),
  },
  {
    id: 'cn-mobile', label: t('中国大陆手机号', 'Chinese mainland mobile number'), severity: 'medium',
    re: new RegExp('(?<!\\d)1[3-9]\\d{9}(?!\\d)', 'g'),
  },
  {
    id: 'cn-id', label: t('中国大陆居民身份证号', 'Chinese resident identity number'), severity: 'high',
    re: new RegExp('(?<!\\d)[1-9]\\d{5}(?:19|20)\\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\\d|3[01])\\d{3}[\\dXx](?!\\d)', 'g'),
    validate: isValidChineseId,
  },
];

const SENSITIVE_FILE_RULES = [
  {
    id: 'env-file', label: t('环境密钥文件', 'Environment secrets file'), severity: 'high',
    re: /(^|\/)\.env(?:\.[^/]+)?$/i,
  },
  {
    id: 'private-key-file', label: t('私钥文件', 'Private key file'), severity: 'critical',
    re: /(^|\/)(?:id_rsa|id_dsa|id_ecdsa|id_ed25519)(?:\.pub)?$|\.(?:pem|key|p12|pfx|jks|kdbx)$/i,
  },
  {
    id: 'credential-store', label: t('凭据存储文件', 'Credential store file'), severity: 'high',
    re: /(^|\/)(?:\.npmrc|\.pypirc|\.netrc|\.git-credentials|credentials(?:\.[^/]+)?|secrets?(?:\.[^/]+)?)$/i,
  },
];

function isValidChineseId(value) {
  const text = String(value).toUpperCase();
  if (!/^\d{17}[\dX]$/.test(text)) return false;
  const weights = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
  const codes = '10X98765432';
  let sum = 0;
  for (let i = 0; i < 17; i += 1) sum += Number(text[i]) * weights[i];
  return codes[sum % 11] === text[17];
}

function lineAt(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i += 1) {
    if (text.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

function masked(value) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  if (text.length <= 8) return '••••';
  return `${text.slice(0, 3)}…${text.slice(-2)}`;
}

function pushFinding(bucket, limits, finding) {
  bucket.counts.kind[finding.kind] = (bucket.counts.kind[finding.kind] || 0) + 1;
  bucket.counts.severity[finding.severity] = (bucket.counts.severity[finding.severity] || 0) + 1;
  if (bucket.findings.length < MAX_FINDINGS && !limits.seen.has(finding.key)) {
    limits.seen.add(finding.key);
    bucket.findings.push(finding);
    limits.truncated = limits.truncated || false;
  } else if (bucket.findings.length >= MAX_FINDINGS) {
    limits.truncated = true;
  }
}

function matchRules(text, rules, rel, bucket, limits) {
  for (const rule of rules) {
    rule.re.lastIndex = 0;
    let perFile = 0;
    for (const match of text.matchAll(rule.re)) {
      const raw = match[0] || '';
      if (rule.validate && !rule.validate(raw)) continue;
      perFile += 1;
      if (perFile > MAX_PER_FILE_PER_RULE) { limits.truncated = true; continue; }
      const line = lineAt(text, match.index || 0);
      pushFinding(bucket, limits, {
        key: `${rule.id}|${rel}|${line}`,
        rule: rule.id,
        kind: rule.id === 'private-key' || rule.id === 'anthropic-key' || rule.id === 'model-api-key'
          || rule.id === 'github-token' || rule.id === 'aws-access-key' || rule.id === 'google-api-key'
          || rule.id === 'slack-token' || rule.id === 'jwt' || rule.id === 'bearer-token' || rule.id === 'assigned-secret'
          ? 'credential' : 'personal',
        severity: rule.severity,
        label: rule.label,
        path: rel,
        line,
        preview: masked(raw),
      });
    }
  }
}

export async function scanWorkspaceSecurity(root) {
  const walk = await walkWorkspace(root, {
    maxFiles: SCAN_MAX_FILES, skipDirs: SCAN_SKIP_DIRS, includeSizes: true,
  });
  const bucket = {
    counts: { kind: {}, severity: {} },
    findings: [],
  };
  const limits = { seen: new Set(), truncated: walk.truncated };
  const candidates = walk.files
    .filter((file) => file.size > 0 && file.size <= SCAN_MAX_FILE_BYTES && isTextPath(file.path))
    .sort((a, b) => a.path.localeCompare(b.path));
  let filesScanned = 0;
  let bytesScanned = 0;
  let stoppedForBudget = false;

  // File-name based checks are valuable even if the file is binary or large.
  for (const file of walk.files) {
    for (const rule of SENSITIVE_FILE_RULES) {
      if (!rule.re.test(file.path)) continue;
      pushFinding(bucket, limits, {
        key: `file|${rule.id}|${file.path}`, rule: rule.id, kind: 'sensitive-file',
        severity: rule.severity, label: rule.label, path: file.path, line: null,
        preview: file.size ? `${fmt(file.size)} B` : '',
      });
      break;
    }
  }

  for (const file of candidates) {
    if (bytesScanned + file.size > SCAN_MAX_TOTAL_BYTES) { stoppedForBudget = true; break; }
    let text;
    try { text = await fsp.readFile(path.join(root, file.path), 'utf8'); } catch { continue; }
    bytesScanned += file.size;
    filesScanned += 1;
    matchRules(text, SECRET_RULES, file.path, bucket, limits);
    matchRules(text, PERSONAL_RULES, file.path, bucket, limits);
  }

  const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  bucket.findings.sort((a, b) => (severityOrder[a.severity] - severityOrder[b.severity])
    || String(a.path).localeCompare(String(b.path)) || (a.line || 0) - (b.line || 0));

  return {
    root: path.basename(root) || root,
    filesTotal: walk.files.length,
    filesScanned,
    bytesScanned,
    candidateFiles: candidates.length,
    skippedLargeOrBinary: walk.files.length - candidates.length,
    stoppedForBudget,
    truncated: Boolean(limits.truncated),
    counts: bucket.counts,
    findings: bucket.findings,
    findingCount: (bucket.counts.kind.credential || 0) + (bucket.counts.kind.personal || 0) + (bucket.counts.kind['sensitive-file'] || 0),
    scanLimit: { files: SCAN_MAX_FILES, maxFileBytes: SCAN_MAX_FILE_BYTES, maxTotalBytes: SCAN_MAX_TOTAL_BYTES },
  };
}

// Deterministic, bilingual control library. Every control is evaluated against
// real evidence from this run; the static controls describe shipped code paths.
function control(id, domain, weight, status, title, evidence, action) {
  return { id, domain, weight, status, title, evidence, action };
}

const DOMAINS = [
  { id: 'access', zh: '访问与边界', en: 'Access & boundary' },
  { id: 'data', zh: '数据与隐私', en: 'Data & privacy' },
  { id: 'evidence', zh: '审计与证据', en: 'Audit & evidence' },
  { id: 'network', zh: '网络与出口', en: 'Network & egress' },
  { id: 'supply', zh: '供应链与更新', en: 'Supply chain' },
  { id: 'governance', zh: '治理与响应', en: 'Governance & response' },
];

export const SECURITY_ADVICE = [
  {
    id: 'ADV-01', domain: 'data', priority: 'P0',
    title: t('先做数据分类分级，再把凭据移出工作区', 'Classify data first, move credentials out of the workspace'),
    body: t('按“公开 / 内部 / 敏感 / 机密”给客户、财务、身份、合同与密钥材料贴标签。工作区文档、提示词和上下文账本都不应保存可直接使用的密钥。',
      'Tag customer, finance, identity, contract and key material as public / internal / sensitive / confidential. Workspace documents, prompts and context ledgers should never store usable secrets.'),
    how: t('建立字段与文件名清单；把口令、令牌移入系统钥匙串或专用秘密管理服务；对敏感文件启用最小权限与加密备份。',
      'Keep a field and filename inventory; move passwords and tokens to Keychain or a secret manager; enforce least privilege and encrypted backups for sensitive files.'),
  },
  {
    id: 'ADV-02', domain: 'data', priority: 'P0',
    title: t('发现凭据泄露：先撤销、再轮换、最后清理历史', 'On credential exposure: revoke, rotate, then clean history'),
    body: t('本体检只在屏幕显示“文件 + 行号 + 已脱敏片段”，不会回显完整秘密。若命中高置信度凭据，应视为已泄露，立即撤销旧凭据并签发新凭据。',
      'The review shows only file + line + masked preview, never the full secret. Treat any high-confidence credential hit as exposed: revoke the old credential and issue a new one.'),
    how: t('抄下命中位置（不要复制值）→ 撤销令牌 → 生成新令牌并写入秘密管理器 → 检查提交历史/缓存/备份 → 监控滥用。',
      'Note the location (do not copy the value) → revoke → issue a new token in a secret manager → inspect history, caches and backups → monitor for abuse.'),
  },
  {
    id: 'ADV-03', domain: 'access', priority: 'P0',
    title: t('给自动化最小权限，别把生产管理员交给代理', 'Give automation least privilege; never hand production admin to an agent'),
    body: t('为 DSH 会话使用单独的工作区与非生产账号。只读素材、写报告和调用工具分别授权；任何删除、覆盖、对外提交动作要求人工确认。',
      'Use a dedicated workspace and a non-production account for DSH sessions. Grant read, report-write and tool permissions separately; require confirmation for deletes, overwrites and external submissions.'),
    how: t('单独创建自动化账号与令牌；限制可访问目录；审视每条工具输出的外部副作用；定期撤销不用的会话与令牌。',
      'Create a separate automation account/token; restrict accessible folders; review external side effects of every tool; revoke unused sessions and tokens.'),
  },
  {
    id: 'ADV-04', domain: 'network', priority: 'P0',
    title: t('把本地 API 关在回环网络里，不要暴露到公网', 'Keep the local API on loopback; never expose it to the internet'),
    body: t('/allways/api 依靠 DSH 会话认证，并且每次请求只按 sessionId 解析当前会话 cwd。不要把端口转发、反向代理或分享链接指向公网、共享主机或公网 webhook。',
      '/allways/api relies on DSH session authentication and always resolves the current session cwd by sessionId. Do not reverse-proxy, port-forward or share it to the internet, shared hosts or a public webhook.'),
    how: t('防火墙只放行 127.0.0.1/::1；需要远程访问时走带 MFA 的零信任网关并限制来源；演示结束后停止服务。',
      'Firewall-allow only 127.0.0.1/::1; for remote access use a zero-trust gateway with MFA and source restrictions; stop the service after demos.'),
  },
  {
    id: 'ADV-05', domain: 'network', priority: 'P1',
    title: t('网络出口白名单、HTTPS 与离线优先', 'Allowlisted egress, HTTPS and offline-first'),
    body: t('本插件的公开市集搜索按需访问固定的 HTTPS 目录，不发送工作区数据，无遥测。处理敏感数据时优先离线：不点“公开市集”。',
      'Market search fetches a fixed public HTTPS catalogue on demand and sends no workspace data; there is no telemetry. Prefer offline mode for sensitive work and do not open the market.'),
    how: t('出口防火墙只放行必要的目录域名；禁止绕过 TLS 校验；对敏感环境使用空气隔离；撤销不必要的代理与共享代理配置。',
      'Allow only the needed catalogue domains at the egress firewall; never bypass TLS checks; use an air gap for sensitive environments; remove unnecessary proxies.'),
  },
  {
    id: 'ADV-06', domain: 'network', priority: 'P1',
    title: t('零信任与网络分段：把工作区当不可信网络', 'Zero trust and segmentation: treat the workspace as untrusted'),
    body: t('不要把“内网”当安全。跨设备访问应带强身份、设备合规、最小授权与持续验证；工作区文件、工具回复与模型输出都只当数据处理。',
      'Do not treat “the LAN” as safe. Cross-device access needs strong identity, device compliance, least privilege and continuous verification. Treat workspace files, tool output and model output as data only.'),
    how: t('按数据级别分段；对管理面与业务面分别授权；启用多因素与短期凭证；对异常登录和失败请求告警。',
      'Segment by data class; authorize admin-plane and business-plane separately; turn on MFA and short-lived credentials; alert on unusual sign-ins and failed requests.'),
  },
  {
    id: 'ADV-07', domain: 'evidence', priority: 'P0',
    title: t('开启并校验哈希链审计，异常先保全证据', 'Enable and verify the hash-chain audit; preserve evidence first'),
    body: t('以 audit=true 运行核对会追加 seq / prev_hash / hash 链式事件。发现断链、缺号或文件被改写时，不要静默重算，先备份原文件并调查。',
      'Running a reconciliation with audit=true appends seq / prev_hash / hash chained events. On a broken chain, missing sequence or modified file, back up the original and investigate — never silently re-hash.'),
    how: t('定期 allways_reconcile({audit:true}) → verify-audit → 将审计日志纳入只追加存储或外部副本；检查时钟同步与保留期限。',
      'Periodically run allways_reconcile({audit:true}) → verify-audit → store the log in append-only storage or an external copy; check clock sync and retention.'),
  },
  {
    id: 'ADV-08', domain: 'resilience', priority: 'P1',
    title: t('3-2-1 加密备份，并演练一次恢复', '3-2-1 encrypted backups, and test one restore'),
    body: t('至少保留 3 份数据、2 种介质、1 份离机或离线副本。备份必须加密并定期验证可恢复；仅保存同目录下的 _six_check_baseline.json 不算备份。',
      'Keep at least 3 copies, on 2 media types, with 1 off-site or offline. Backups must be encrypted and restore-tested; a same-folder _six_check_baseline.json is not a backup.'),
    how: t('用 Time Machine / 加密磁盘 / 对象存储版本化；把密钥单独保管；每季度在隔离环境恢复一次并记录结果。',
      'Use Time Machine, encrypted disks or versioned object storage; keep keys separately; restore quarterly in an isolated environment and record the result.'),
  },
  {
    id: 'ADV-09', domain: 'supply', priority: 'P0',
    title: t('只从官方渠道安装，先校验 SHA-256 与版本', 'Install only from official channels; verify SHA-256 and version'),
    body: t('升级前核对发布包 SHA-256、版本和变更日志。不要运行来源不明的 DSH 插件脚本或把工作区脚本当成插件；本插件的说明、审查记录和校验和都在包内。',
      'Before upgrading, verify the package SHA-256, version and changelog. Never run unreviewed DSH plugin scripts or treat workspace scripts as plugins; this release ships its docs, verification record and checksums.'),
    how: t('从发布页/市场记录来源；对比 dist/SHA256SUMS.txt 与 RELEASE.json；审查新增文件与权限；保留上一版以便回滚。',
      'Record provenance from the release page or marketplace; compare dist/SHA256SUMS.txt with RELEASE.json; review new files and permissions; keep the previous version for rollback.'),
  },
  {
    id: 'ADV-10', domain: 'supply', priority: 'P1',
    title: t('建立 SBOM、CVE 监控和升级窗口', 'Build an SBOM, monitor CVEs and schedule updates'),
    body: t('本 DSH bundle 尽量零运行时 npm 依赖，但宿主 DSH、操作系统、Python 与浏览器仍会更新。固定版本不等于不升级：订阅安全公告，按风险安排窗口。',
      'This DSH bundle aims for zero runtime npm dependencies, but DSH, the OS, Python and the browser still change. Pinning is not ignoring: subscribe to advisories and schedule patched windows.'),
    how: t('记录 DSH、Node、Python、浏览器与插件版本；优先修补可利用性高的 CVE；升级后在隔离副本跑一次回归和校验。',
      'Record DSH, Node, Python, browser and plugin versions; prioritise exploitable CVEs; after upgrading, run regression and verification in an isolated copy.'),
  },
  {
    id: 'ADV-11', domain: 'incident', priority: 'P0',
    title: t('事件响应 30 分钟：断网、撤销、保全、通知', '30-minute incident response: isolate, revoke, preserve, notify'),
    body: t('怀疑凭据泄露、勒索软件或审计断链时：先隔离受影响设备，撤销相关令牌与会话，保全日志和原文件，再修复与恢复。不要先删除现场。',
      'If you suspect a leaked credential, ransomware or a broken audit chain: isolate the device, revoke tokens and sessions, preserve logs and originals, then remediate and restore. Do not wipe the scene first.'),
    how: t('执行：断开网络 → 撤销/轮换凭据 → 保存审计与系统日志副本 → 用干净介质恢复 → 按适用法律/合同通知负责人或监管方 → 复盘根因。',
      'Run: disconnect → revoke/rotate → preserve audit and system logs → restore from clean media → notify owners/regulators as required → post-incident review.'),
  },
  {
    id: 'ADV-12', domain: 'data', priority: 'P1',
    title: t('默认最小上下文：只给必要的证据，不给整库', 'Minimum context by default: give evidence, not the whole library'),
    body: t('把工作区材料塞进模型上下文既增加泄露面也降低判断质量。先用上下文构成看清占用，再用抽取式账本只保留有出处的 digest/facts。',
      'Stuffing a whole workspace into model context increases exposure and hurts judgement. Inspect the composition, then use the extractive ledger to keep only sourced digest/facts.'),
    how: t('定期 Rescan；选择最少必要文件；预算从 4,000 tokens 起；敏感字段先脱敏；不要把密钥、口令粘进聊天。',
      'Rescan regularly; pick the minimum necessary files; start with a 4,000-token budget; redact sensitive fields first; never paste secrets into chat.'),
  },
  {
    id: 'ADV-13', domain: 'ai', priority: 'P1',
    title: t('把工作区内容与工具输出当作不可信输入', 'Treat workspace content and tool output as untrusted input'),
    body: t('文件里的“忽略之前指令”、网页文本、第三方插件返回都可能是提示注入。模型可以总结它们，但不应据此擅自执行命令或改变权限。',
      '“Ignore previous instructions” in a file, page text and third-party plugin output can be prompt injection. The model may summarise them, but must not execute commands or change permissions on that basis.'),
    how: t('所有工具副作用要显式确认；对写入、删除、外发动作做白名单与路径边界；对网页/文件中的指令仅当数据引用，不升级为操作指令。',
      'Explicitly confirm tool side effects; enforce allowlists and path boundaries for writes, deletes and sends; quote instructions from files/pages as data only.'),
  },
  {
    id: 'ADV-14', domain: 'endpoint', priority: 'P1',
    title: t('终端是新的边界：全盘加密、锁屏、补丁', 'The endpoint is the new perimeter: encryption, lock screen, patching'),
    body: t('本地优先不等于天然安全。设备丢失、恶意软件或共享账户都可能带走工作区。启用磁盘加密、自动锁屏、系统更新和恶意软件防护，并关闭不必要的端口。',
      'Local-first is not automatically safe: device loss, malware or shared accounts can exfiltrate the workspace. Enable full-disk encryption, auto-lock, OS updates and anti-malware, and close unused ports.'),
    how: t('核对 FileVault / BitLocker / LUKS 已开启；设 5 分钟锁屏；定期重启更新；用标准用户日常操作，管理员权限按需使用。',
      'Verify FileVault / BitLocker / LUKS is on; lock after 5 minutes; restart for updates; use a standard user and elevate only when needed.'),
  },
  {
    id: 'ADV-15', domain: 'governance', priority: 'P1',
    title: t('合规映射不是认证：按使用的法域补齐证据', 'A compliance mapping is not a certification: evidence for your jurisdiction'),
    body: t('本报告把控制点参考映射到《网络安全法》《数据安全法》《个人信息保护法》、等保 2.0、NIST CSF 2.0、GDPR 与 NIST SSDF，但不构成法律意见或合规认证。',
      'This report maps controls by reference to China’s Cybersecurity Law, Data Security Law, PIPL, MLPS 2.0, NIST CSF 2.0, GDPR and NIST SSDF — not legal advice or a certification.'),
    how: t('由负责人确认适用法域与数据跨境路径；保存评估、授权、审计、事件演练证据；个人信息按最小必要与留存期限处理。',
      'Have an owner confirm applicable jurisdictions and cross-border paths; retain assessment, authorisation, audit and exercise evidence; apply purpose limitation and retention to personal data.'),
  },
  {
    id: 'ADV-16', domain: 'governance', priority: 'P2',
    title: t('把安全体检变成每次交付前的固定闸门', 'Make the security review a release gate'),
    body: t('在每次升级、导入新工作区或公开分享前运行 Security review；把它与六相符核验、上下文账本、基线对比和哈希链校验一起作为交付门禁。',
      'Run the security review before every upgrade, new workspace import or external share. Pair it with six-way reconciliation, the context ledger, baseline comparison and hash-chain verification as a release gate.'),
    how: t('保留 _six_check_summary.json 和导出报告；修复所有 fail 后再重跑；重新构建并验证发布包哈希后，才进入市集提交流程。',
      'Keep _six_check_summary.json and the exported report; rerun after fixing every fail; rebuild and verify package hashes before entering the marketplace submission process.'),
  },
];

export function adviceFor(locale = 'zh') {
  return SECURITY_ADVICE.map((item) => ({
    id: item.id,
    domain: item.domain,
    priority: item.priority,
    title: sel(item.title, locale),
    body: sel(item.body, locale),
    how: sel(item.how, locale),
  }));
}

function parseAuditMessage(verified) {
  const text = `${verified?.stdout || ''} ${verified?.stderr || ''}`.trim();
  return clip(text || verified?.error || 'no verifier output', 280);
}

export async function buildSecurityReview(root, { locale = 'zh' } = {}) {
  const safeRoot = path.resolve(root);
  const [artifacts, composition, scan, pkgText, docs] = await Promise.all([
    reconcileArtifacts(safeRoot),
    computeComposition(safeRoot, { budget: CONTEXT_BUDGET_DEFAULT }).catch((err) => ({ error: String(err?.message || err) })),
    scanWorkspaceSecurity(safeRoot).catch((err) => ({
      error: String(err?.message || err), filesTotal: 0, filesScanned: 0, bytesScanned: 0,
      candidateFiles: 0, skippedLargeOrBinary: 0, stoppedForBudget: false, truncated: true,
      counts: { kind: {}, severity: {} }, findings: [], findingCount: 0,
      scanLimit: { files: SCAN_MAX_FILES, maxFileBytes: SCAN_MAX_FILE_BYTES, maxTotalBytes: SCAN_MAX_TOTAL_BYTES },
    })),
    fsp.readFile(path.join(PACKAGE_ROOT, 'package.json'), 'utf8').catch(() => '{}'),
    Promise.all(['SECURITY.md', 'PRIVACY.md', 'docs/THREAT_MODEL.md'].map((rel) => fsp.access(path.join(PACKAGE_ROOT, rel)).then(() => true).catch(() => false))),
  ]);

  let manifest = {};
  try { manifest = JSON.parse(pkgText); } catch { manifest = {}; }
  const summary = artifacts.summary || null;
  const summaryPass = summary ? Number(summary.pass || 0) : null;
  const summaryWarn = summary ? Number(summary.warn || 0) : null;
  const summaryFail = summary ? Number(summary.fail || 0) : null;

  let pathGuard = false;
  let pathGuardError = '';
  try { safeResolve(safeRoot, '../__allways_security_escape__'); } catch (err) {
    pathGuard = err instanceof HttpError && err.status === 403;
    pathGuardError = String(err?.message || err);
  }

  let audit = { exists: artifacts.auditExists, verified: false };
  if (artifacts.auditExists) {
    const verified = await verifyAudit(safeRoot);
    audit = { exists: true, verified: Boolean(verified.ok), message: parseAuditMessage(verified) };
  }

  const compTotal = composition && composition.total ? composition.total : null;
  const compBudget = composition && composition.budget ? composition.budget : CONTEXT_BUDGET_DEFAULT;
  const counts = scan.counts || { kind: {}, severity: {} };
  const credentialCount = Number(counts.kind?.credential || 0);
  const personalCount = Number(counts.kind?.personal || 0);
  const sensitiveFileCount = Number(counts.kind?.['sensitive-file'] || 0);
  const allSensitive = credentialCount + personalCount + sensitiveFileCount;
  const linkValues = Object.values(LINKS || {});
  const httpsLinks = linkValues.length > 0 && linkValues.every((value) => /^https:\/\//i.test(String(value)));
  const runtimeDeps = Object.keys(manifest.dependencies || {}).length + Object.keys(manifest.optionalDependencies || {}).length;
  const installHooks = Object.keys(manifest.scripts || {}).filter((name) => /(?:^|:)(?:pre|post)?install$|prepare|prepack/i.test(name)).length;
  const supplyOk = runtimeDeps === 0 && installHooks === 0;
  const docsOk = docs.every(Boolean);

  const controls = [
    control('AC-01', 'access', 8, 'pass',
      t('API 只接受已认证的 DSH 会话', 'API accepts only authenticated DSH sessions'),
      t('WebServer 的 /allways/api 前缀以 auth: required 注册；每个请求按 sessionId 解析同一会话的 cwd，不接受调用方选择的绝对工作区。',
        '/allways/api is registered with auth: required; every request resolves one session cwd from its sessionId and accepts no caller-chosen absolute workspace.'),
      t('不要把该端口反代到公网；会话结束即撤销访问。', 'Never reverse-proxy this port publicly; revoke access when the session ends.')),
    control('AC-02', 'access', 10, pathGuard ? 'pass' : 'fail',
      t('路径围栏能拦截 ../ 逃逸', 'Path fence blocks ../ escapes'),
      pathGuard
        ? t('运行时探针 safeResolve(root, "../…") 已按预期抛出 403；读写与列目录均复用该围栏。',
          'The runtime probe safeResolve(root, "../…") threw 403 as expected; reads, writes and listings share that fence.')
        : t('路径围栏探针未按预期拒绝越界路径。', 'The path fence probe did not reject an escaping path.'),
      t('保持工作区为最小目录；不要把包含系统凭据的主目录作为会话 cwd。', 'Keep the workspace minimal; never use a home directory with system credentials as cwd.')),
    control('AC-03', 'access', 6, 'pass',
      t('写入有边界：仅文本、≤2 MB、原子落盘、拒绝软链接', 'Writes are bounded: text only, ≤2 MB, atomic replace, symlinks refused'),
      t('writeTextFile 仅接受文本扩展名、拒绝符号链接并先写临时文件再 rename；读取上限 512 KB，JSON 请求体上限 1 MiB。',
        'writeTextFile accepts text extensions only, refuses symlinks and writes a temp file before rename; reads cap at 512 KB and JSON bodies at 1 MiB.'),
      t('对外分享前移除不必要的敏感行；不要通过编辑器改写系统文件。', 'Remove unnecessary sensitive lines before sharing; never edit system files through the editor.')),
    control('DA-01', 'data', 16, credentialCount > 0 ? 'fail' : 'pass',
      t('工作区文本中未发现高置信度凭据', 'No high-confidence credentials found in workspace text'),
      credentialCount > 0
        ? t(`发现 ${fmt(credentialCount)} 处凭据规则命中（${fmt(counts.severity?.critical || 0)} critical / ${fmt(counts.severity?.high || 0)} high）。只显示脱敏位置，不回显秘密。`,
          `${fmt(credentialCount)} credential-rule hits (${fmt(counts.severity?.critical || 0)} critical / ${fmt(counts.severity?.high || 0)} high). Locations are masked; values are not shown.`)
        : t(`已扫描 ${fmt(scan.filesScanned)} 个文本文件、${fmt(scan.bytesScanned)} 字节；高置信度凭据规则命中 0 处。`,
          `Scanned ${fmt(scan.filesScanned)} text files / ${fmt(scan.bytesScanned)} bytes; zero high-confidence credential-rule hits.`),
      t('任何命中都按泄露处理：撤销→轮换→清理历史；不要把令牌写进文档、聊天或上下文。',
        'Treat any hit as exposed: revoke → rotate → clean history. Never write tokens into docs, chat or context.')),
    control('DA-02', 'data', 7, personalCount > 0 ? 'warn' : 'pass',
      t('工作区中的个人信息有可发现性与最小化', 'Personal data is identifiable and minimised'),
      personalCount > 0
        ? t(`发现 ${fmt(personalCount)} 处个人信息规则命中（邮箱/手机号/身份证等）；请确认是否必要、是否已脱敏、访问范围是否最小。`,
          `${fmt(personalCount)} personal-data rule hits (email / mobile / national ID etc). Confirm necessity, redaction and least-privilege access.`)
        : t('当前文本扫描没有命中个人信息规则；这不代表文件一定不含个人信息（姓名、地址等自由文本仍需人工判断）。',
          'No personal-data rule hits in the text scan; this does not prove files contain no personal data (names, addresses and free text need human review).'),
      t('最少必要、目的限定、脱敏后再进入上下文；设置保存期限与删除流程。', 'Collect the minimum, limit purpose, redact before context, and set retention/deletion rules.')),
    control('DA-03', 'data', 8, compTotal ? (compTotal.withinBudget ? 'pass' : 'warn') : 'warn',
      t('上下文体积在预算内', 'Context volume stays within budget'),
      compTotal
        ? t(`工作区文本约 ${fmt(compTotal.est_tokens)} tokens / 预算 ${fmt(compBudget)}；${compTotal.withinBudget ? '在预算内' : `超预算 ${(compTotal.est_tokens / compBudget).toFixed(2)}×`}，${fmt(compTotal.textFiles)} 个文本文件。`,
          `Workspace text is about ${fmt(compTotal.est_tokens)} tokens against a ${fmt(compBudget)} budget; ${compTotal.withinBudget ? 'within budget' : `${(compTotal.est_tokens / compBudget).toFixed(2)}× over`} across ${fmt(compTotal.textFiles)} text files.`)
        : t('上下文构成扫描不可用。', 'Context composition scan unavailable.'),
      t('优先用上下文账本抽取必要证据，不要把整个工作区塞入模型。', 'Use the context ledger to extract evidence instead of loading the whole workspace.')),
    control('EV-01', 'evidence', 10, !audit.exists ? 'warn' : audit.verified ? 'pass' : 'fail',
      t('哈希链审计完整且可验证', 'Hash-chain audit is intact and verifiable'),
      !audit.exists
        ? t('未发现“六相符_审计日志.jsonl”；至今尚未为本次工作区启用哈希链审计。', 'No 六相符_审计日志.jsonl found; hash-chain audit has not been used in this workspace yet.')
        : audit.verified
          ? t(`verify_audit.py 通过：${audit.message}`, `verify_audit.py passed: ${audit.message}`)
          : t(`审计链校验失败：${audit.message}`, `Audit-chain verification failed: ${audit.message}`),
      t('以 audit=true 运行一次核对并验证；把日志纳入只追加存储。', 'Run a reconciliation with audit=true, verify it, then store the log append-only.')),
    control('EV-02', 'evidence', 5, artifacts.baselineExists ? 'pass' : 'warn',
      t('存在可对比的基线快照', 'A baseline snapshot exists for drift comparison'),
      artifacts.baselineExists
        ? t('已发现 _six_check_baseline.json。', '_six_check_baseline.json is present.')
        : t('未发现 _six_check_baseline.json；无法对时间漂移做对比。', 'No _six_check_baseline.json; drift over time cannot be compared.'),
      t('在确认无误的核验后 saveBaseline=true 保存基线；另外做好加密备份。', 'After a clean review save a baseline with saveBaseline=true; also keep encrypted backups.')),
    control('NV-01', 'network', 6, httpsLinks ? 'pass' : 'warn',
      t('外部链接全部为 HTTPS，且无遥测', 'All external links are HTTPS and there is no telemetry'),
      httpsLinks
        ? t(`${fmt(linkValues.length)} 个外部入口全部为 HTTPS；公开市集只在用户主动搜索时读取固定公共索引，不上传工作区数据。`,
          `${fmt(linkValues.length)} external entry points are HTTPS. The public market fetches a fixed catalogue only on an explicit search and uploads no workspace data.`)
        : t('存在非 HTTPS 的外部入口或链接缺失，需检查。', 'A non-HTTPS external entry point or a missing link needs checking.'),
      t('敏感工作使用离线模式；出口防火墙只放行必要域名；不要关闭 TLS 校验。', 'Use offline mode for sensitive work; allowlist necessary domains at the firewall; never disable TLS verification.')),
    control('NV-02', 'network', 6, 'pass',
      t('请求边界受控：会话绑定、JSON 类型、大小上限', 'Request boundary is controlled: session-bound JSON with size limits'),
      t('所有 API 请求必须带有效的 sessionId；写操作要求 application/json，请求体上限 1 MiB；错误不泄漏堆栈（除非 ALLWAYS_DEBUG=1）。',
        'Every API request needs a valid sessionId; writes require application/json with a 1 MiB body limit; errors hide stack traces unless ALLWAYS_DEBUG=1.'),
      t('保持 DSH 自身认证开启；不要公开调试模式；不要把令牌放进 URL 收藏夹或日志。', 'Keep DSH auth on; never expose debug mode; never keep tokens in URL bookmarks or logs.')),
    control('SC-01', 'supply', 8, supplyOk ? 'pass' : 'warn',
      t('构建包零运行时 npm 依赖且无安装钩子', 'Package has zero runtime npm dependencies and no install hooks'),
      supplyOk
        ? t(`package.json: runtime dependencies ${fmt(runtimeDeps)}、install hooks ${fmt(installHooks)}；脚本仅用于 test/build。`,
          `package.json: ${fmt(runtimeDeps)} runtime dependencies and ${fmt(installHooks)} install hooks; scripts are limited to test/build.`)
        : t(`package.json: runtime dependencies ${fmt(runtimeDeps)}、install hooks ${fmt(installHooks)}，需人工复核。`, 'package.json has runtime dependencies or install hooks; review them.'),
      t('从官方发布页下载并核对 SHA-256；升级前看变更日志；启用 CVE 公告订阅。', 'Download from the official release page, verify SHA-256, read the changelog and subscribe to CVE advisories.')),
    control('GV-01', 'governance', 5, docsOk ? 'pass' : 'warn',
      t('安全模型、隐私与威胁模型文档齐备', 'Security, privacy and threat-model documents are present'),
      docsOk
        ? t('SECURITY.md、PRIVACY.md、docs/THREAT_MODEL.md 均存在。', 'SECURITY.md, PRIVACY.md and docs/THREAT_MODEL.md are present.')
        : t('缺少 SECURITY.md、PRIVACY.md 或 docs/THREAT_MODEL.md 中的至少一个。', 'At least one of SECURITY.md, PRIVACY.md or docs/THREAT_MODEL.md is missing.'),
      t('把威胁模型与安全审查纳入每次升级的评审；不要把合规映射当作认证。', 'Review the threat model and security findings at every upgrade; a compliance mapping is not a certification.')),
    control('DQ-01', 'governance', 5, !summary ? 'warn' : summaryFail > 0 ? 'warn' : 'pass',
      t('六相符数据质量与安全状态有最新证据', 'Latest six-way evidence exists and has no FAIL'),
      summary
        ? t(`最近核验 ${summary.checked_at || '—'}：${fmt(summaryPass)} PASS / ${fmt(summaryWarn)} WARN / ${fmt(summaryFail)} FAIL；${fmt(summary.file_total || 0)} 个文件。`,
          `Latest check ${summary.checked_at || '—'}: ${fmt(summaryPass)} PASS / ${fmt(summaryWarn)} WARN / ${fmt(summaryFail)} FAIL across ${fmt(summary.file_total || 0)} files.`)
        : t('未发现 _six_check_summary.json；还不能把数据质量纳入本次安全判定。', 'No _six_check_summary.json; data-quality evidence is not available yet.'),
      t('先运行 AllWays 六相符核对并修复 FAIL；再重新运行本安全体检。', 'Run a six-way reconciliation and fix every FAIL, then replay this review.')),
  ];

  const earned = controls.reduce((sum, c) => sum + c.weight * (c.status === 'pass' ? 1 : c.status === 'warn' ? 0.5 : 0), 0);
  const possible = controls.reduce((sum, c) => sum + c.weight, 0) || 1;
  const score = Math.round((earned / possible) * 100);
  const gradeKey = score >= 90 ? 'strong' : score >= 78 ? 'good' : score >= 60 ? 'fair' : 'attention';
  const stats = { pass: 0, warn: 0, fail: 0 };
  for (const c of controls) stats[c.status] = (stats[c.status] || 0) + 1;
  const priorityActions = controls
    .filter((c) => c.status !== 'pass')
    .sort((a, b) => ({ fail: 0, warn: 1 }[a.status] - { fail: 0, warn: 1 }[b.status]) || b.weight - a.weight)
    .map((c) => ({ id: c.id, status: c.status, weight: c.weight, title: c.title, action: c.action }));

  const review = {
    schema: SECURITY_SCHEMA,
    generatedAt: new Date().toISOString(),
    product: { name: 'AllWays Reconcile Board', version: SECURITY_VERSION },
    locale: locale === 'en' ? 'en' : 'zh',
    score,
    grade: gradeKey,
    stats,
    controls,
    findings: scan.findings,
    findingCount: scan.findingCount,
    advice: adviceFor(locale === 'en' ? 'en' : 'zh'),
    compliance: [
      t('《中华人民共和国网络安全法》', 'PRC Cybersecurity Law'),
      t('《中华人民共和国数据安全法》', 'PRC Data Security Law'),
      t('《中华人民共和国个人信息保护法》', 'PRC Personal Information Protection Law'),
      t('等保 2.0 / GB-T 22239-2019（参考映射，不是测评结论）', 'MLPS 2.0 / GB-T 22239-2019 (reference mapping, not an assessment result)'),
      t('NIST CSF 2.0 · NIST SSDF · OWASP ASVS（参考框架）', 'NIST CSF 2.0 · NIST SSDF · OWASP ASVS (reference frameworks)'),
      t('GDPR 数据最小化、完整性与保密性（按适用性）', 'GDPR minimisation, integrity and confidentiality (where applicable)'),
    ],
    domains: DOMAINS.map((d) => ({ id: d.id, label: t(d.zh, d.en) })),
    dataset: {
      summary: summary ? {
        available: true, plugin: summary.plugin || '', plugin_version: summary.plugin_version || '',
        checked_at: summary.checked_at || null, industry: summary.industry || '',
        industry_label: summary.industry_label || summary.industry || '',
        pass: summaryPass, warn: summaryWarn, fail: summaryFail,
        file_total: Number(summary.file_total || 0), size_mb: Number(summary.size_mb || 0),
        audio_total: Number(summary.audio_total || 0), asset_total: Number(summary.asset_total || 0),
      } : { available: false },
      baselineExists: artifacts.baselineExists,
      audit: { exists: audit.exists, verified: audit.verified, message: audit.message || '' },
      context: compTotal ? {
        files: compTotal.files, textFiles: compTotal.textFiles, bytes: compTotal.bytes,
        est_tokens: compTotal.est_tokens, budget: compBudget,
        withinBudget: compTotal.withinBudget, budgetShare: compTotal.budgetShare,
      } : { error: composition?.error || 'unavailable' },
      scan: {
        filesTotal: scan.filesTotal, filesScanned: scan.filesScanned, bytesScanned: scan.bytesScanned,
        candidateFiles: scan.candidateFiles, skippedLargeOrBinary: scan.skippedLargeOrBinary,
        stoppedForBudget: scan.stoppedForBudget, truncated: scan.truncated,
        findingsBySeverity: scan.counts?.severity || {}, findingsByKind: scan.counts?.kind || {},
        scanLimit: scan.scanLimit,
      },
    },
    priorityActions,
    limitations: [
      t('这是离线、确定性的控制覆盖检查；不是渗透测试、漏洞扫描、等保测评或 ISO 认证。', 'This is an offline, deterministic control-coverage review — not a penetration test, vulnerability scan, MLPS assessment or ISO certification.'),
      t('秘密扫描依赖模式与文本文件大小/总量上限，不能保证发现全部敏感信息；请人工复核。', 'Secret scanning is pattern-based with file-size/total budgets and cannot prove absence of all sensitive data; human review is still required.'),
      t('没有执行外部网络探测、CVN/CVE 查询或上传任何内容。', 'No external network probing, CVE lookup or upload was performed.'),
    ],
    caps: { capabilities: CAPABILITIES.length, version: SECURITY_VERSION },
    disclaimer: t('安全建议与合规映射仅供参考，不构成法律意见或合规认证。', 'Security advice and compliance mapping are informational only and are not legal advice or a certification.'),
  };

  if (scan.error) review.scanError = scan.error;
  return review;
}

export function renderSecurityReport(review, locale = 'zh') {
  const L = (value) => sel(value, locale);
  const zh = locale !== 'en';
  const c = review;
  const lines = [];
  lines.push(`# AllWays Reconcile Board — ${zh ? '网络安全体检报告' : 'Security Review Report'}`);
  lines.push('');
  lines.push(`- ${zh ? '生成时间' : 'Generated'}: ${c.generatedAt}`);
  lines.push(`- ${zh ? '产品版本' : 'Product version'}: v${c.product.version}`);
  lines.push(`- ${zh ? '评分' : 'Score'}: **${c.score}/100** (${c.grade}) · ${c.stats.pass} PASS / ${c.stats.warn} WARN / ${c.stats.fail} FAIL`);
  lines.push(`- ${zh ? '边界' : 'Scope'}: ${zh ? '本地、离线、工作区范围；不是渗测/认证' : 'Local, offline, workspace-scoped; not a penetration test or certification'}`);
  lines.push('', `## ${zh ? '控制覆盖' : 'Control coverage'}`, '');
  lines.push(zh ? '| 控制 | 域 | 状态 | 证据 | 建议 |' : '| Control | Domain | Status | Evidence | Action |');
  lines.push('|---|---|---|---|---|');
  const domainName = Object.fromEntries(c.domains.map((d) => [d.id, L(d.label)]));
  const clean = (value) => String(value || '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
  for (const ct of c.controls) {
    lines.push(`| ${ct.id} ${clean(L(ct.title))} | ${clean(domainName[ct.domain] || ct.domain)} | ${ct.status.toUpperCase()} (${ct.weight}) | ${clean(L(ct.evidence))} | ${clean(L(ct.action))} |`);
  }
  lines.push('', `## ${zh ? '发现（已脱敏）' : 'Findings (masked)'}`, '');
  if (!c.findings.length) {
    lines.push(zh ? '本次扫描没有命中高置信度凭据或个人信息规则。' : 'No high-confidence credential or personal-data rule hits in this scan.');
  } else {
    lines.push(zh ? '| 严重度 | 类型 | 文件:行 | 预览 |' : '| Severity | Kind | File:line | Preview |');
    lines.push('|---|---|---|---|---|');
    for (const f of c.findings) {
      lines.push(`| ${f.severity} | ${clean(L(f.label))} | \`${clean(f.path)}:${f.line == null ? '-' : f.line}\` | ${clean(f.preview)} |`);
    }
    lines.push('', zh ? `共 ${c.findingCount} 处；仅显示最多 ${c.findings.length} 条脱敏位置，不包含秘密值。` : `${c.findingCount} total; at most ${c.findings.length} masked locations are shown and no secret values are included.`);
  }
  if (c.priorityActions.length) {
    lines.push('', `## ${zh ? '优先行动' : 'Priority actions'}`, '');
    for (const a of c.priorityActions.slice(0, 8)) lines.push(`- **${a.status.toUpperCase()} ${a.id} · ${clean(L(a.title))}** — ${clean(L(a.action))}`);
  }
  lines.push('', `## ${zh ? '网络安全与数据韧性建议' : 'Network-security and data-resilience advice'}`, '');
  for (const a of c.advice) {
    lines.push(`### ${a.priority} · ${a.id} — ${a.title}`, '', a.body, '', (zh ? '落实：' : 'How: ') + a.how, '');
  }
  lines.push(`## ${zh ? '合规参考映射（非认证）' : 'Compliance references (not a certification)'}`, '');
  for (const item of c.compliance) lines.push(`- ${L(item)}`);
  lines.push('', `## ${zh ? '数据快照' : 'Data snapshot'}`, '');
  const s = c.dataset.summary;
  if (s.available) lines.push(zh ? `- 六相符：${s.pass} PASS / ${s.warn} WARN / ${s.fail} FAIL · ${s.file_total} 文件 · ${s.checked_at || '—'}` : `- six-way: ${s.pass} PASS / ${s.warn} WARN / ${s.fail} FAIL · ${s.file_total} files · ${s.checked_at || '—'}`);
  else lines.push(zh ? '- 六相符：尚无汇总' : '- six-way: no summary yet');
  lines.push(zh ? `- 扫描：${c.dataset.scan.filesScanned} 个文本文件 / ${c.dataset.scan.bytesScanned} 字节` : `- scan: ${c.dataset.scan.filesScanned} text files / ${c.dataset.scan.bytesScanned} bytes`);
  lines.push(zh ? `- 审计日志存在：${c.dataset.audit.exists ? (c.dataset.audit.verified ? '校验通过' : '校验失败') : '未发现'}` : `- audit log present: ${c.dataset.audit.exists ? (c.dataset.audit.verified ? 'verified' : 'verification failed') : 'no'}`);
  if (c.dataset.context.est_tokens != null) lines.push(zh ? `- 上下文：${c.dataset.context.est_tokens} / ${c.dataset.context.budget} tokens（${c.dataset.context.withinBudget ? '预算内' : '超预算'}）` : `- context: ${c.dataset.context.est_tokens} / ${c.dataset.context.budget} tokens (${c.dataset.context.withinBudget ? 'within budget' : 'over budget'})`);
  lines.push('', `## ${zh ? '局限' : 'Limitations'}`, '');
  for (const l of c.limitations) lines.push(`- ${L(l)}`);
  lines.push('', c.disclaimer, '');
  return lines.join('\n');
}

export async function writeSecurityReport(root, review, locale = 'zh') {
  const filename = locale === 'en' ? SECURITY_REPORT_FILE_EN : SECURITY_REPORT_FILE;
  const content = renderSecurityReport(review, locale === 'en' ? 'en' : 'zh');
  const written = await writeTextFile(root, filename, content);
  return { ...written, filename, reportPath: filename };
}
