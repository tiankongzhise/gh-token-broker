from pathlib import Path

ROOT = Path(__file__).parent

AGENT_NAV = [
    ("Dashboard", "dashboard.html"),
    ("Approvals", "approval-inbox.html"),
    ("Audit", "audit-agent.html"),
    ("Settings", "settings-agent.html"),
]
MANUAL_NAV = [
    ("GitHub Apps", "github-apps.html"),
    ("Agents", "agents.html"),
    ("Token / Grants", "token-grants.html"),
    ("Audit", "audit-manual.html"),
    ("Settings", "settings-manual.html"),
]


def chips(items):
    return "".join(f'<span class="chip {kind}">{text}</span>' for text, kind in items)


def page(filename, title, mode, active, eyebrow, heading, sub, body):
    nav = AGENT_NAV if mode == "agent" else MANUAL_NAV
    other_href = "manual-mode.html" if mode == "agent" else "dashboard.html"
    mode_html = (
        f'<span class="on">Agent 审批模式</span><a href="{other_href}">人工模式</a>'
        if mode == "agent"
        else f'<a href="{other_href}">Agent 审批模式</a><span class="on">人工模式</span>'
    )
    nav_html = "".join(
        f'<a class="{"on" if label == active else ""}" href="{href}">{label}</a>' for label, href in nav
    )
    html = f'''<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>{title} — GH Token Broker</title>
  <link rel="stylesheet" href="styles.css">
  <script src="app.js" defer></script>
</head>
<body>
<div class="app">
  <header class="topbar">
    <a class="logo" href="index.html">GH Token Broker</a>
    <span class="chip">高保真设计评审</span>
    <nav class="mode" aria-label="模式切换">{mode_html}</nav>
  </header>
  <div class="shell">
    <nav class="nav" aria-label="主导航">{nav_html}</nav>
    <main class="main">
      <div class="pagehead">
        <div>
          <div class="eyebrow">{eyebrow}</div>
          <h1>{heading}</h1>
          <div class="sub">{sub}</div>
        </div>
      </div>
      {body}
    </main>
  </div>
</div>
</body>
</html>
'''
    html = "\n".join(line.rstrip() for line in html.splitlines()) + "\n"
    (ROOT / filename).write_text(html, encoding="utf-8")


def write_index():
    body = '''
<div class="banner info">本目录是完整高保真评审稿。关键授权控件使用本地 JavaScript 做所见即所得交互：可调整、联动约束、校验输入并更新预览；但不接后端、不持久化，仍不是正式前端实现。</div>
<div class="grid cols2" style="margin-top:16px">
  <a class="card emph linkcard" href="dashboard.html"><h2>Agent 审批模式</h2><p class="muted">Dashboard、授权码、申请审批、审计与设置。</p><span class="chip">默认模式</span></a>
  <a class="card linkcard" href="manual-mode.html"><h2>人工模式</h2><p class="muted">GitHub Apps、Agents、Token/Grants、审计与高级设置。</p><span class="chip">高级模式</span></a>
  <a class="card linkcard" href="partial-approval.html"><h2>细粒度部分批准</h2><p class="muted">按 agent、仓库和能力逐项授权，并实时联动约束与最终摘要。</p><span class="chip warn">重点评审</span></a>
  <a class="card linkcard" href="repo-capabilities.html?repo=repo-a"><h2>仓库能力子配置</h2><p class="muted">独立切换 repo-a/repo-b/repo-c，按仓库调整远端分支创建、main 保护、能力矩阵和 merge 门禁。</p><span class="chip warn">新增交互</span></a>
  <a class="card linkcard" href="repository-bootstrap.html"><h2>仓库创建与 main 保护</h2><p class="muted">本地 git 项目创建远端仓库、初始推送、main 保护和失败状态。</p><span class="chip warn">链式高风险</span></a>
  <a class="card linkcard" href="branch-rules.html"><h2>分支黑白名单</h2><p class="muted">可编辑写入/删除规则，实时校验 pattern 并预览有效结果。</p><span class="chip warn">交互评审</span></a>
  <a class="card linkcard" href="states.html"><h2>异常与危险确认</h2><p class="muted">reauth、policy denied、secret store、revoke 等安全状态。</p><span class="chip danger">安全状态</span></a>
</div>
<div class="card" style="margin-top:16px"><h2>本轮修正的完整性要求</h2><div class="grid cols3 small"><div>✓ Dashboard 可点击</div><div>✓ 生成授权码有独立页面</div><div>✓ 审计/重新授权有目标页面</div><div>✓ Settings 不再缺失</div><div>✓ GitHub Apps / Agents / Token / Grants / Audit 均有页面</div><div>✓ 人工模式侧栏不再跳回 Agent 模式</div><div>✓ 仓库相关高风险能力按仓库/资源实例独立配置</div></div></div>
'''
    html = f'''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>GH Token Broker 高保真索引</title><link rel="stylesheet" href="styles.css"><script src="app.js" defer></script></head><body><div class="app"><header class="topbar"><span class="logo">GH Token Broker</span><span class="chip">高保真设计评审</span><nav class="mode"><a href="dashboard.html">Agent 审批模式</a><a href="manual-mode.html">人工模式</a></nav></header><main class="main" style="max-width:1180px;margin:0 auto"><div class="pagehead"><div><div class="eyebrow">Design Review</div><h1>高保真页面索引</h1><div class="sub">implementation-neutral HTML/CSS/JS 高保真原型，用于评审视觉层级、信息密度、交互路径和授权调整行为；本地 JS 只做浏览器内状态模拟，不代表正式前端技术栈。</div></div></div>{body}</main></div></body></html>'''
    html = "\n".join(line.rstrip() for line in html.splitlines()) + "\n"
    (ROOT / "index.html").write_text(html, encoding="utf-8")


write_index()

page(
    "dashboard.html", "Dashboard", "agent", "Dashboard", "Agent Approval Mode", "Dashboard",
    "默认模式只保留用户必须处理的事项：生成授权码、审批申请、查看安全状态与审计摘要。",
    '''
<div class="grid cols3">
  <div class="card"><div class="muted small">待审批申请</div><div class="metric">3</div><span class="chip warn">1 个批量高风险</span></div>
  <div class="card"><div class="muted small">活跃 Agents</div><div class="metric">5</div><span class="chip ok">凭证状态正常</span></div>
  <div class="card"><div class="muted small">需要重新授权</div><div class="metric">1</div><a class="chip danger" href="reauth.html">查看 reauth</a></div>
</div>
<div class="grid cols2" style="margin-top:16px">
  <div class="card emph"><div class="between"><h2>快速操作</h2><span class="chip">审批优先</span></div><div class="row wrap"><a class="btn primary" href="authorization-code.html">生成一次性授权码</a><a class="btn" href="approval-inbox.html">处理待审批申请</a><a class="btn ghost" href="audit-agent.html">查看审计</a></div><p class="muted small">授权码只用于提交申请，不直接代表 GitHub 权限。</p></div>
  <div class="card"><h2>系统状态</h2><table class="table"><tr><td>Discovery public node</td><td><span class="chip ok">127.0.0.1 only</span></td></tr><tr><td>Secret store</td><td><span class="chip ok">可用</span></td></tr><tr><td>GitHub App 授权链</td><td><span class="chip warn">1 个账号需 reauth</span></td></tr></table></div>
</div>
<div class="card" style="margin-top:16px"><div class="between"><h2>最近事件</h2><a class="btn ghost" href="audit-agent.html">查看全部审计</a></div><table class="table"><tr><th>时间</th><th>事件</th><th>对象</th><th>结果</th></tr><tr><td>10:42</td><td>permission application</td><td>devin / repo-a</td><td><span class="chip warn">pending</span></td></tr><tr><td>10:41</td><td>仓库资源申请</td><td>new-repo-1（待创建）</td><td><a class="chip warn" href="partial-approval.html#repository-capabilities">pending · 去审批</a></td></tr><tr><td>10:17</td><td>grant redeemed</td><td>repo-b</td><td><span class="chip ok">success</span></td></tr><tr><td>09:58</td><td>refresh failed</td><td>github.com/octo</td><td><a class="chip danger" href="reauth.html">需要重新授权</a></td></tr></table></div>
''')

page(
    "authorization-code.html", "生成授权码", "agent", "Dashboard", "One-time Agent Authorization", "生成一次性授权码",
    "授权码只用于 agent 提交权限申请；它本身不是 GitHub token，也不会让 agent 直接访问仓库。",
    '''
<div class="grid cols2">
  <div class="card emph"><h2>新授权码</h2><p class="muted">以下示例是设计稿伪数据。真实实现中明文只显示一次，服务端只保存 hash。</p><div class="code">GTB-AGENT-EXAMPLE-ONLY-7K4Q-9M2X</div><div class="row wrap" style="margin-top:12px"><a class="btn primary" href="#copied">复制授权码</a><a class="btn" href="approval-inbox.html">等待申请</a><a class="btn danger" href="#revoked">撤销</a></div><div id="copied" class="target-note">已复制示意：真实 UI 会显示短暂 toast，不记录明文。</div><div id="revoked" class="target-note danger-note">撤销确认示意：撤销后该 code 不能提交申请。</div></div>
  <div class="card"><h2>约束</h2><table class="table"><tr><td>有效期</td><td>10 分钟</td></tr><tr><td>使用次数</td><td>1 次</td></tr><tr><td>用途</td><td>提交 permission application</td></tr><tr><td>绑定</td><td>本地 broker + loopback discovery</td></tr><tr><td>审计</td><td>创建、使用、撤销均记录</td></tr></table><div class="banner info" style="margin-top:12px">不要把授权码粘贴到不受信聊天或 issue；泄露后可撤销。</div></div>
</div>
''')

page(
    "approval-inbox.html", "Approvals", "agent", "Approvals", "Approval Inbox", "待审批申请",
    "左侧选择申请，右侧核对风险、仓库范围和 agent 自述用途；默认不批准高风险权限。",
    '''
<div class="row wrap" style="margin-bottom:14px"><a class="btn primary" href="authorization-code.html">生成授权码</a><a class="btn" href="audit-agent.html">查看申请审计</a><a class="btn ghost" href="settings-agent.html">审批设置</a></div>
<div class="grid approvals">
  <div class="list">
    <a class="item sel" href="#detail"><div class="between"><b>Devin Coding Agent</b><span class="chip danger">批量高风险</span></div><div class="muted small">3 repos + 1 个待创建仓库资源 · 2h</div></a>
    <a class="item" href="partial-approval.html"><div class="between"><b>Local CLI Agent</b><span class="chip warn">部分降权建议</span></div><div class="muted small">1 repo · pr-write · 1h</div></a>
    <a class="item" href="#detail"><div class="between"><b>Research Bot</b><span class="chip ok">低权限</span></div><div class="muted small">1 repo · read-only · 30m</div></a>
  </div>
  <div class="card" id="detail"><div class="between"><h2>Devin Coding Agent</h2><span class="chip danger">高权限申请</span></div><div class="banner danger">一次申请 3 个既有仓库和 1 个待创建仓库资源的广泛读写/高风险操作。高风险能力默认未勾选，必须逐仓库、逐项能力确认或降级。</div><table class="table"><tr><th>仓库</th><th>申请上限</th><th>min_ttl</th><th>建议</th></tr><tr><td>octo/repo-a</td><td>广泛读写 + 仓库资源操作</td><td>2h</td><td><a href="partial-approval.html" class="chip warn">细粒度调整</a></td></tr><tr><td>octo/repo-b</td><td>广泛读写 + 仓库资源操作</td><td>2h</td><td><span class="chip danger">默认拒绝</span></td></tr><tr><td>octo/repo-c</td><td>广泛读写 + 仓库资源操作</td><td>2h</td><td><span class="chip warn">需确认</span></td></tr></table><h3>申请中的仓库资源与高风险操作</h3><table class="table"><tr><th>对象</th><th>高风险操作</th><th>默认建议</th></tr><tr><td>octo/repo-a</td><td>main 保护操作</td><td><span class="chip warn">只允许加强到批准模板</span></td></tr><tr><td>octo/repo-b</td><td>main 保护操作</td><td><span class="chip danger">默认拒绝</span></td></tr><tr><td>octo/repo-c</td><td>创建远端分支</td><td><span class="chip danger">默认拒绝</span></td></tr><tr><td>octo/new-repo-1</td><td>创建该仓库并保护其 main</td><td><span class="chip warn">逐资源确认</span></td></tr></table><h3>agent 申请说明（未验证）</h3><table class="table"><tr><td>申请理由</td><td>把本地实验项目发布到 GitHub，并在 repo-a/repo-c 上继续分支迭代和 PR 流程。</td></tr><tr><td>准备如何使用</td><td>读取仓库、推送 agent/* 分支、创建/更新 PR；如被允许，仅清理符合条件的短期分支。</td></tr><tr><td>必要性</td><td>只读不足以完成迭代；需要写分支和 PR。repo-b 的申请缺少具体任务必要性，应重点怀疑。</td></tr><tr><td>边界情况</td><td>不直接写 main、不 force push、不删除受保护分支、不删除仓库、不修改设置或协作者。</td></tr></table><div class="banner info">这些是 agent 自述，不是安全事实；它还暴露出自述用途比申请上限更窄，应优先按更窄边界授权。</div><div class="row wrap"><a class="btn primary" href="partial-approval.html">进入统一权限配置</a><a class="btn" href="#approved">全部批准</a><a class="btn danger" href="#rejected">拒绝申请</a></div><div id="approved" class="target-note danger-note">全部批准确认示意：真实 UI 会要求再次确认高风险权限。</div><div id="rejected" class="target-note danger-note">拒绝确认示意：拒绝会返回机器可读结果并写审计。</div></div>
</div>
''')

page(
    "partial-approval.html", "部分批准与能力授权", "agent", "Approvals", "Capability Approval", "统一审批：按 agent、仓库和能力逐项授权",
    "你只需要决定 Devin Coding Agent 能做什么；仓库细节、分支规则和待创建仓库资源都是同一次审批下的子配置。若限制无法被可靠执行，对应能力会不可用，而不是静默放大权限。",
    '''
<div class="banner danger">本次申请只针对 <b>Devin Coding Agent</b>，不是全局配置。agent 申请的上限较宽；下面把上限展开成可理解的能力，你可以按仓库逐项缩小或拒绝。</div>
<div class="banner info" style="margin-top:12px">这是一次统一审批：每个仓库资源独立决定远端分支创建、写入/删除、PR、merge 和 main 保护操作。待创建仓库也作为具体资源实例列入同一授权决定；它不是 agent-wide 的“仓库创建权限”。</div>
<div class="card" style="margin-top:16px" id="application-justification"><div class="between"><h2>agent 申请说明</h2><span class="chip warn">agent 自述 · 未验证</span></div><table class="table"><tr><td>申请理由</td><td>把本地实验项目发布到 GitHub，并在 repo-a/repo-c 上继续分支迭代和 PR 流程。</td></tr><tr><td>准备如何使用</td><td>读取仓库、推送 agent/* 分支、创建/更新 PR；如被允许，仅清理符合条件的短期分支。</td></tr><tr><td>必要性</td><td>只读不足以完成迭代；需要写分支和 PR。repo-b 的申请缺少具体任务必要性，应重点怀疑。</td></tr><tr><td>边界情况</td><td>不直接写 main、不 force push、不删除受保护分支、不删除仓库、不修改设置或协作者。</td></tr></table><div class="banner info" style="margin-top:12px">这些说明用于帮助判断，不是安全事实。自述用途明显窄于申请上限时，应按更窄边界授权。</div></div>
<div class="row wrap" style="margin-top:12px"><a class="btn primary" href="repo-capabilities.html?repo=repo-a">配置仓库能力</a><a class="btn" href="branch-rules.html#repo-a-rules">配置分支规则</a><a class="btn danger" href="repo-capabilities.html?repo=repo-a#new-repository-resources">查看待创建仓库资源</a></div>
<div class="card" style="margin-top:16px" id="repository-capabilities"><div class="between"><h2>仓库资源能力授权</h2><span class="chip warn">每仓库/每资源独立</span></div><div class="banner info">为避免统一审批页过长，repo-a/repo-b/repo-c 的能力矩阵放入同一个仓库能力子配置页。子配置页顶部可直接切换仓库，不需要来回滚动；本页只保留决定摘要。main 保护和创建远端分支都在这里按仓库分别决定，不存在覆盖所有仓库的 agent-wide 开关。</div><table class="table" style="margin-top:12px"><tr><th>对象</th><th>当前决定</th><th>最终能力摘要</th><th>配置位置</th></tr><tr id="repo-a" data-repo-overview="repo-a"><td>octo/repo-a</td><td><span class="chip warn" data-repo-decision>自定义子集</span></td><td data-repo-summary>建支：规则受限；写：规则受限；main保护：允许加强；PR≤3；merge：禁止</td><td><a class="btn" href="repo-capabilities.html?repo=repo-a">配置 repo-a</a></td></tr><tr id="repo-b" data-repo-overview="repo-b"><td>octo/repo-b</td><td><span class="chip danger" data-repo-decision>拒绝</span></td><td data-repo-summary>无能力，不创建授权</td><td><a class="btn" href="repo-capabilities.html?repo=repo-b">查看/调整 repo-b</a></td></tr><tr id="repo-c" data-repo-overview="repo-c"><td>octo/repo-c</td><td><span class="chip warn" data-repo-decision>自定义子集</span></td><td data-repo-summary>建支：拒绝；写：规则受限；main保护：拒绝；PR≤1；merge：仅 CI 绿</td><td><a class="btn" href="repo-capabilities.html?repo=repo-c">配置 repo-c</a></td></tr><tr><td>octo/new-repo-1（待创建）</td><td><span class="chip warn">待创建资源</span></td><td data-bootstrap-overview>agent-exp-new-project；私有；创建：默认拒绝；main保护：默认拒绝</td><td><a class="btn" href="repo-capabilities.html?repo=repo-a#new-repository-resources">配置该仓库资源</a></td></tr></table></div>
<div class="card" style="margin-top:16px" id="branch-rules"><div class="between"><h2>分支写入/删除规则模型</h2><span class="chip warn">默认拒绝 · 黑名单优先</span></div><div class="banner info">分支名规则语义：默认拒绝；黑名单永远优先；白名单只在不命中黑名单时放行。创建远端分支和写入/更新分支共用同一组分支名边界，但它们是不同能力。merged、未更新时长和每日次数是独立删除条件，不属于分支名黑白名单，应在分支规则编辑器中分别调整。</div><table class="table" style="margin-top:12px"><tr><th>规则类型</th><th>repo-a 示例</th><th>效果</th></tr><tr><td>写入白名单</td><td><span class="code inline">agent/*</span></td><td>允许普通写入匹配分支，也作为创建远端分支的名称候选</td></tr><tr><td>写入黑名单</td><td><span class="code inline">main</span>、<span class="code inline">release/*</span>、<span class="code inline">protected/*</span></td><td>即使命中白名单也禁止创建或写入</td></tr><tr><td>force push</td><td>固定禁止</td><td>不作为普通写分支的隐含能力</td></tr><tr><td>删除白名单</td><td><span class="code inline">agent/*</span></td><td>只把匹配分支列为删除候选，仍须通过独立删除条件</td></tr><tr><td>删除黑名单</td><td><span class="code inline">main</span>、<span class="code inline">release/*</span>、受保护分支</td><td>永远禁止删除</td></tr></table><div class="row wrap" style="margin-top:12px"><a class="btn" href="branch-rules.html#repo-a-rules">编辑 repo-a 分支规则</a><a class="btn" href="branch-rules.html#repo-c-rules">编辑 repo-c 分支规则</a></div></div>
<div class="card" style="margin-top:16px"><h2>能力含义速查</h2><div class="grid cols2 small"><div><b>创建远端分支</b><div class="muted">独立控制 agent 是否能 push 创建新远端分支；拒绝时仍可只允许更新已存在分支。</div></div><div><b>写入/更新分支</b><div class="muted">允许 agent 修改指定已存在分支上的内容。分支名范围由黑白名单控制；黑名单优先。</div></div><div><b>删除分支</b><div class="muted">删除是独立能力，不因“能写分支”自动允许。分支名黑白名单只决定候选；merged、未更新时长和每日次数是独立约束。</div></div><div><b>main 保护操作</b><div class="muted">按仓库独立授权；broker 只能加强到批准模板，不能弱化、解除或绕过现有 protection/ruleset。</div></div><div><b>Pull Request</b><div class="muted">创建/更新 PR 与 merge PR 是不同能力。agent 自动 merge 只以 CI 绿为门；没有 CI 则不允许。</div></div><div><b>不可安全执行</b><div class="muted">如果系统不能保证限制不被绕过，对应能力应显示不可用或拒绝，而不是用更宽权限代替。</div></div></div></div>
<div class="card" style="margin-top:16px" id="constraint-states"><h2>约束联动与边界状态</h2><table class="table"><tr><th>状态</th><th>高保真应表达的行为</th><th>示例</th></tr><tr><td>改为拒绝</td><td>对应约束立即禁用，不能误以为仍生效</td><td><a href="#state-reject">查看</a></td></tr><tr><td>扩大授权</td><td>约束必须重新确认，旧约束不得静默沿用</td><td><a href="#state-expand">查看</a></td></tr><tr><td>规则冲突</td><td>黑名单优先，并展示有效结果预览</td><td><a href="#state-conflict">查看</a></td></tr><tr><td>无法保证 no-bypass</td><td>能力不可用或拒绝，不用更宽凭据代替</td><td><a href="#state-unavailable">查看</a></td></tr><tr><td>merge 条件不满足</td><td>执行时重新查询 GitHub 状态并失败关闭</td><td><a href="#state-merge">查看</a></td></tr></table><div id="state-reject" class="target-note">拒绝状态示意：写入分支选择“拒绝”后，创建远端分支也必须拒绝，branch pattern、数量限制和 force-push 行全部禁用。</div><div id="state-expand" class="target-note danger-note">扩大授权示意：从受限分支改成所有分支时，必须重新确认黑名单和高风险警告，不得沿用旧确认。</div><div id="state-conflict" class="target-note">冲突示意：允许 agent/* 但拒绝 agent/main 时，agent/main 仍不可创建或写入；页面显示有效分支示例。</div><div id="state-unavailable" class="target-note danger-note">不可执行示意：如果系统无法阻止通用写凭据绕过删除或 main 保护限制，则相关能力显示不可用并给出原因。</div><div id="state-merge" class="target-note">merge 检查示意：没有 CI、CI 未绿或查询失败时，系统拒绝执行；broker 不检查 review，也不保证 CI 质量。</div></div>
<div class="card" style="margin-top:16px"><h2>确认最终授权</h2><p class="muted">确认结果必须按 agent、仓库/资源、能力和约束分别记录。底层由系统选择安全执行方式；如果某限制无法可靠执行，对应能力必须不可用或失败关闭。</p><div class="row wrap"><a class="btn primary" href="#confirmed">确认仓库资源授权</a><a class="btn" href="approval-inbox.html">返回 inbox</a><a class="btn danger" href="#reject-all">全部拒绝</a></div><div id="confirmed" class="target-note">确认示意：仓库能力、分支规则和待创建仓库资源细节作为同一次授权决定记录。</div><div id="reject-all" class="target-note danger-note">全部拒绝示意：不会创建任何授权或访问凭据。</div></div>
''')

page(
    "repo-capabilities.html", "仓库能力子配置", "agent", "Approvals", "Repository Capability Configuration", "仓库能力子配置",
    "在同一个子配置页中切换 repo-a/repo-b/repo-c，分别调整能力矩阵；待创建仓库也作为独立资源实例配置。保存后返回统一审批页，不形成第二次审批。",
    '''
<div class="row wrap" style="margin-bottom:12px"><button class="btn primary" type="button" data-repo-action="save-all">保存全部并返回权限配置</button><a class="btn" href="partial-approval.html#repository-capabilities">放弃更改并返回</a><a class="btn ghost" href="approval-inbox.html">返回 approval inbox</a></div>
<div class="banner info">该页面是统一审批的子配置页。顶部仓库切换不离开页面，避免在 repo-a/repo-c 之间长距离滚动；每个仓库的申请说明、授权决定、远端分支创建、main 保护、能力矩阵、PR 数量和 merge 门禁都独立保存为浏览器内 demo 状态。</div>
<div class="card" style="margin-top:16px"><h2>仓库切换</h2><div class="row wrap" data-repo-tabs><span class="muted small">正在加载仓库切换…</span></div><div class="muted small" style="margin-top:8px">切换仓库不会丢失本页面内未保存修改；只有点击保存后才会写入当前浏览器标签页的 demo 状态。</div></div>
<div id="repo-capability-editor" style="margin-top:16px"><section class="card emph"><h2>正在加载仓库能力编辑器…</h2></section></div>
<div class="card" id="new-repository-resources" style="margin-top:16px"><div class="between"><h2>待创建仓库资源</h2><span class="chip danger">高风险 · 逐资源授权</span></div><div class="banner info">创建仓库不是 agent-wide 权限。每个待创建仓库都是独立资源实例；仓库名、可见性、初始化 main 和 main 保护只作用于该实例。若 agent 需要多个仓库，application 必须列出多个资源实例，不能用一个泛化数量上限隐式覆盖。</div><table class="table" style="margin-top:12px"><tr><th>资源实例</th><th>仓库名</th><th>可见性</th><th>创建决定</th><th>main 保护</th><th>配置</th></tr><tr data-new-repo-resource="new-repo-1"><td>octo/new-repo-1</td><td data-new-repo-name>agent-exp-new-project</td><td data-new-repo-visibility>私有</td><td data-new-repo-create>默认拒绝</td><td data-new-repo-protect>默认拒绝</td><td><a class="btn" href="repository-bootstrap.html?resource=new-repo-1">配置该仓库</a></td></tr></table><div class="muted small" style="margin-top:8px">示例只列出一个待创建实例；真实 UI 应要求每个实例都有独立名称、可见性和保护决策。</div></div>
<div id="repo-cap-save-error" class="target-note danger-note">保存错误会在这里显示。</div>
''')

page(
    "audit-agent.html", "Audit", "agent", "Audit", "Audit Log", "审计记录",
    "默认模式只展示与审批、安全状态和 grant/token 生命周期相关的审计，不显示秘密。",
    '''
<div class="row wrap" style="margin-bottom:14px"><a class="btn" href="#filters">筛选</a><a class="btn" href="reauth.html">处理重新授权</a><a class="btn ghost" href="dashboard.html">返回 Dashboard</a></div>
<div class="card" id="filters"><h2>筛选条件</h2><div class="grid cols3"><select><option>全部事件</option><option>grant</option><option>reauth</option></select><select><option>全部结果</option><option>success</option><option>denied</option></select><input class="input" placeholder="输入 repo / agent / event 关键词"></div></div>
<div class="card" style="margin-top:16px"><h2>事件列表</h2><table class="table"><tr><th>时间</th><th>事件</th><th>对象</th><th>结果</th><th>操作</th></tr><tr><td>10:42</td><td>permission application</td><td>devin / 3 repos</td><td><span class="chip warn">pending</span></td><td><a href="approval-inbox.html">去审批</a></td></tr><tr><td>10:41</td><td>仓库资源申请</td><td>new-repo-1（待创建）</td><td><span class="chip warn">pending</span></td><td><a href="partial-approval.html#repository-capabilities">去审批</a></td></tr><tr><td>09:58</td><td>refresh failed</td><td>github.com/octo</td><td><span class="chip danger">reauth_required</span></td><td><a href="reauth.html">重新授权</a></td></tr><tr><td>09:12</td><td>policy denied</td><td>repo-c / 高权限申请</td><td><span class="chip danger">denied</span></td><td><a href="#denied-detail">查看原因</a></td></tr><tr><td>08:46</td><td>token_scoped_minted</td><td>repo-a</td><td><span class="chip ok">success</span></td><td><a href="#token-detail">查看元数据</a></td></tr></table></div>
<div class="grid cols2" style="margin-top:16px"><div class="card" id="denied-detail"><h2>policy denied 详情</h2><p class="muted">申请超出该 agent 已批准能力上限；未返回任何凭据。</p></div><div class="card" id="token-detail"><h2>token issue 元数据</h2><p class="muted">只显示 issue id、hash prefix、expires_at 和权限摘要；不显示 token。</p></div></div>
''')

page(
    "reauth.html", "重新授权", "agent", "Audit", "Explicit Reauthorization", "重新授权确认",
    "普通 token/grant 请求不得自动启动 device flow；必须由用户显式确认。",
    '''
<div class="grid cols2"><div class="card emph"><h2>github.com / octo</h2><p class="muted">refresh chain 返回 reauth_required。继续前请确认这是你本人发起的授权恢复。</p><div class="row wrap"><a class="btn primary" href="#device-flow">显式启动 device flow</a><a class="btn" href="audit-agent.html">查看触发审计</a><a class="btn danger" href="#disable">暂停该账号</a></div><div id="device-flow" class="target-note">device flow 启动示意：真实 UI 会显示 verification URI 和 user code，不会自动请求权限。</div><div id="disable" class="target-note danger-note">暂停确认示意：暂停后 grant/token 请求失败关闭。</div></div><div class="card"><h2>影响范围</h2><table class="table"><tr><td>现有 refresh token</td><td>不再使用</td></tr><tr><td>agent 请求</td><td>失败关闭</td></tr><tr><td>已签发 token</td><td>按 GitHub expiry/inventory 处理</td></tr><tr><td>审计</td><td>记录 reauth started/completed/failed</td></tr></table></div></div>
''')

page(
    "settings-agent.html", "Settings", "agent", "Settings", "Approval Mode Settings", "审批模式设置",
    "默认模式只暴露低风险偏好；高风险策略和 GitHub App 管理留在人工模式。",
    '''
<div class="grid cols2">
  <div class="card"><h2>审批偏好</h2><table class="table"><tr><td>默认 min_ttl</td><td><select><option>2 小时</option><option>1 小时</option><option>30 分钟</option></select></td></tr><tr><td>高风险权限默认</td><td><select><option>默认拒绝/不勾选</option><option>每次单独确认</option></select></td></tr><tr><td>批量申请提醒</td><td><select><option>强提醒</option><option>普通提醒</option></select></td></tr></table><div class="row" style="margin-top:12px"><a class="btn primary" href="#saved">保存设置</a></div><div id="saved" class="target-note">保存示意：真实实现只保存非秘密偏好。</div></div>
  <div class="card"><h2>安全边界（只读）</h2><table class="table"><tr><td>Discovery</td><td><span class="chip ok">仅 127.0.0.1</span></td></tr><tr><td>raw token 返回</td><td><span class="chip danger">未批准</span></td></tr><tr><td>client secret 管理</td><td><a href="manual-mode.html">人工模式</a></td></tr></table><div class="banner info" style="margin-top:12px">模式切换只能由顶部显式切换；侧栏页面不会让你误入另一模式。</div></div>
</div>
''')

# Manual mode pages
page(
    "manual-mode.html", "人工模式", "manual", "GitHub Apps", "Manual Mode", "人工模式总览",
    "高级管理界面，侧栏始终停留在人工模式；不会因为在人工模式点击 Audit 或 Settings 而跳回 Agent 模式。",
    '''
<div class="grid cols2">
  <a class="card linkcard" href="github-apps.html"><h2>GitHub Apps</h2><p class="muted">App client id、授权账号、refresh chain 状态和 secret ref 元数据。</p></a>
  <a class="card linkcard" href="agents.html"><h2>Agents</h2><p class="muted">agent credential fingerprint、启用状态和策略入口。</p></a>
  <a class="card linkcard" href="token-grants.html"><h2>Token / Grants</h2><p class="muted">scoped token inventory、grant lifecycle、revoke 与过期状态。</p></a>
  <a class="card linkcard" href="audit-manual.html"><h2>Audit</h2><p class="muted">完整审计筛选、导出与排障入口。</p></a>
</div>
<div class="banner info" style="margin-top:16px">人工模式是高级路径，不改变默认审批优先 UX；秘密值永不显示。</div>
''')

page(
    "github-apps.html", "GitHub Apps", "manual", "GitHub Apps", "Manual / GitHub Apps", "GitHub App 管理",
    "管理 GitHub App 元数据、授权账号和 secret ref；不显示 client secret、refresh token 或 private key。",
    '''
<div class="row wrap" style="margin-bottom:14px"><a class="btn primary" href="#add-app">添加 GitHub App</a><a class="btn" href="audit-manual.html">查看授权审计</a></div>
<div class="grid cols2"><div class="card"><h2>gh-token-broker-dev</h2><table class="table"><tr><td>client_id</td><td>Iv1.example</td></tr><tr><td>host</td><td>github.com</td></tr><tr><td>client secret</td><td><span class="chip ok">secret ref configured</span></td></tr><tr><td>授权账号</td><td>octo</td></tr><tr><td>refresh chain</td><td><span class="chip warn">reauth_required</span></td></tr></table><div class="row wrap"><a class="btn" href="reauth-manual.html">重新授权</a><a class="btn ghost" href="#app-detail">详情</a></div></div><div class="card" id="add-app"><h2>添加 App（表单示意）</h2><input class="input" placeholder="Client ID" style="margin-bottom:8px"><input class="input" placeholder="secret ref（不是 secret 明文）" style="margin-bottom:8px"><select><option>加密 SQLite secret ref</option><option>Windows Credential Manager ref</option></select><div class="row" style="margin-top:10px"><a class="btn primary" href="#saved-app">保存元数据</a></div><div id="saved-app" class="target-note">保存示意：secret 明文不能粘贴到普通配置。</div></div></div>
<div class="card" id="app-detail" style="margin-top:16px"><h2>App 详情</h2><p class="muted">只显示元数据、错误码和最近授权状态；秘密材料只能从 secret store 内部读取。</p></div>
''')

page(
    "reauth-manual.html", "人工模式重新授权", "manual", "GitHub Apps", "Manual / Reauthorization", "GitHub App 授权恢复",
    "人工模式下的显式重新授权页面；不会跳回 Agent 审批模式，也不会自动启动 device flow。",
    '''
<div class="grid cols2"><div class="card emph"><h2>gh-token-broker-dev / octo</h2><p class="muted">refresh chain 处于 reauth_required。必须由用户显式确认后才能启动 device flow。</p><div class="row wrap"><a class="btn primary" href="#start-flow">显式启动 device flow</a><a class="btn" href="github-apps.html">返回 GitHub Apps</a><a class="btn danger" href="#pause-account">暂停账号</a></div><div id="start-flow" class="target-note">device flow 启动示意：显示 verification URI 和 user code；这不是自动后台续期。</div><div id="pause-account" class="target-note danger-note">暂停确认示意：后续 scoped mint、grant 和 helper 请求失败关闭。</div></div><div class="card"><h2>审计要求</h2><table class="table"><tr><td>reauth_started</td><td>记录 actor 与 account</td></tr><tr><td>reauth_completed</td><td>不记录 token</td></tr><tr><td>reauth_failed</td><td>记录错误码，不记录秘密</td></tr></table><a class="btn" href="audit-manual.html" style="margin-top:10px">查看相关审计</a></div></div>
''')

page(
    "agents.html", "Agents", "manual", "Agents", "Manual / Agents", "Agent credential 管理",
    "每个 agent 有独立 credential；界面只显示 fingerprint/prefix，不显示 credential 明文。",
    '''
<div class="row wrap" style="margin-bottom:14px"><a class="btn primary" href="#create-agent">创建 Agent credential</a><a class="btn" href="audit-manual.html">查看 agent 审计</a></div>
<div class="card"><table class="table"><tr><th>Agent</th><th>fingerprint</th><th>状态</th><th>仓库/profile</th><th>操作</th></tr><tr><td>Devin Coding Agent</td><td><span class="code inline">sha256:9f2a…</span></td><td><span class="chip ok">enabled</span></td><td>repo-a · custom subset</td><td><a class="btn" href="agents-edit.html">编辑</a></td></tr><tr><td>Local CLI Agent</td><td><span class="code inline">sha256:71bc…</span></td><td><span class="chip warn">expiring</span></td><td>repo-b · pr-write</td><td><a class="btn" href="agents-edit.html">编辑</a></td></tr><tr><td>Research Bot</td><td><span class="code inline">sha256:aa10…</span></td><td><span class="chip danger">disabled</span></td><td>repo-c · read-only</td><td><a class="btn" href="agents-edit.html">编辑</a></td></tr></table></div>
<div class="card" id="create-agent" style="margin-top:16px"><h2>创建 credential（示意）</h2><p class="muted">真实实现只在创建时显示一次 credential，服务端保存 hash/派生值。</p><a class="btn primary" href="#created">生成 credential</a><div id="created" class="target-note">生成示意：后续只能看到 fingerprint，不能再次查看明文。</div></div>
''')

page(
    "agents-edit.html", "编辑 Agent", "manual", "Agents", "Manual / Agents", "编辑 Agent credential 与策略",
    "编辑 agent 启用状态、仓库/profile 边界和 credential rotation；所有高风险动作需要显式确认。",
    '''
<div class="grid cols2">
  <div class="card"><h2>Devin Coding Agent</h2><table class="table"><tr><td>fingerprint</td><td><span class="code inline">sha256:9f2a…</span></td></tr><tr><td>状态</td><td><select><option>enabled</option><option>disabled</option></select></td></tr><tr><td>host</td><td>github.com</td></tr><tr><td>允许仓库</td><td>octo/repo-a</td></tr><tr><td>能力策略上限</td><td>仅本 agent；application 只能缩小不得扩大</td></tr><tr><td>min_ttl</td><td>2h</td></tr><tr><td>分支写/删约束</td><td>写 agent/*；删除按分支黑白名单筛选候选，并独立配置合并状态、未更新天数和每日次数；受保护分支除外</td></tr><tr><td>提交仓库创建申请的资格（策略上限）</td><td>只允许该 agent 把待创建仓库作为具体资源实例提交申请；这不是实际授权，也不产生创建权利。每个实例的名称、可见性、初始化和 main 保护都必须在 application 中逐项批准，且只能比该上限更窄；删除/设置/协作者固定禁止</td></tr><tr><td>高级实现映射</td><td>create_repository_with_secure_baseline；configure_main_branch_protection（仅高级模式可见）</td></tr></table><div class="row wrap" style="margin-top:12px"><a class="btn primary" href="#saved">保存策略</a><a class="btn" href="audit-manual.html">查看审计</a><a class="btn danger" href="#disable-agent">禁用</a></div><div id="saved" class="target-note">保存示意：不允许扩大到审批决定之外的仓库。</div><div id="disable-agent" class="target-note danger-note">禁用确认示意：后续请求失败关闭，已签发 token 仍按 expiry/inventory 处理。</div></div>
  <div class="card"><h2>credential rotation</h2><p class="muted">轮换后旧 credential 立即失效；新明文只显示一次。</p><div class="row wrap"><a class="btn" href="#rotated">轮换 credential</a><a class="btn danger" href="#revoke-grants">撤销相关 grants</a></div><div id="rotated" class="target-note">轮换确认示意：记录 agent_credential_rotated。</div><div id="revoke-grants" class="target-note danger-note">撤销 grants 确认示意：只影响未兑换/未过期 grant，不伪造已用 token 立即失效。</div></div>
</div>
''')

page(
    "token-grants.html", "Token / Grants", "manual", "Token / Grants", "Manual / Token Inventory", "Token 与 Grant inventory",
    "只显示 hash prefix、状态和过期时间；不显示 parent token、refresh token、scoped token 明文或 grant id 明文。",
    '''
<div class="grid cols2">
  <div class="card"><h2>Scoped token inventory</h2><table class="table"><tr><th>issue</th><th>repo</th><th>hash</th><th>expires</th><th>状态</th></tr><tr><td>tok_a91…</td><td>repo-a</td><td>sha256:71ab…</td><td>11:58</td><td><span class="chip ok">active</span></td></tr><tr><td>tok_c42…</td><td>repo-b</td><td>sha256:0fe1…</td><td>expired</td><td><span class="chip">expired</span></td></tr></table><div class="row" style="margin-top:10px"><a class="btn danger" href="#revoke-token">撤销选中 token</a></div><div id="revoke-token" class="target-note danger-note">revoke 确认示意：真实 GitHub revoke 语义未实测前，界面必须标注不确定结果。</div></div>
  <div class="card"><h2>Grant lifecycle</h2><table class="table"><tr><th>grant hash</th><th>agent</th><th>repo</th><th>status</th><th>用途</th></tr><tr><td>sha256:88aa…</td><td>devin</td><td>repo-a</td><td><span class="chip ok">active</span></td><td>0/1</td></tr><tr><td>sha256:19ff…</td><td>cli</td><td>repo-b</td><td><span class="chip warn">redeemed</span></td><td>1/1</td></tr><tr><td>sha256:52cd…</td><td>research</td><td>repo-c</td><td><span class="chip danger">revoked</span></td><td>0/1</td></tr></table><div class="row wrap" style="margin-top:10px"><a class="btn danger" href="#revoke-grant">撤销 active grant</a><a class="btn" href="audit-manual.html">查看 grant 审计</a></div><div id="revoke-grant" class="target-note danger-note">grant revoke 确认示意：grant 不是 GitHub token，撤销它不会直接 revoke 已签发 token。</div></div>
</div>
''')

page(
    "audit-manual.html", "Manual Audit", "manual", "Audit", "Manual / Audit", "完整审计与排障",
    "人工模式审计页保留在人工模式；支持更完整筛选、导出和关联对象跳转。",
    '''
<div class="card"><h2>筛选</h2><div class="grid cols3"><select><option>全部 actor</option><option>agent</option><option>user</option><option>system</option></select><select><option>全部事件</option><option>token</option><option>grant</option><option>webui_admin_action</option></select><input class="input" placeholder="correlation id / repo / fingerprint prefix"></div></div>
<div class="card" style="margin-top:16px"><table class="table"><tr><th>时间</th><th>actor</th><th>事件</th><th>subject</th><th>outcome</th><th>操作</th></tr><tr><td>10:42</td><td>user</td><td>approval_decision</td><td>application app_01</td><td><span class="chip warn">partial</span></td><td><a href="#detail-1">详情</a></td></tr><tr><td>10:44</td><td>system</td><td>operation_capability_granted</td><td>create_repository_with_secure_baseline</td><td><span class="chip warn">template_only</span></td><td><a href="#detail-1">详情</a></td></tr><tr><td>10:45</td><td>system</td><td>token_scoped_minted</td><td>tok_a91…</td><td><span class="chip ok">success</span></td><td><a href="token-grants.html">inventory</a></td></tr><tr><td>10:47</td><td>agent</td><td>grant_redeemed</td><td>sha256:88aa…</td><td><span class="chip ok">success</span></td><td><a href="token-grants.html">grant</a></td></tr><tr><td>10:51</td><td>user</td><td>webui_admin_action</td><td>agent sha256:9f2a…</td><td><span class="chip danger">disabled</span></td><td><a href="agents-edit.html">agent</a></td></tr></table></div>
<div class="card" id="detail-1" style="margin-top:16px"><h2>审批决定详情</h2><p class="muted">repo-a/repo-c 被授予申请上限内的自定义权限子集；repo-b 被拒绝；operation capability 与仓库 token 授权分开记录。审计 metadata 不包含 token 或 credential。</p><a class="btn" href="#exported">导出脱敏 JSON</a><div id="exported" class="target-note">导出示意：导出内容必须继续脱敏。</div></div>
''')

page(
    "settings-manual.html", "Manual Settings", "manual", "Settings", "Manual / Settings", "人工模式高级设置",
    "高级设置仍不显示秘密；影响安全默认值的变化需要明确确认和审计。",
    '''
<div class="grid cols2"><div class="card"><h2>本地服务</h2><table class="table"><tr><td>discovery bind</td><td><span class="chip ok">127.0.0.1 only</span></td></tr><tr><td>WebUI bind</td><td><select><option>127.0.0.1</option><option>localhost</option></select></td></tr><tr><td>日志级别</td><td><select><option>info</option><option>debug（不脱敏禁止）</option></select></td></tr></table><a class="btn primary" href="#saved-local">保存本地设置</a><div id="saved-local" class="target-note">保存示意：不能配置成 LAN 暴露 discovery。</div></div><div class="card"><h2>安全默认值</h2><table class="table"><tr><td>grant 默认寿命</td><td><select><option>10 分钟</option><option>5 分钟</option></select></td></tr><tr><td>grant 默认次数</td><td><span class="chip">单次</span></td></tr><tr><td>raw token 兼容模式</td><td><span class="chip danger">未批准</span></td></tr></table><a class="btn danger" href="#danger-save">修改高风险默认值</a><div id="danger-save" class="target-note danger-note">高风险设置变更确认示意：真实实现需要单独确认并写审计。</div></div></div>
''')

page(
    "states.html", "状态与危险确认", "agent", "Dashboard", "Safety States", "异常状态与危险确认",
    "集中展示空、错误、reauth、policy denied、secret store 和 revoke 的设计语言。",
    '''
<div class="grid cols2">
  <div class="card"><h2>空状态</h2><div class="empty">暂无待审批申请<br><a class="btn primary" href="authorization-code.html" style="margin-top:10px;display:inline-block">生成授权码</a></div></div>
  <div class="card"><h2>policy denied</h2><div class="banner danger">agent 请求超出批准边界的仓库资源操作。系统拒绝该请求，未创建授权。</div><a class="btn" href="audit-agent.html">查看审计</a></div>
  <div class="card"><h2>secret store 错误</h2><div class="banner danger">无法解密 refresh token。不会回退到 plaintext，也不会请求 parent token。</div><a class="btn" href="manual-mode.html">去人工模式排障</a></div>
  <div class="card"><h2>revoke 确认</h2><p class="muted">区分 grant revoke 与 token revoke；grant revoke 不代表已签发 GitHub token 立即失效。</p><a class="btn danger" href="token-grants.html#revoke-token">查看 token revoke 确认</a></div>
</div>
''')


page(
    "repository-bootstrap.html", "仓库创建与 main 保护", "agent", "Approvals", "Repository Bootstrap", "new-repo-1：本地 git 项目创建 GitHub 仓库并保护 main",
    "覆盖常见场景：agent 从本地 git 项目创建远端仓库，初始化 main，并要求 main 禁止直接 push、只能通过 PR 修改。该页面只配置 new-repo-1 这一个待创建仓库资源。",
    '''
<div class="row wrap" style="margin-bottom:12px"><button class="btn primary" type="button" data-bootstrap-save>保存并返回仓库配置</button><a class="btn" href="repo-capabilities.html?repo=repo-a#new-repository-resources">放弃更改并返回</a><a class="btn ghost" href="approval-inbox.html">返回 approval inbox</a></div><div class="banner danger">该页面是统一审批的资源级子配置页，不是第二次审批，也不是 agent-wide 仓库创建开关。创建 new-repo-1、初始推送、保护 main 必须作为同一授权决定中的细粒度约束保存；任一步失败都不能静默留下过宽权限。</div><div id="bootstrap-save-error" class="target-note danger-note">保存错误会在这里显示。</div>
<div class="grid cols2" style="margin-top:16px"><div class="card emph"><h2>待创建仓库资源</h2><table class="table"><tr><td>资源实例</td><td>octo/new-repo-1</td></tr><tr><td>来源</td><td>本地 git 项目</td></tr><tr><td>目标 owner</td><td>octo（示例账户/组织）</td></tr><tr><td>仓库名</td><td><input class="input small" value="agent-exp-new-project" data-repo-name></td></tr><tr><td>可见性</td><td><select data-repo-visibility><option selected>私有</option><option>公开（高风险，需确认）</option></select><div class="muted small" style="margin-top:6px"><label><input type="checkbox" data-public-confirm disabled> 明确允许创建公开仓库</label></div></td></tr><tr><td>初始分支</td><td><input class="input small" value="main" disabled></td></tr></table><div class="banner info" style="margin-top:12px"><b>agent 申请说明（未验证）</b><div class="small" style="margin-top:6px">申请理由：需要把本地实验项目发布到 GitHub 并用 PR 迭代。准备如何使用：创建这个仓库、推送初始 main、之后只通过 agent/* 分支和 PR 修改。必要性：没有该仓库资源就无法发布新项目。边界情况：不创建未列出的其他仓库，不删除仓库，不修改设置或协作者。</div></div></div><div class="card"><h2>main 保护目标</h2><table class="table"><tr><td>直接 push main</td><td><span class="chip danger">禁止</span></td></tr><tr><td>修改 main</td><td>只能通过 PR</td></tr><tr><td>agent 自动 merge</td><td>仅 CI 绿；无 CI 禁止</td></tr><tr><td>force push/delete main</td><td><span class="chip danger">固定禁止</span></td></tr></table><div class="banner info" style="margin-top:12px">main 保护是 new-repo-1 自己的资源级决策，不影响 repo-a/repo-b/repo-c。</div></div></div>
<div class="card" style="margin-top:16px"><h2>分步授权与状态</h2><table class="table"><tr><th>步骤</th><th>授权决定</th><th>失败行为</th></tr><tr><td>创建 new-repo-1（按批准可见性）</td><td><span class="chip danger">默认拒绝，需显式允许</span></td><td>失败即停止</td></tr><tr><td>初始化/推送 main</td><td><span class="chip danger">默认拒绝，需显式允许</span></td><td>不得绕过 protection</td></tr><tr><td>应用 new-repo-1 的 main 保护</td><td><span class="chip danger">默认拒绝，需显式允许</span></td><td>失败必须标记仓库未安全就绪</td></tr><tr><td>后续修改 main</td><td>只能 PR</td><td>直接 push 必须拒绝</td></tr></table><div id="bootstrap-partial" class="target-note danger-note">部分失败示意：仓库已创建但 protection 失败时，不得继续授予写 main 能力，并提示人工处理。</div><a class="btn" href="#bootstrap-partial">查看部分失败状态</a></div>
''')

page(
    "branch-rules.html", "分支规则编辑", "agent", "Approvals", "Branch Rules", "写入与删除分支黑白名单",
    "每个仓库独立配置写入/删除规则。默认拒绝，黑名单优先，白名单只在不命中黑名单时放行。",
    '''
<div class="row wrap" style="margin-bottom:12px"><button class="btn primary" type="button" data-branch-save-return>保存全部并返回权限配置</button><a class="btn" href="partial-approval.html#branch-rules">放弃更改并返回</a><a class="btn ghost" href="approval-inbox.html">返回 approval inbox</a></div><div class="banner info">第一版不暴露复杂 ordered ACL。分支名规则固定为：默认拒绝 → 黑名单优先 → 白名单放行。merged、未更新时长和每日次数不是分支名 pattern，因此不套用同一份黑白名单；它们作为独立删除条件分别配置，并在预览中用可编辑的测试分支状态模拟。细节页中的删除能力开关只是约束镜像；最终仍受仓库能力矩阵中的删除授权约束，更严格拒绝优先。force push 独立且默认禁止。本页面是统一审批的子配置页；保存只写入浏览器内 demo 状态并返回权限配置页。</div>
<div class="card" style="margin-top:16px"><h2>仓库独立编辑实体</h2><div class="muted small">repo-a 与 repo-c 可独立编辑；repo-b 在本 application 中被整体拒绝，因此只能查看不能编辑。每个仓库的规则、删除附加条件、测试分支和保存状态互不共享。</div></div>
<div id="branch-rule-editors" style="margin-top:16px">
  <section class="card emph" id="repo-a-rules" data-repo-rules="repo-a"><h2>octo/repo-a</h2><div class="muted small">正在加载交互编辑器…</div></section>
  <section class="card" id="repo-c-rules" data-repo-rules="repo-c" style="margin-top:16px"><h2>octo/repo-c</h2><div class="muted small">正在加载交互编辑器…</div></section>
  <section class="card is-disabled" id="repo-b-rules" data-repo-rules="repo-b" style="margin-top:16px"><h2>octo/repo-b</h2><div class="banner danger">该仓库在本 application 中被整体拒绝；不创建授权，分支规则不可编辑。</div></section>
</div>
<div class="card" style="margin-top:16px"><h2>规则语义</h2><table class="table"><tr><td>默认结果</td><td>未命中白名单即拒绝</td></tr><tr><td>冲突结果</td><td>黑名单永远优先于白名单</td></tr><tr><td>force push</td><td><span class="chip danger">独立能力，固定禁止</span></td></tr><tr><td>独立删除条件</td><td>合并状态、未更新天数、条件组合方式和每日次数分别可调；测试分支的 merged/更新时间/当日已删除次数也可模拟</td></tr><tr><td>非法输入</td><td>空 pattern、单独 `*`、包含 `**` 或非法条件会阻止保存</td></tr></table><div id="invalid-pattern" class="target-note danger-note">非法 pattern 状态会在编辑器中实时显示；不再只是静态示意。</div></div>
''')


print("generated high fidelity pages")
