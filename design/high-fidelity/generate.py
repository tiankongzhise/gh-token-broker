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
    ("Capability Bindings", "capability-bindings.html"),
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
  <a class="card linkcard" href="login.html"><h2>本地管理员登录</h2><p class="muted">进入 Dashboard/Settings 前的本地 WebUI 鉴权、passkey 备选和 session 边界。</p><span class="chip danger">新增安全入口</span></a>
  <a class="card emph linkcard" href="dashboard.html"><h2>Agent 审批模式</h2><p class="muted">Dashboard、授权码、申请审批、审计与设置。</p><span class="chip">默认模式</span></a>
  <a class="card linkcard" href="manual-mode.html"><h2>人工模式</h2><p class="muted">GitHub Apps、Capability Bindings、Agents、Token/Grants、审计与高级设置。</p><span class="chip">高级模式</span></a>
  <a class="card linkcard" href="access-model.html"><h2>访问授权与续期模型</h2><p class="muted">区分 agent credential、持久授权、短期 access token 和多 GitHub account。</p><span class="chip danger">模型修正</span></a>
  <a class="card linkcard" href="partial-approval.html"><h2>细粒度部分批准</h2><p class="muted">按 agent、仓库和能力逐项授权，并实时联动约束与最终摘要。</p><span class="chip warn">重点评审</span></a>
  <a class="card linkcard" href="repo-capabilities.html?repo=repo-a"><h2>仓库能力子配置</h2><p class="muted">独立切换 repo-a/repo-b/repo-c，按仓库调整远端分支创建、main 保护、能力矩阵和 merge 门禁。</p><span class="chip warn">新增交互</span></a>
  <a class="card linkcard" href="repository-bootstrap.html"><h2>仓库创建与 main 保护</h2><p class="muted">本地 git 项目创建远端仓库、初始推送、main 保护和失败状态。</p><span class="chip warn">链式高风险</span></a>
  <a class="card linkcard" href="branch-rules.html?repo=repo-a"><h2>repo-a 分支黑白名单</h2><p class="muted">单个仓库上下文中编辑写入/删除规则，实时校验 pattern 并预览有效结果。</p><span class="chip warn">交互评审</span></a>
  <a class="card linkcard" href="states.html"><h2>异常与危险确认</h2><p class="muted">reauth、policy denied、本地凭据存储、revoke 等安全状态。</p><span class="chip danger">安全状态</span></a>
</div>
<div class="card" style="margin-top:16px"><h2>本轮修正的完整性要求</h2><div class="grid cols3 small"><div>✓ Dashboard 可点击</div><div>✓ 生成授权码有独立页面</div><div>✓ 审计/重新授权有目标页面</div><div>✓ Settings 不再缺失</div><div>✓ GitHub Apps / Capability Bindings / Agents / Token / Grants / Audit 均有页面</div><div>✓ 人工模式侧栏不再跳回 Agent 模式</div><div>✓ 仓库相关高风险能力按仓库/资源实例独立配置</div></div></div>
'''
    html = f'''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>GH Token Broker 高保真索引</title><link rel="stylesheet" href="styles.css"><script src="app.js" defer></script></head><body><div class="app"><header class="topbar"><span class="logo">GH Token Broker</span><span class="chip">高保真设计评审</span><nav class="mode"><a href="dashboard.html">Agent 审批模式</a><a href="manual-mode.html">人工模式</a></nav></header><main class="main" style="max-width:1180px;margin:0 auto"><div class="pagehead"><div><div class="eyebrow">Design Review</div><h1>高保真页面索引</h1><div class="sub">implementation-neutral HTML/CSS/JS 高保真原型，用于评审视觉层级、信息密度、交互路径和授权调整行为；本地 JS 只做浏览器内状态模拟，不代表正式前端技术栈。</div></div></div>{body}</main></div></body></html>'''
    html = "\n".join(line.rstrip() for line in html.splitlines()) + "\n"
    (ROOT / "index.html").write_text(html, encoding="utf-8")



def write_login():
    body = """
<div class="banner danger">高保真修正：loopback bind 不是登录鉴权。真实实现中，Dashboard、审批、Settings、manual 页面和本地 API 都必须要求 broker-local 管理员认证；高风险操作还需要 fresh session/step-up 与 CSRF 保护。此页面只用浏览器内 demo 模拟登录状态。</div>
<div class="grid cols2" style="margin-top:16px" data-login-page>
  <div class="card emph"><h2>首次初始化本地管理员</h2><p class="muted">这是 broker 自己的本地管理员密码，不是 GitHub 密码，也不是 Windows 密码。真实实现只保存密码哈希/派生校验材料；demo 不保存明文。</p><table class="table"><tr><td>本地管理员密码</td><td><input class="input" type="password" autocomplete="new-password" data-setup-password placeholder="至少 8 位 demo 密码"></td></tr><tr><td>确认密码</td><td><input class="input" type="password" autocomplete="new-password" data-setup-confirm></td></tr><tr><td>passkey / Windows Hello</td><td><button class="btn" type="button" data-passkey-enroll>启用 passkey（demo）</button><div class="muted small" style="margin-top:4px">推荐真实实现优先支持；demo 只建模 enrol/login 状态。</div></td></tr></table><div class="row wrap" style="margin-top:10px"><button class="btn primary" type="button" data-setup-admin>初始化管理员</button></div><div class="target-note" style="display:block" data-setup-message>初始化后需要显式登录；不会自动信任浏览器。</div></div>
  <div class="card"><h2>登录</h2><p class="muted">登录成功只建立短期本地 WebUI session。agent API 不使用这个 session，而是使用独立 agent credential；二者不能互相替代。</p><table class="table"><tr><td>本地管理员密码</td><td><input class="input" type="password" autocomplete="current-password" data-login-password></td></tr><tr><td>session</td><td><span class="chip" data-login-session-status>未登录</span></td></tr></table><div class="row wrap" style="margin-top:10px"><button class="btn primary" type="button" data-login-submit>登录</button><button class="btn" type="button" data-passkey-login>使用 passkey 登录（demo）</button><button class="btn danger" type="button" data-logout>退出 demo session</button></div><div class="target-note" style="display:block" data-login-message>未登录时访问 Dashboard/Settings 会被导向本页。</div></div>
</div>
<div class="card" style="margin-top:16px"><h2>鉴权边界</h2><table class="table"><tr><th>通道</th><th>凭证</th><th>要求</th></tr><tr><td>人类 WebUI</td><td>broker-local 管理员 session</td><td>HttpOnly/SameSite session、CSRF、高风险管理操作 step-up</td></tr><tr><td>agent API</td><td>agent credential</td><td>注册/轮换/禁用独立；不能使用人类 WebUI session</td></tr><tr><td>GitHub</td><td>GitHub App + device flow/refresh chain</td><td>与本地登录和 agent credential 都是不同信任域</td></tr><tr><td>loopback bind</td><td>网络暴露控制</td><td>不是认证；不能替代登录和授权检查</td></tr></table></div>
"""
    html = f"""<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Login — GH Token Broker</title><link rel="stylesheet" href="styles.css"><script src="app.js" defer></script></head><body><div class="app"><header class="topbar"><a class="logo" href="index.html">GH Token Broker</a><span class="chip">高保真设计评审</span></header><main class="main" style="max-width:1180px;margin:0 auto"><div class="pagehead"><div><div class="eyebrow">Local Authentication</div><h1>本地管理员登录</h1><div class="sub">登录后才能进入 Dashboard、审批和 Settings；这只是高保真浏览器内模拟，真实鉴权必须由后端执行。</div></div></div>{body}</main></div></body></html>"""
    html = "\n".join(line.rstrip() for line in html.splitlines()) + "\n"
    (ROOT / "login.html").write_text(html, encoding="utf-8")


write_login()
write_index()


page(
    "access-model.html", "访问授权与续期模型", "agent", "Dashboard", "Access Authorization Model", "访问授权与续期模型",
    "区分 agent 注册、持久授权决定、每次执行的短期 access token 和多 GitHub account 授权链。token 过期不等于授权过期；授权未被修改/撤销时，agent 可在原约束下重新申请短期 token。",
    '''
<div class="banner info">本页是模型演示/设计说明页，不属于真实产品 UI；签发/续签交互模拟已统一收进页面底部「演示控制台」，用于演示生命周期。真实产品里 token 由 agent 程序化向 broker 申请，没有人工签发按钮。</div><div class="banner danger">本页是对原规划的高保真修正提案：授权决定不是 2 小时后失效。用户批准的是持久 authorization decision；每次执行签发的是短期 scoped access token。二者必须分离。</div>
<div class="grid cols2" style="margin-top:16px">
  <div class="card emph"><h2>正确生命周期</h2><table class="table"><tr><th>阶段</th><th>语义</th><th>失败关闭</th></tr><tr><td>1. agent 注册</td><td>用户命名 agent，broker 签发 agent credential；只显示 fingerprint，可轮换/禁用</td><td>credential 禁用则所有 token 申请失败</td></tr><tr><td>2. 授权需求注册</td><td>agent 提交 <span class="code inline">agent / account / resource / capability / constraints</span> 申请</td><td>缺 account/resource/约束的申请不可批准</td></tr><tr><td>3. 用户审批</td><td>形成持久 authorization decision；在用户修改/撤销前持续有效</td><td>高风险能力默认拒绝或降权</td></tr><tr><td>4. 执行 token 签发</td><td>agent credential + 持久授权 + account 授权链均有效时，签发短期 token，例如 2h</td><td>任一条件不满足即拒绝</td></tr><tr><td>5. token 过期续签</td><td>原授权未变时，不需要用户重新审批；只重新签发新的短期 token</td><td>授权撤销/修改、agent 禁用或 account reauth_required 时失败</td></tr></table></div>
  <div class="card"><h2>多 GitHub account</h2><table class="table"><tr><th>account</th><th>授权链状态</th><th>示例资源</th><th>影响</th></tr><tr><td>github.com/octo</td><td><span class="chip ok">refresh 有效</span></td><td>repo-a、repo-c、new-repo-1</td><td>可签发符合授权的 token</td></tr><tr><td>github.com/acme</td><td><span class="chip danger">reauth_required</span></td><td>repo-b</td><td>只阻断 acme 资源；不影响 octo</td></tr></table><div class="banner info" style="margin-top:10px">account 是授权维度的一部分。每个 GitHub account 使用独立注册的 private App；installation、device flow refresh chain、revocation 和 reauth 状态必须按账号独立记录，不能用一个全局 octo 假设覆盖。</div></div>
</div>
<div class="card emph" style="margin-top:16px" data-access-model data-demo-harness="token 签发/续签模拟：真实产品里 token 由 agent 程序化向 broker 申请，授权/account 状态由审批与 GitHub 链决定，这些选择和按钮都是外部行为注入"><div class="between"><h2>短期 token 签发/续签模拟</h2><span class="chip warn">不显示 token 值</span></div><div class="grid cols2"><label>agent<select class="input" data-am-agent><option value="devin">Devin Coding Agent</option><option value="local-cli">Local CLI Agent</option></select></label><label>GitHub account<select class="input" data-am-account><option value="octo">github.com/octo</option><option value="acme">github.com/acme</option></select></label><label>持久授权状态<select class="input" data-am-approval><option value="active">已批准，未修改/撤销</option><option value="changed">用户已修改，需要重新评估</option><option value="revoked">用户已撤销</option></select></label><label>account 授权链<select class="input" data-am-account-state><option value="ready">refresh/installation 有效</option><option value="reauth">reauth_required</option></select></label></div><div class="row wrap" style="margin-top:12px"><button class="btn primary" type="button" data-am-issue>签发 2h access token</button><button class="btn" type="button" data-am-renew>模拟过期后重新申请</button><span class="chip" data-am-token-status>尚无 token</span></div><div class="target-note" style="display:block;margin-top:10px" data-am-result>demo 只展示 token metadata/hash，不展示也不保存 access token 值。</div></div>
<div class="card" style="margin-top:16px"><h2>与其他凭证的边界</h2><table class="table"><tr><th>对象</th><th>用途</th><th>是否等于授权</th></tr><tr><td>agent credential</td><td>证明是哪一个已注册 agent 在调用 broker API</td><td>否；只认证 agent，不授予 GitHub 能力</td></tr><tr><td>authorization decision</td><td>用户批准的持久权限边界</td><td>是；直到用户修改/撤销</td></tr><tr><td>scoped access token</td><td>单次执行使用的短期 GitHub 能力凭据</td><td>否；过期不代表授权失效</td></tr><tr><td>GitHub refresh chain</td><td>broker 对某个 GitHub account 的持续父级授权链</td><td>否；reauth 是 GitHub account 问题，不是重新审批 agent 权限</td></tr><tr><td>WebUI session</td><td>人类管理员登录 Dashboard/Settings</td><td>否；不能替代 agent credential</td></tr></table></div>
''')


page(
    "dashboard.html", "Dashboard", "agent", "Dashboard", "Agent Approval Mode", "Dashboard",
    "默认模式只保留用户必须处理的事项：生成授权码、审批申请、查看安全状态与审计摘要。",
    '''
<div class="grid cols3">
  <div class="card"><div class="muted small">待审批申请</div><div class="metric">3</div><span class="chip warn">1 个批量高风险</span></div>
  <div class="card"><div class="muted small">活跃 Agents</div><div class="metric">3</div><span class="chip ok">3 个示例 credential</span></div>
  <div class="card"><div class="muted small">需要重新授权</div><div class="metric">1</div><a class="chip danger" href="reauth.html">查看 reauth</a></div>
</div>
<div class="card emph" style="margin-top:16px"><div class="between"><h2>本轮新增审核入口</h2><span class="chip danger">模型修正</span></div><p class="muted">这次变化主要不在 Settings 表单本身，而在三个新/改后的模型页面：本地登录、多 GitHub account、持久授权与短期 token 续签。</p><div class="row wrap"><a class="btn primary" href="access-model.html">查看授权/续期模型</a><a class="btn" href="login.html">查看本地登录模型</a><a class="btn" href="github-apps.html">查看 account authorization chains</a><a class="btn" href="settings-manual.html#credential-source">查看 PEM 导入 fallback</a></div></div>
<div class="grid cols2" style="margin-top:16px">
  <div class="card emph"><div class="between"><h2>快速操作</h2><span class="chip">审批优先</span></div><div class="row wrap"><a class="btn primary" href="authorization-code.html">生成一次性授权码</a><a class="btn" href="approval-inbox.html">处理待审批申请</a><a class="btn ghost" href="audit-agent.html">查看审计</a><a class="btn" href="access-model.html">授权/续期模型</a></div><p class="muted small">授权码只用于提交申请，不直接代表 GitHub 权限；批准后授权持续有效，短期 token 过期可在原授权下续签。</p></div>
  <div class="card"><h2>系统状态</h2><table class="table"><tr><td>Discovery public node</td><td><span class="chip ok">127.0.0.1 only</span></td></tr><tr><td>本地凭据存储</td><td><span class="chip ok">可用</span></td></tr><tr><td>GitHub 账号授权</td><td><span class="chip warn">1 个账号需 reauth</span></td></tr></table></div>
</div>
<div class="card" style="margin-top:16px"><div class="between"><h2>最近事件</h2><a class="btn ghost" href="audit-agent.html">查看全部审计</a></div><table class="table"><tr><th>时间</th><th>事件</th><th>对象</th><th>结果</th></tr><tr><td>10:42</td><td>permission application</td><td>devin / 3 repos + new-repo-1</td><td><span class="chip warn">pending</span></td></tr><tr><td>10:40</td><td>permission application</td><td>local-cli / octo/repo-c</td><td><span class="chip warn">pending</span></td></tr><tr><td>10:38</td><td>permission application</td><td>research / repo-a read-only</td><td><span class="chip warn">pending</span></td></tr><tr><td>10:17</td><td>grant redeemed</td><td>previous app / repo-b</td><td><span class="chip ok">success</span></td></tr><tr><td>09:58</td><td>refresh failed</td><td>github.com/octo</td><td><a class="chip danger" href="reauth.html">需要重新授权</a></td></tr></table></div>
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
    "左侧选择不同 agent 的申请，右侧核对风险、仓库范围和 agent 自述用途；每个示例都有独立的申请内容，不会跳到其他 agent。",
    '''
<div class="row wrap" style="margin-bottom:14px"><a class="btn primary" href="authorization-code.html">生成授权码</a><a class="btn" href="audit-agent.html">查看申请审计</a><a class="btn ghost" href="settings-agent.html">审批设置</a></div>
<div class="grid approvals">
  <div class="list" data-application-list>
    <a class="item sel" data-application-link="app-devin-001" href="approval-inbox.html?app=app-devin-001"><div class="between"><b>Devin Coding Agent</b><span class="chip danger">批量高风险</span></div><div class="muted small">octo/acme 3 repos + 1 个待创建仓库资源 · token TTL 2h</div></a>
    <a class="item" data-application-link="app-cli-001" href="approval-inbox.html?app=app-cli-001"><div class="between"><b>Local CLI Agent</b><span class="chip warn">窄范围写申请</span></div><div class="muted small">octo/repo-c · agent/cli-* + PR · token TTL 1h</div></a>
    <a class="item" data-application-link="app-research-001" href="approval-inbox.html?app=app-research-001"><div class="between"><b>Research Bot</b><span class="chip ok">只读低权限</span></div><div class="muted small">acme/public-research · read-only · token TTL 30m</div></a>
  </div>
  <div class="card" id="detail" data-application-detail data-current-app="app-devin-001" data-risk="high"><div class="between"><h2>Devin Coding Agent</h2><span class="chip danger" data-application-status>高权限申请</span></div><div class="banner danger">一次申请 3 个既有仓库和 1 个待创建仓库资源的广泛读写/高风险操作。高风险能力默认未勾选，必须逐仓库、逐项能力确认或降级。批准后形成持久授权；表内 2h 只是每次执行 token 的寿命，不是授权期限。</div><table class="table"><tr><th>GitHub account / 仓库</th><th>申请上限</th><th>token TTL（不是授权期限）</th><th>建议</th></tr><tr><td>octo/repo-a</td><td>广泛读写 + 仓库资源操作</td><td>2h</td><td><a href="partial-approval.html" class="chip warn">细粒度调整</a></td></tr><tr><td>acme/repo-b</td><td>广泛读写 + 仓库资源操作</td><td>2h</td><td><span class="chip danger">默认拒绝</span></td></tr><tr><td>octo/repo-c</td><td>广泛读写 + 仓库资源操作</td><td>2h</td><td><span class="chip warn">需确认</span></td></tr></table><h3>申请中的仓库资源与高风险操作</h3><table class="table"><tr><th>对象</th><th>高风险操作</th><th>默认建议</th></tr><tr><td>octo/repo-a</td><td>main 保护操作</td><td><span class="chip warn">只允许加强到批准模板</span></td></tr><tr><td>acme/repo-b</td><td>main 保护操作</td><td><span class="chip danger">默认拒绝</span></td></tr><tr><td>octo/repo-c</td><td>创建远端分支</td><td><span class="chip danger">默认拒绝</span></td></tr><tr><td>octo/new-repo-1</td><td>创建该仓库并保护其 main</td><td><span class="chip warn">逐资源确认</span></td></tr></table><h3>agent 申请说明（未验证）</h3><table class="table"><tr><td>申请理由</td><td>把本地实验项目发布到 GitHub，并在 repo-a/repo-c 上继续分支迭代和 PR 流程。</td></tr><tr><td>准备如何使用</td><td>读取仓库、推送 agent/* 分支、创建/更新 PR；如被允许，仅清理符合条件的短期分支。</td></tr><tr><td>必要性</td><td>只读不足以完成迭代；需要写分支和 PR。repo-b 的申请缺少具体任务必要性，应重点怀疑。</td></tr><tr><td>边界情况</td><td>不直接写 main、不 force push、不删除受保护分支、不删除仓库、不修改设置或协作者。</td></tr></table><div class="banner info">这些是 agent 自述，不是安全事实；它还暴露出自述用途比申请上限更窄，应优先按更窄边界授权。</div><div class="row wrap"><a class="btn primary" href="partial-approval.html">进入统一权限配置</a><a class="btn" href="#approved" data-approval-action="approve">全部批准</a><a class="btn danger" href="#rejected" data-approval-action="reject">拒绝申请</a></div><div id="approved" class="target-note danger-note">全部批准确认示意：真实 UI 会要求再次确认高风险权限。</div><div id="rejected" class="target-note danger-note">拒绝确认示意：拒绝会返回机器可读结果并写审计。</div></div>
</div>
''')

page(
    "partial-approval.html", "部分批准与能力授权", "agent", "Approvals", "Capability Approval", "统一审批：按 agent、仓库和能力逐项授权",
    "你只需要决定 Devin Coding Agent 能做什么；仓库细节、分支规则和待创建仓库资源都是同一次审批下的子配置。若限制无法被可靠执行，对应能力会不可用，而不是静默放大权限。",
    '''
<div class="banner danger">本次申请只针对 <b>Devin Coding Agent</b>，不是全局配置。agent 申请的上限较宽；下面把上限展开成可理解的能力，你可以按仓库逐项缩小或拒绝。</div>
<div class="banner info" style="margin-top:12px">这是一次统一审批：每个仓库资源独立决定远端分支创建、写入/删除、PR、merge 和 main 保护操作。待创建仓库也作为具体资源实例列入同一授权决定；它不是 agent-wide 的“仓库创建权限”。</div>
<div class="card" style="margin-top:16px" id="application-justification"><div class="between"><h2>agent 申请说明</h2><span class="chip warn">agent 自述 · 未验证</span></div><table class="table"><tr><td>申请理由</td><td>把本地实验项目发布到 GitHub，并在 repo-a/repo-c 上继续分支迭代和 PR 流程。</td></tr><tr><td>准备如何使用</td><td>读取仓库、推送 agent/* 分支、创建/更新 PR；如被允许，仅清理符合条件的短期分支。</td></tr><tr><td>必要性</td><td>只读不足以完成迭代；需要写分支和 PR。repo-b 的申请缺少具体任务必要性，应重点怀疑。</td></tr><tr><td>边界情况</td><td>不直接写 main、不 force push、不删除受保护分支、不删除仓库、不修改设置或协作者。</td></tr></table><div class="banner info" style="margin-top:12px">这些说明用于帮助判断，不是安全事实。自述用途明显窄于申请上限时，应按更窄边界授权。</div></div>
<div class="row wrap" style="margin-top:12px"><a class="btn primary" href="repo-capabilities.html?repo=repo-a">配置仓库能力</a><a class="btn danger" href="repo-capabilities.html?repo=repo-a#new-repository-resources">查看待创建仓库资源</a></div>
<div class="card" style="margin-top:16px" id="repository-capabilities"><div class="between"><h2>仓库资源能力授权</h2><span class="chip warn">每仓库/每资源独立</span></div><div class="banner info">为避免统一审批页过长，repo-a/repo-b/repo-c 的能力矩阵放入同一个仓库能力子配置页。子配置页顶部可直接切换仓库，不需要来回滚动；本页只保留决定摘要。main 保护和创建远端分支都在这里按仓库分别决定，不存在覆盖所有仓库的 agent-wide 开关。</div><table class="table" style="margin-top:12px"><tr><th>对象</th><th>当前决定</th><th>最终能力摘要</th><th>配置位置</th></tr><tr id="repo-a" data-repo-overview="repo-a"><td>octo/repo-a</td><td><span class="chip warn" data-repo-decision>自定义子集</span></td><td data-repo-summary>建支：规则受限；写：规则受限；main保护：允许加强；PR≤3；merge：禁止</td><td><a class="btn" href="repo-capabilities.html?repo=repo-a">配置 repo-a</a></td></tr><tr id="repo-b" data-repo-overview="repo-b"><td>acme/repo-b</td><td><span class="chip danger" data-repo-decision>拒绝</span></td><td data-repo-summary>无能力，不创建授权</td><td><a class="btn" href="repo-capabilities.html?repo=repo-b">查看/调整 repo-b</a></td></tr><tr id="repo-c" data-repo-overview="repo-c"><td>octo/repo-c</td><td><span class="chip warn" data-repo-decision>自定义子集</span></td><td data-repo-summary>建支：拒绝；写：规则受限；main保护：拒绝；PR≤1；merge：仅 CI 绿</td><td><a class="btn" href="repo-capabilities.html?repo=repo-c">配置 repo-c</a></td></tr><tr><td>octo/new-repo-1（待创建）</td><td><span class="chip warn">待创建资源</span></td><td data-bootstrap-overview>agent-exp-new-project；私有；创建：拒绝（默认）；main保护：不适用</td><td><a class="btn" href="repo-capabilities.html?repo=repo-a#new-repository-resources">配置该仓库资源</a></td></tr></table></div>
<div class="card" style="margin-top:16px"><h2>能力含义速查</h2><div class="grid cols2 small"><div><b>创建远端分支</b><div class="muted">独立控制 agent 是否能 push 创建新远端分支；拒绝时仍可只允许更新已存在分支。</div></div><div><b>写入/更新分支</b><div class="muted">允许 agent 修改指定已存在分支上的内容。分支名范围由黑白名单控制；黑名单优先。</div></div><div><b>删除分支</b><div class="muted">删除是独立能力，不因“能写分支”自动允许。分支名黑白名单只决定候选；merged、未更新时长和每日次数是独立约束。</div></div><div><b>main 保护操作</b><div class="muted">按仓库独立授权；broker 只能加强到批准模板，不能弱化、解除或绕过现有保护。</div></div><div><b>Pull Request</b><div class="muted">创建/更新 PR 与 merge PR 是不同能力。agent 自动 merge 只以 CI 绿为门；没有 CI 则不允许。</div></div><div><b>不可安全执行</b><div class="muted">如果系统不能保证限制不被绕过，对应能力应显示不可用或拒绝，而不是用更宽权限代替。</div></div></div></div>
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
<div class="card" id="new-repository-resources" style="margin-top:16px"><div class="between"><h2>待创建仓库资源</h2><span class="chip danger">高风险 · 逐资源授权</span></div><div class="banner info">创建仓库不是 agent-wide 权限。每个待创建仓库都是独立资源实例；仓库名、可见性、初始化 main 和 main 保护只作用于该实例。若 agent 需要多个仓库，application 必须列出多个资源实例，不能用一个泛化数量上限隐式覆盖。</div><table class="table" style="margin-top:12px"><tr><th>资源实例</th><th>仓库名</th><th>可见性</th><th>创建决定</th><th>main 保护</th><th>配置</th></tr><tr data-new-repo-resource="new-repo-1"><td>octo/new-repo-1</td><td data-new-repo-name>agent-exp-new-project</td><td data-new-repo-visibility>私有</td><td data-new-repo-create>拒绝（默认）</td><td data-new-repo-protect>不适用</td><td><a class="btn" href="repository-bootstrap.html?resource=new-repo-1">配置该仓库</a></td></tr></table><div class="muted small" style="margin-top:8px">示例只列出一个待创建实例；真实 UI 应要求每个实例都有独立名称、可见性和保护决策。</div></div>
<div id="repo-cap-save-error" class="target-note danger-note">保存错误会在这里显示。</div>
''')

page(
    "audit-agent.html", "Audit", "agent", "Audit", "Audit Log", "审计记录",
    "默认模式只展示与审批、安全状态和 grant/token 生命周期相关的审计，不显示秘密。",
    '''
<div class="row wrap" style="margin-bottom:14px"><a class="btn" href="#filters">筛选</a><a class="btn" href="reauth.html">处理重新授权</a><a class="btn ghost" href="dashboard.html">返回 Dashboard</a></div>
<div class="card" id="filters"><h2>筛选条件</h2><div class="grid cols3"><select><option>全部事件</option><option>grant</option><option>reauth</option></select><select><option>全部结果</option><option>success</option><option>denied</option></select><input class="input" placeholder="输入 repo / agent / event 关键词"></div></div>
<div class="card" style="margin-top:16px"><h2>事件列表</h2><table class="table"><tr><th>时间</th><th>事件</th><th>对象</th><th>结果</th><th>操作</th></tr><tr><td>10:42</td><td>permission application</td><td>devin / 3 repos + new-repo-1</td><td><span class="chip warn">pending</span></td><td><a href="approval-inbox.html?app=app-devin-001">去审批</a></td></tr><tr><td>10:40</td><td>permission application</td><td>local-cli / octo/repo-c</td><td><span class="chip warn">pending</span></td><td><a href="approval-inbox.html?app=app-cli-001">去审批</a></td></tr><tr><td>10:38</td><td>permission application</td><td>research / repo-a read-only</td><td><span class="chip warn">pending</span></td><td><a href="approval-inbox.html?app=app-research-001">去审批</a></td></tr><tr><td>09:58</td><td>refresh failed</td><td>github.com/octo</td><td><span class="chip danger">reauth_required</span></td><td><a href="reauth.html">重新授权</a></td></tr><tr><td>09:12</td><td>policy denied</td><td>repo-c / 高权限申请</td><td><span class="chip danger">denied</span></td><td><a href="#denied-detail">查看原因</a></td></tr><tr><td>08:46</td><td>token_scoped_minted</td><td>octo/repo-a</td><td><span class="chip ok">success</span></td><td><a href="#token-detail">查看元数据</a></td></tr></table></div>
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
    "默认模式只暴露低风险偏好、本地存储确认和 Broker 引导式 GitHub App 设置；手工秘密材料配置留在人工模式。",
    '''
<div class="banner info">本轮新增的“持久授权/短期 token 续期”和“多 GitHub account”模型主要在 <a href="access-model.html">访问授权与续期模型</a>、GitHub Apps account authorization chains 和 approval/token 页面展示；这些入口已放在 Dashboard 的“本轮新增审核入口”。Agent Settings 只负责 Broker-guided manifest 引导与本地存储确认。手工 PEM 导入在人工模式 Settings → 凭据来源。</div>
<div class="grid cols2">
  <div class="card emph" id="broker-guided-setup" data-agent-guided-settings><h2>Broker 引导 GitHub App 设置</h2><p class="muted" data-explain>推荐路径：Broker 生成 GitHub App manifest，引导你在 GitHub 页面显式确认创建；返回后 Broker 用临时 code 换取 App metadata、client secret 和 private key，并只把秘密材料写入加密 secret store。这个流程不需要 GitHub 密码、PAT 或“一次性满权限 token”。GitHub 页面上的创建、安装/选择仓库和 device flow 授权仍需你显式确认，Broker 不能绕过。每个 GitHub account 使用独立注册的 private App——private App 只能安装到 owner 账号下，跨账号必须分别注册；manifest flow 会按账号分别引导，secret 材料、installation、refresh/revoke/reauth 状态全部按账号独立，单个账号的凭据泄露或轮换不影响其他账号。</p><div class="banner info" style="margin:10px 0"><b>创建权限从哪来？</b>Broker 不持有任何“创建 GitHub App”的权限，也不需要你提供满权限 token：创建动作是你本人在 github.com 的 web session 下显式确认的——个人账号 App 会创建在你<strong>当前登录</strong>的那个 GitHub 用户名下，组织 App 创建在指定组织名下（需要你是该组织 owner）。github.com 的登录 session 是持久 cookie，正常情况不需要每次重新登录；多账号场景只需在 GitHub 页面切换身份。每个账号的 App 创建是一次性 bootstrap，之后 refresh chain 持续有效，只有链被撤销/失效时才需要 reauth。</div><div class="banner info" style="margin:10px 0"><b>跨浏览器与回调路径</b>：manifest 提交不是可复制的 URL，也不需要复制——Broker 绑定 127.0.0.1，本机任何浏览器都能打开本 WebUI；在哪个浏览器登录了目标 GitHub 账号，就在那个浏览器里点开始，确认页会在该浏览器中打开。回调机制：创建完成时 GitHub 把你的浏览器重定向回 Broker 的 loopback redirect_url 并附一次性 code，Broker 用它向 api.github.com 换取 client_id/client secret/private key；安装完成后 Broker 用 App private key 签 JWT 主动轮询 installations；device flow 本身即轮询机制。你中途关闭页面时 Broker 不会收到回调，必须按超时/失败处理。</div><table class="table"><tr><td>setup mode</td><td><span class="chip ok">Broker-guided manifest</span></td></tr><tr><td>account scope</td><td><span class="chip warn">每账号独立 private App</span></td></tr><tr><td>目标账号类型</td><td><select class="input" data-agent-account-type><option value="personal">个人账号</option><option value="org">组织</option></select></td></tr><tr><td>目标账号/组织名</td><td><input class="input" data-agent-account-name placeholder="例如 octo（个人）或 acme（组织）"></td></tr><tr><td>target account</td><td><span class="chip warn" data-agent-target-chip>未指定</span></td></tr><tr><td>App registration</td><td><span class="chip danger" data-agent-app-registration>未创建</span></td></tr><tr><td>installation / 仓库选择</td><td><span class="chip warn" data-agent-installation>未开始</span></td></tr><tr><td>user authorization</td><td><span class="chip warn" data-agent-user-auth>未授权</span></td></tr></table><div class="row wrap" style="margin-top:10px"><button class="btn primary" type="button" data-agent-bootstrap-start disabled>开始 Broker 引导设置</button></div><div class="banner info" style="margin-top:12px;display:none" data-agent-bootstrap-panel><b>Broker-guided manifest flow（demo）</b><ol class="small"><li>Broker 准备预配置 manifest；不需要你理解 GitHub App 字段。</li><li>你在 GitHub 页面确认创建 App；Broker 不能替你点击或绕过确认。</li><li>GitHub 把你的浏览器重定向回 Broker loopback redirect_url（附一次性 code）；Broker 用 code 换取 client_id、client secret、private key，秘密材料只进加密 secret store。</li><li>你继续在 GitHub 页面安装 App/选择仓库；Broker 用 App JWT 轮询 installations 检测完成，然后进入 device flow 用户授权（轮询检测）。</li></ol><div class="row wrap" data-demo-harness="Broker 引导：GitHub 端回调事件（真实产品里由 GitHub 重定向/用户操作触发）"><button class="btn primary" type="button" data-agent-manifest-complete>GitHub 创建完成回调</button><button class="btn" type="button" data-agent-install-complete disabled>安装 + device flow 完成回调</button><button class="btn danger" type="button" data-agent-bootstrap-cancel>取消/失败回调</button></div></div><div class="target-note" style="display:block" data-agent-bootstrap-message>先确认本地 SQLite path 和 WCM target name；Broker 初始化 secret store 后才能开始引导设置。</div></div>
  <div class="card" id="local-storage-confirm" data-agent-storage-settings><h2>本地存储确认</h2><p class="muted" data-explain>Agent 和人工模式都需要确认这两项非秘密配置：SQLite 保存位置，以及 Windows Credential Manager 中 master key 的凭据名称。这里不能也不需要输入 Windows 密码或 master key 明文。</p><table class="table"><tr><td>SQLite path（非秘密）</td><td><input class="input" data-agent-sqlite-path value="%LOCALAPPDATA%/GHTokenBroker/broker.db"></td></tr><tr><td>WCM target name（可公开）</td><td><input class="input" data-agent-key-target value="GHTokenBroker/master-key"></td></tr><tr><td>存储确认</td><td><span class="chip danger" data-agent-storage-status>未确认</span></td></tr><tr><td>master key 保护</td><td><span class="chip danger" data-agent-master-status>missing</span></td></tr></table><div class="row wrap" style="margin-top:10px"><button class="btn primary" type="button" data-agent-storage-confirm>确认存储并让 Broker 初始化保护</button></div><div class="target-note" style="display:block" data-agent-storage-message>master key 用于加密 SQLite 中的秘密字段/密文记录，例如 client secret、private key、refresh token 和 scoped token 秘密材料；它不是对整个 SQLite 文件做透明加密，也不是 Windows 账号密码。</div></div>
</div>
<div class="grid cols2" style="margin-top:16px">
  <div class="card"><h2>审批偏好</h2><table class="table"><tr><td>默认执行 token TTL</td><td><select><option>2 小时</option><option>1 小时</option><option>30 分钟</option></select></td></tr><tr><td>高风险权限默认</td><td><select><option>默认拒绝/不勾选</option><option>每次单独确认</option></select></td></tr><tr><td>批量申请提醒</td><td><select><option>强提醒</option><option>普通提醒</option></select></td></tr></table><div class="muted small" style="margin-top:8px">token TTL 只控制每次 access token 寿命，不是授权有效期限。</div><div class="row" style="margin-top:12px"><a class="btn primary" href="#saved">保存设置</a></div><div id="saved" class="target-note">保存示意：真实实现只保存非秘密偏好。</div></div>
  <div class="card"><h2>安全边界（只读）</h2><table class="table"><tr><td>Discovery</td><td><span class="chip ok">仅 127.0.0.1</span></td></tr><tr><td>raw token 返回</td><td><span class="chip danger">未批准</span></td></tr><tr><td>GitHub 授权来源</td><td><span class="chip ok">Broker-guided manifest + device flow</span></td></tr><tr><td>手工秘密材料配置</td><td><span class="chip warn">仅人工模式高级 fallback</span></td></tr><tr><td>本地加密保护</td><td><span class="chip ok">本页确认位置/名称；key 值不可见</span></td></tr></table><div class="banner info" style="margin-top:12px">Agent Settings 不再跳转到人工 Settings；两种模式共享同一非秘密存储位置/凭据名称，但高级 key lifecycle 和手工 secret fallback 只在人工模式暴露。</div></div>
</div>
''')

# Manual mode pages
page(
    "manual-mode.html", "人工模式", "manual", "GitHub Apps", "Manual Mode", "人工模式总览",
    "高级管理界面。它与 Agent 审批模式使用同一套 agent / resource / capability / constraints 授权模型，只是额外暴露策略上限、执行绑定、grant/token 和审计细节。",
    '''
<div class="banner info">人工模式不是另一套过时授权模型：Agent 审批模式负责“用户批准什么”，人工模式负责“策略上限、内部执行绑定、凭据生命周期和排障”。两者示例 agent、application 和能力语义保持一致。</div>
<div class="grid cols2" style="margin-top:16px">
  <a class="card linkcard" href="access-model.html"><h2>访问授权与续期模型</h2><p class="muted">agent 注册、持久授权、短期 token 续签和多 GitHub account 的正确边界。</p><span class="chip danger">模型修正</span></a>
  <a class="card linkcard" href="github-apps.html"><h2>GitHub Apps</h2><p class="muted">App client id、授权账号、refresh chain 状态和 secret ref 元数据。</p><span class="chip">身份来源</span></a>
  <a class="card linkcard" href="capability-bindings.html"><h2>Capability Bindings</h2><p class="muted">用户层能力到 scoped token、broker executor、ruleset/protection 依赖和 no-bypass 边界的映射。</p><span class="chip warn">授权模型桥接</span></a>
  <a class="card linkcard" href="agents.html"><h2>Agents</h2><p class="muted">Devin、Local CLI、Research Bot 等独立 credential、策略上限和申请入口。</p><span class="chip warn">多 agent 示例</span></a>
  <a class="card linkcard" href="token-grants.html"><h2>Token / Grants</h2><p class="muted">按 agent、resource、capability 和约束查看 grant/token 生命周期。</p><span class="chip">执行凭据</span></a>
  <a class="card linkcard" href="audit-manual.html"><h2>Audit</h2><p class="muted">完整审计筛选、导出与排障入口。</p><span class="chip">排障</span></a>
  <a class="card linkcard" href="settings-manual.html"><h2>Settings</h2><p class="muted">凭据来源、数据库加密 secret store、本地服务和高风险默认值。</p><span class="chip">高级设置</span></a>
</div>
<div class="card" style="margin-top:16px"><h2>与审批模式的同一条链路</h2><table class="table"><tr><th>阶段</th><th>用户可见事实</th><th>人工模式补充</th></tr><tr><td>application</td><td>agent 对哪些 GitHub account 下的资源，在什么约束下，能做什么</td><td>application id、agent 自述、机器可读 diff</td></tr><tr><td>approval decision</td><td>批准/拒绝/自定义子集</td><td>策略上限是否允许该申请、是否触发高风险确认</td></tr><tr><td>grant/token</td><td>一次性 grant 与短期 token 只能在持久授权范围内使用；token 过期不等于授权过期</td><td>hash prefix、redeem 状态、expiry、reissue、revoke 语义</td></tr><tr><td>execution</td><td>能力不可绕过；无法满足则失败关闭</td><td>scoped token / broker executor / protection/ruleset 依赖映射</td></tr><tr><td>audit</td><td>谁批准了什么</td><td>correlation id、错误码、脱敏 metadata、导出</td></tr></table></div>
<div class="banner danger" style="margin-top:16px">秘密值永不显示；人工模式可以展示实现映射，但不得把 agent-wide 仓库创建或 main 保护误解为实际授权。</div>
''')

page(
    "github-apps.html", "GitHub Apps", "manual", "GitHub Apps", "Manual / GitHub Apps", "GitHub App 管理",
    "每个 GitHub account 一个独立 private App：private App 只能安装到 owner 账号下，secret 材料、installation 和 refresh/revoke/reauth 状态全部按账号隔离。不显示 client secret、refresh token 或 private key。推荐创建路径是 Broker-guided manifest flow；手工 fallback 只在 Settings 的凭据来源配置中完成。",
    '''
<div class="row wrap" style="margin-bottom:14px"><a class="btn primary" href="#add-app">添加 GitHub App</a><a class="btn" href="settings-manual.html#credential-source">配置凭据来源</a><a class="btn" href="audit-manual.html">查看授权审计</a></div>
<div class="banner info">模型决策：每个 GitHub account 注册独立 private App。private App 只能安装到 owner 账号下，天然按账号隔离；单个账号的 private key/client secret 泄露、轮换或撤销不影响其他账号。代价是每个账号各走一次 Broker-guided manifest flow，但该流程已由 Broker 自动化引导。不采用“一个 public App 多 installation”的原因：public 可见性对个人工具是不必要暴露，且单一秘密材料的爆炸半径覆盖全部账号。</div>
<div class="grid cols2" style="margin-top:16px">
<div class="card emph"><div class="between"><h2>gh-token-broker-octo</h2><span class="chip ok">private</span></div><table class="table"><tr><td>owner / account</td><td>github.com/octo</td></tr><tr><td>client_id</td><td>Iv1.example-octo</td></tr><tr><td>client secret</td><td><span class="chip ok">secret ref configured</span></td></tr><tr><td>private key</td><td><span class="chip ok">secret ref configured</span></td></tr><tr><td>installation</td><td><span class="chip ok">installed · repo-a, repo-c, public-research</span></td></tr><tr><td>refresh chain</td><td><span class="chip warn">reauth_required</span></td></tr></table><div class="row wrap"><a class="btn danger" href="reauth-manual.html">重新授权 octo</a><a class="btn" href="settings-manual.html#credential-source">凭据来源</a><a class="btn ghost" href="#app-detail">详情</a></div></div>
<div class="card emph"><div class="between"><h2>gh-token-broker-acme</h2><span class="chip ok">private</span></div><table class="table"><tr><td>owner / account</td><td>github.com/acme</td></tr><tr><td>client_id</td><td>Iv1.example-acme</td></tr><tr><td>client secret</td><td><span class="chip ok">secret ref configured</span></td></tr><tr><td>private key</td><td><span class="chip ok">secret ref configured</span></td></tr><tr><td>installation</td><td><span class="chip ok">installed · repo-b</span></td></tr><tr><td>refresh chain</td><td><span class="chip ok">active</span></td></tr></table><div class="row wrap"><a class="btn" href="settings-manual.html#credential-source">凭据来源</a><a class="btn" href="audit-manual.html">审计</a><a class="btn ghost" href="#app-detail">详情</a></div></div>
</div>
<div class="grid cols2" style="margin-top:16px">
<div class="card" id="add-app"><h2>添加 App（元数据表单示意）</h2><input class="input" placeholder="owner account（例如 octo）" style="margin-bottom:8px"><input class="input" placeholder="Client ID" style="margin-bottom:8px"><input class="input" placeholder="secret ref（可选；也可由 Settings 生成）" style="margin-bottom:8px"><select><option>加密 SQLite secret ref</option><option>Windows Credential Manager ref</option></select><p class="muted small" style="margin-top:8px">本页只保存非秘密元数据和 secret ref。推荐由 Broker-guided manifest flow 按账号自动创建并写入 secret refs；client secret/private key 明文只能在 Settings → 凭据来源与 secret store 的 write-only 字段中输入，且不会回显。</p><div class="row" style="margin-top:10px"><a class="btn primary" href="#saved-app">保存元数据</a></div><div id="saved-app" class="target-note">保存示意：secret 明文不能粘贴到普通配置。</div></div>
<div class="card" id="app-detail"><h2>App 详情</h2><p class="muted">只显示元数据、错误码和最近授权状态；秘密材料只能从 secret store 内部读取。account 级 refresh/revoke/reauth 状态独立记录：octo 的 reauth_required 只阻断 octo 资源，不影响 acme。</p><table class="table"><tr><th>account</th><th>App</th><th>链状态</th><th>影响范围</th></tr><tr><td>octo</td><td>gh-token-broker-octo</td><td><span class="chip warn">reauth_required</span></td><td>仅 octo/repo-a、repo-c、new-repo-1 等 octo 资源失败关闭</td></tr><tr><td>acme</td><td>gh-token-broker-acme</td><td><span class="chip ok">active</span></td><td>acme/repo-b 正常</td></tr></table></div>
</div>
''')

page(
    "reauth-manual.html", "人工模式重新授权", "manual", "GitHub Apps", "Manual / Reauthorization", "GitHub App 授权恢复",
    "人工模式下的显式重新授权页面；不会跳回 Agent 审批模式，也不会自动启动 device flow。",
    '''
<div class="grid cols2"><div class="card emph"><h2>gh-token-broker-dev / octo</h2><p class="muted">refresh chain 处于 reauth_required。必须由用户显式确认后才能启动 device flow。</p><div class="row wrap"><a class="btn primary" href="#start-flow">显式启动 device flow</a><a class="btn" href="github-apps.html">返回 GitHub Apps</a><a class="btn danger" href="#pause-account">暂停账号</a></div><div id="start-flow" class="target-note">device flow 启动示意：显示 verification URI 和 user code；这不是自动后台续期。</div><div id="pause-account" class="target-note danger-note">暂停确认示意：后续 scoped mint、grant 和 helper 请求失败关闭。</div></div><div class="card"><h2>审计要求</h2><table class="table"><tr><td>reauth_started</td><td>记录 actor 与 account</td></tr><tr><td>reauth_completed</td><td>不记录 token</td></tr><tr><td>reauth_failed</td><td>记录错误码，不记录秘密</td></tr></table><a class="btn" href="audit-manual.html" style="margin-top:10px">查看相关审计</a></div></div>
''')

page(
    "capability-bindings.html", "Capability Bindings", "manual", "Capability Bindings", "Manual / Capability Bindings", "能力执行绑定",
    "人工模式专用：把用户层的 resource/capability/constraints 映射到内部执行方式和 no-bypass 边界。这里不是第二套审批，也不会产生新的授权。",
    '''
<div class="banner info">Agent 审批模式只问“这个 agent 对哪些资源，在什么约束下，能做什么”。本页解释这些能力在高级模式中如何被安全执行；若约束无法可靠执行，能力必须不可用或失败关闭。</div>
<div class="card" style="margin-top:16px"><h2>统一映射链</h2><table class="table"><tr><th>层</th><th>记录什么</th><th>不能做什么</th></tr><tr><td>approval decision</td><td>agent、GitHub account、resource、capability、constraints；授权持续有效直到修改/撤销</td><td>不直接等于 token，不包含秘密</td></tr><tr><td>grant</td><td>一次性兑换凭证、约束 hash、expiry、redeem 状态</td><td>不能扩大审批决定</td></tr><tr><td>execution binding</td><td>能力如何执行、需要哪些预检/执行时检查</td><td>不能用更宽权限绕过约束</td></tr><tr><td>audit</td><td>决策、兑换、执行、拒绝和错误码</td><td>不记录 token/secret 明文</td></tr></table></div>
<div class="card" style="margin-top:16px"><h2>capability → execution binding 示例</h2><table class="table"><tr><th>用户层能力</th><th>高级执行方式示例</th><th>必须验证的约束</th><th>无法满足时</th><th>详情</th></tr><tr data-binding-row="read"><td>读取仓库内容</td><td>仓库级 scoped token 或 broker-mediated read</td><td>repo exact match、expiry、agent credential enabled</td><td><span class="chip danger">拒绝</span></td><td><button class="btn smallbtn" type="button" data-binding-detail="read">查看</button></td></tr><tr data-binding-row="create-branch"><td>创建远端分支</td><td>分支创建前预检 + scoped write execution</td><td>分支黑白名单、写入能力未拒绝、force push 禁止</td><td><span class="chip danger">失败关闭</span></td><td><button class="btn smallbtn" type="button" data-binding-detail="create-branch">查看</button></td></tr><tr data-binding-row="delete-branch"><td>删除分支</td><td>broker-mediated delete executor</td><td>删除黑白名单、merged/age/rate 独立条件、受保护分支拒绝</td><td><span class="chip danger">不可用/拒绝</span></td><td><button class="btn smallbtn" type="button" data-binding-detail="delete-branch">查看</button></td></tr><tr data-binding-row="main-protection"><td>main 保护操作</td><td>broker-mediated protection/ruleset executor</td><td>只能加强到批准模板；不得弱化/解除/绕过现有保护</td><td><span class="chip danger">不可用</span></td><td><button class="btn smallbtn" type="button" data-binding-detail="main-protection">查看</button></td></tr><tr data-binding-row="merge-pr"><td>merge PR</td><td>执行时 CI gate + broker-mediated merge</td><td>执行时重新查询 CI；仅 green 允许；无 CI/非绿/查询失败拒绝</td><td><span class="chip danger">失败关闭</span></td><td><button class="btn smallbtn" type="button" data-binding-detail="merge-pr">查看</button></td></tr><tr data-binding-row="create-repo"><td>创建待创建仓库资源</td><td>分步 bootstrap executor</td><td>具体 new-repo-N、名称/可见性、初始化、main protection、公开仓库确认</td><td><span class="chip danger">部分失败标记未安全就绪</span></td><td><button class="btn smallbtn" type="button" data-binding-detail="create-repo">查看</button></td></tr></table></div>
<div class="grid cols2" style="margin-top:16px"><div class="card" id="binding-detail"><h2>绑定详情</h2><p class="muted" data-binding-detail-text>选择上方一行查看该能力的约束验证、执行边界和审计事件示例。</p></div><div class="card" data-demo-harness="no-bypass 约束验证：场景注入（真实产品里约束结果由执行时预检得出，不能选择）"><h2>no-bypass 模拟</h2><div class="grid cols2"><select data-binding-capability><option value="create-branch">创建远端分支</option><option value="delete-branch">删除分支</option><option value="merge-pr">merge PR</option><option value="create-repo">创建仓库资源</option></select><select data-binding-scenario><option value="allowed">约束满足</option><option value="violation">约束不满足</option><option value="unknown">执行时无法验证</option></select></div><div class="row" style="margin-top:10px"><button class="btn primary" type="button" data-binding-simulate>模拟执行</button></div><div class="target-note" style="display:block" data-binding-result>请选择能力与场景后模拟。高风险路径必须失败关闭，而不是换成更宽权限。</div></div></div>
''')

page(
    "agents.html", "Agents", "manual", "Agents", "Manual / Agents", "Agent credential 与策略上限",
    "每个 agent 有独立 credential 和策略上限；界面只显示 fingerprint/prefix，不显示 credential 明文。策略上限只决定 agent 能申请什么，不是实际授权。",
    '''
<div class="row wrap" style="margin-bottom:14px"><a class="btn primary" href="#create-agent">创建 Agent credential</a><a class="btn" href="access-model.html">授权/续期模型</a><a class="btn" href="capability-bindings.html">查看能力执行绑定</a><a class="btn" href="audit-manual.html">查看 agent 审计</a></div>
<div class="banner info">以下三个示例与 approval inbox 中的申请一致。点击 Local CLI Agent 会进入它自己的编辑上下文，不会再跳到 Devin。</div>
<div class="card" style="margin-top:16px"><table class="table"><tr><th>Agent</th><th>类型 / fingerprint</th><th>状态</th><th>策略上限摘要</th><th>当前申请</th><th>操作</th></tr><tr><td>Devin Coding Agent</td><td>云端 coding agent<br><span class="code inline">sha256:9f2a…</span></td><td><span class="chip ok">enabled</span></td><td>octo/repo-a、octo/repo-c、acme/repo-b 读写与 PR 上限；可提交 octo/new-repo-N 创建申请；main 保护仅加强模板</td><td><a href="approval-inbox.html?app=app-devin-001">app-devin-001 · 高风险待审批</a></td><td><a class="btn" href="agents-edit.html?agent=devin">编辑</a></td></tr><tr><td>Local CLI Agent</td><td>本地 CLI/git helper<br><span class="code inline">sha256:71bc…</span></td><td><span class="chip warn">enabled · credential expiring</span></td><td>仅 repo-c；agent/cli-* 分支、最多 1 个 PR；禁止删除/merge/仓库创建申请</td><td><a href="approval-inbox.html?app=app-cli-001">app-cli-001 · 窄范围待审批</a></td><td><a class="btn" href="agents-edit.html?agent=local-cli">编辑</a></td></tr><tr><td>Research Bot</td><td>只读研究 agent<br><span class="code inline">sha256:aa10…</span></td><td><span class="chip ok">enabled</span></td><td>仅 acme/public-research read-only；禁止写入、PR、merge、删除和仓库创建申请</td><td><a href="approval-inbox.html?app=app-research-001">app-research-001 · 只读待审批</a></td><td><a class="btn" href="agents-edit.html?agent=research-bot">编辑</a></td></tr></table></div>
<div class="card" id="create-agent" style="margin-top:16px"><h2>创建 credential（示意）</h2><p class="muted">真实实现只在创建时显示一次 credential，服务端保存 hash/派生值。新 credential 默认没有任何仓库能力，只能先建立策略上限，再等待 application 审批。</p><a class="btn primary" href="#created">生成 credential</a><div id="created" class="target-note">生成示意：后续只能看到 fingerprint，不能再次查看明文。</div></div>
''')

page(
    "agents-edit.html", "编辑 Agent", "manual", "Agents", "Manual / Agents", "编辑 Agent 策略上限",
    "按 agent 独立编辑 credential 状态和策略上限。策略上限只决定它能申请什么；真正授权仍必须在 application 审批中按仓库/资源/能力逐项决定。",
    '''
<div class="row wrap" style="margin-bottom:12px"><a class="btn" href="agents.html">返回 Agents</a><a class="btn" href="capability-bindings.html">查看能力执行绑定</a><a class="btn ghost" href="audit-manual.html">查看 agent 审计</a></div>
<div class="banner danger">这里编辑的是 agent-level policy ceiling，不是实际授权。任何 application 都只能缩小这些上限；仓库创建、main 保护、merge 等高风险能力仍需逐资源审批。</div>
<div class="card" style="margin-top:16px"><h2>Agent 上下文</h2><div class="row wrap" data-agent-edit-tabs><a class="btn" href="agents-edit.html?agent=devin">Devin Coding Agent</a><a class="btn" href="agents-edit.html?agent=local-cli">Local CLI Agent</a><a class="btn" href="agents-edit.html?agent=research-bot">Research Bot</a></div><div class="muted small" style="margin-top:8px" data-agent-edit-context>正在加载 agent 上下文…</div></div>
<div id="agent-edit-root" style="margin-top:16px"><section class="card emph"><h2>正在加载 agent 策略上限编辑器…</h2></section></div>
''')

page(
    "token-grants.html", "Token / Grants", "manual", "Token / Grants", "Manual / Token Inventory", "Token 与 Grant inventory",
    "只显示 hash prefix、状态和过期时间；不显示 parent token、refresh token、scoped token 明文或 grant id 明文。inventory 必须能看出它属于哪个 agent、哪个资源和哪组 capability 约束。",
    '''
<div class="banner info">grant/token 只是已批准能力的执行凭据，不能扩大 application decision。当前 pending application 不应已有 active grant；以下 inventory 使用 app-*-000 表示历史已批准申请。</div>
<div class="banner info" style="margin-top:10px">authorization decision 持久有效，直到用户修改/撤销；scoped access token 只是每次执行的短期凭据。token 过期后 agent 可在原授权未变的条件下重新申请，不需要用户重新审批。</div>
<div class="grid cols2" style="margin-top:16px">
  <div class="card"><h2>Scoped token inventory</h2><table class="table"><tr><th>issue</th><th>agent / account / resource</th><th>capability 摘要</th><th>hash</th><th>expires</th><th>状态</th></tr><tr><td>tok_a91…</td><td>devin / octo/repo-a</td><td>写 agent/*、PR≤3；禁 main/force push</td><td>sha256:71ab…</td><td>11:58</td><td><span class="chip ok">active</span></td></tr><tr><td>tok_c42…</td><td>local-cli / octo/repo-c</td><td>写 agent/cli-*、PR≤1；禁删除/merge</td><td>sha256:0fe1…</td><td>expired</td><td><span class="chip">expired</span></td></tr></table><div class="row" style="margin-top:10px"><a class="btn danger" href="#revoke-token">撤销选中 token</a></div><div id="revoke-token" class="target-note danger-note">revoke 确认示意：真实 GitHub revoke 语义未实测前，界面必须标注不确定结果。</div></div>
  <div class="card"><h2>Grant lifecycle</h2><table class="table"><tr><th>grant hash</th><th>agent / application</th><th>account / resource</th><th>capability 约束</th><th>status</th><th>用途</th></tr><tr><td>sha256:88aa…</td><td>devin / app-devin-000</td><td>octo/repo-a</td><td>分支规则受限写 + PR≤3</td><td><span class="chip ok">active</span></td><td>0/1</td></tr><tr><td>sha256:19ff…</td><td>local-cli / app-cli-000</td><td>octo/repo-c</td><td>agent/cli-* + PR≤1</td><td><span class="chip warn">redeemed</span></td><td>1/1</td></tr><tr><td>sha256:52cd…</td><td>research / app-research-000</td><td>acme/public-research</td><td>read-only</td><td><span class="chip danger">revoked</span></td><td>0/1</td></tr></table><div class="row wrap" style="margin-top:10px"><a class="btn danger" href="#revoke-grant">撤销 active grant</a><a class="btn" href="access-model.html">授权/续期模型</a><a class="btn" href="capability-bindings.html">查看执行绑定</a><a class="btn" href="audit-manual.html">查看 grant 审计</a></div><div id="revoke-grant" class="target-note danger-note">grant revoke 确认示意：grant 不是 GitHub token，撤销它不会直接 revoke 已签发 token。</div></div>
</div>
<div class="card" style="margin-top:16px"><h2>一致性检查</h2><table class="table"><tr><td>如果 grant 约束宽于审批决定</td><td><span class="chip danger">必须拒绝兑换</span></td></tr><tr><td>如果执行时约束无法验证</td><td><span class="chip danger">必须失败关闭</span></td></tr><tr><td>如果 agent credential 被禁用/轮换</td><td>后续 grant 请求失败；已签发 token 按真实 expiry/revoke 语义展示</td></tr></table></div>
''')

page(
    "audit-manual.html", "Manual Audit", "manual", "Audit", "Manual / Audit", "完整审计与排障",
    "人工模式审计页保留在人工模式；支持更完整筛选、导出和关联对象跳转。审计应能把 approval decision、grant/token 与 capability execution binding 串起来。",
    '''
<div class="card" id="filters"><h2>筛选</h2><div class="grid cols3"><select><option>全部 actor</option><option>agent</option><option>user</option><option>system</option></select><select><option>全部事件</option><option>approval</option><option>grant</option><option>capability</option><option>token</option><option>webui_admin_action</option></select><input class="input" placeholder="correlation id / repo / agent / fingerprint prefix"></div></div>
<div class="card" style="margin-top:16px"><table class="table"><tr><th>时间</th><th>actor</th><th>事件</th><th>subject</th><th>outcome</th><th>操作</th></tr><tr><td>10:42</td><td>user</td><td>approval_decision</td><td>app-devin-000</td><td><span class="chip warn">partial</span></td><td><a href="#detail-1">详情</a></td></tr><tr><td>10:43</td><td>system</td><td>capability_binding_created</td><td>repo-a / write branches + PR≤3</td><td><span class="chip ok">no_bypass</span></td><td><a href="capability-bindings.html">binding</a></td></tr><tr><td>10:45</td><td>system</td><td>token_scoped_minted</td><td>tok_a91…</td><td><span class="chip ok">success</span></td><td><a href="token-grants.html">inventory</a></td></tr><tr><td>10:47</td><td>agent</td><td>grant_redeemed</td><td>local-cli / sha256:19ff…</td><td><span class="chip ok">success</span></td><td><a href="token-grants.html">grant</a></td></tr><tr><td>10:49</td><td>system</td><td>merge_ci_gate_denied</td><td>repo-c / PR#18 / no CI</td><td><span class="chip danger">denied</span></td><td><a href="#detail-2">详情</a></td></tr><tr><td>10:51</td><td>user</td><td>webui_admin_action</td><td>agent sha256:9f2a…</td><td><span class="chip danger">disabled</span></td><td><a href="agents-edit.html?agent=devin">agent</a></td></tr></table></div>
<div class="grid cols2" style="margin-top:16px"><div class="card" id="detail-1"><h2>审批决定详情</h2><p class="muted">octo/repo-a、octo/repo-c 被授予申请上限内的自定义权限子集；acme/repo-b 被拒绝；new-repo-1 作为独立待创建资源单独记录。审计 metadata 不包含 token 或 credential。</p><a class="btn" href="#exported">导出脱敏 JSON</a><div id="exported" class="target-note">导出示意：导出内容必须继续脱敏。</div></div><div class="card" id="detail-2"><h2>merge CI gate 详情</h2><p class="muted">执行时未检测到 CI green signal，broker 拒绝 agent 自动 merge。该决定与 review 质量无关；无 CI、CI 非绿和查询失败都必须失败关闭。</p><a class="btn" href="capability-bindings.html">查看 merge 执行绑定</a></div></div>
''')

page(
    "settings-manual.html", "Manual Settings", "manual", "Settings", "Manual / Settings", "人工模式高级设置",
    "高级设置仍不显示秘密；手工凭据 fallback、数据库加密 secret store、安全默认值和 no-bypass 行为的变化需要明确确认和审计。",
    '''
<div class="banner danger" id="credential-source">本页是高级手工 fallback，不是“一次性满权限 token”bootstrap 入口。推荐路径是 Broker-guided manifest flow：Broker 准备 GitHub App manifest，用户在 GitHub 页面显式确认创建/安装/授权，临时 code 换回 client secret 和 private key 后只写入加密 secret store。GitHub 密码、Windows 密码、PAT/parent access token 都没有输入框。</div>
<div class="grid cols2" style="margin-top:16px" data-credential-settings>
  <div class="card emph"><h2>手工 GitHub App 凭据来源（高级 fallback）</h2><p class="muted" data-explain>仅在不能用 Broker-guided manifest flow 时才手工配置。真实链路：GitHub App metadata + write-only client secret/private key → 显式 device flow → refresh token 加密保存 → parent access token 仅内存缓存 → scoped child token/grant。一个 GitHub App 授权可以覆盖多个仓库，但前提是 app installation 与授权用户权限的交集覆盖这些仓库；跨账号/跨 owner 时必须分别注册独立 private App（private App 只能安装到 owner 账号下），每账号的秘密材料与授权链完全隔离。</p><table class="table"><tr><td>host</td><td><input class="input" data-cred-host value="github.com"></td></tr><tr><td>App 名称</td><td><input class="input" data-cred-app-name value="gh-token-broker-dev"></td></tr><tr><td>client_id</td><td><input class="input" data-cred-client-id placeholder="例如 GitHub App 的 public client id"></td></tr><tr><td>client secret</td><td><input class="input" type="password" autocomplete="off" data-cred-client-secret placeholder="write-only；设计评审请勿输入真实秘密"></td></tr><tr><td>private key / PEM</td><td><textarea class="input" rows="4" autocomplete="off" data-cred-private-key placeholder="write-only粘贴；设计评审请勿输入真实秘密"></textarea><input class="input" type="file" accept=".pem,.key,text/plain" data-cred-private-key-file style="margin-top:6px"><div class="muted small" style="margin-top:4px">支持 write-only 粘贴或导入 .pem 文件；两种方式任选其一，demo 不保存内容。</div></td></tr></table><p class="muted small">client secret 和 private key/PEM 都是秘密材料，只能写入加密 secret store并以 secret ref 引用；private key 可 write-only 粘贴或导入 .pem 文件。本 demo 不保存、不回显、不传输。若粘贴的是 PAT/access token 形态，高保真校验会拒绝，因为那不是 GitHub App 秘密材料。</p><div class="row wrap" style="margin-top:10px"><button class="btn primary" type="button" data-cred-save>保存手工凭据配置</button><button class="btn" type="button" data-cred-start-flow disabled>显式启动 device flow</button></div><div class="target-note" style="display:block" data-cred-message>请先确认存储位置并初始化 master key，再保存手工 GitHub App 凭据配置；否则 secret store 不可用，必须失败关闭。</div><div class="banner info" style="margin-top:12px;display:none" data-flow-panel><b>device flow 等待用户确认</b><p class="muted small">真实实现会显示 GitHub 返回的 verification URI 和 user code。demo 示例 user code：<span class="code inline">DEMO-4X8Q</span>。不会要求输入 GitHub 密码，也不会在这里粘贴 token。</p><div class="row wrap" data-demo-harness="device flow：GitHub 端回调事件（真实产品里由用户在 github.com 完成授权触发）"><button class="btn primary" type="button" data-flow-complete>device flow 完成回调</button><button class="btn danger" type="button" data-flow-cancel>取消/失败回调</button></div></div></div>
  <div class="card"><h2>数据库加密 / Secret Store</h2><p class="muted">已批准 MVP：秘密材料字段级加密后存 SQLite，随机 master key 存当前用户的 Windows Credential Manager。这里配置的是公开 target name 和非秘密路径，不输入 master key 值。master key 加密的是 SQLite 中的秘密字段/密文记录，不是对整个 SQLite 文件做透明加密。</p><table class="table"><tr><td>secret backend</td><td><span class="chip ok">encrypted SQLite fields + WCM master key</span></td></tr><tr><td>SQLite path（非秘密）</td><td><input class="input" data-key-sqlite-path value="%LOCALAPPDATA%/GHTokenBroker/broker.db"></td></tr><tr><td>WCM target name（可公开）</td><td><input class="input" data-key-target value="GHTokenBroker/master-key"></td></tr><tr><td>存储确认</td><td><span class="chip danger" data-storage-status>未确认</span></td></tr><tr><td>master key 状态</td><td><span class="chip danger" data-key-status>missing</span></td></tr><tr><td>key version</td><td><span class="chip" data-key-version>—</span></td></tr></table><div class="row wrap" style="margin-top:10px"><button class="btn" type="button" data-key-save-storage>确认存储位置与凭据名称</button><button class="btn primary" type="button" data-key-init>初始化/生成 master key</button><button class="btn" type="button" data-key-test>测试解密</button><button class="btn danger" type="button" data-key-rotate disabled>轮换 master key</button></div><div class="target-note" style="display:block" data-key-message>master key 应由 broker 随机生成并写入当前用户 Windows Credential Manager；它不是 Windows 账号密码，也不能在这里查看或手输。Agent Settings 与人工 Settings 确认的是同一份非秘密 path/target。</div></div>
</div>
<div class="grid cols2" style="margin-top:16px">
  <div class="card"><h2>凭据链状态</h2><table class="table"><tr><td>GitHub App metadata</td><td><span class="chip danger" data-chain-app>未配置</span></td></tr><tr><td>授权账号 login</td><td><span class="chip warn" data-chain-user>未授权</span></td></tr><tr><td>client secret ref</td><td><span class="chip danger" data-chain-secret>缺失</span></td></tr><tr><td>private key ref</td><td><span class="chip danger" data-chain-private-key>缺失</span></td></tr><tr><td>master key / secret store</td><td><span class="chip danger" data-chain-master>不可用</span></td></tr><tr><td>refresh token</td><td><span class="chip warn" data-chain-refresh>未授权</span></td></tr><tr><td>parent access token</td><td><span class="chip danger" data-chain-parent>不可用</span></td></tr><tr><td>scoped child token 能力</td><td><span class="chip danger" data-chain-scoped>不可用</span></td></tr></table><p class="muted small">parent access token 只作为 broker 内部短寿命缓存存在，不明文落盘、不进入 WebUI/API/MCP 结果；refresh token、client secret 和 private key 只以密文形式进入 SQLite。</p></div>
  <div class="card"><h2>明确不提供的输入</h2><table class="table"><tr><td>GitHub 账号密码</td><td><span class="chip danger">不需要，无输入框</span></td><td>授权在 GitHub device flow 页面完成</td></tr><tr><td>授权账号 login</td><td><span class="chip warn">不需要手输</span></td><td>device flow 完成后由 GitHub 返回并记录</td></tr><tr><td>Windows 账号密码</td><td><span class="chip danger">不需要，无输入框</span></td><td>Credential Manager 使用当前 Windows 用户上下文</td></tr><tr><td>PAT / parent token 粘贴</td><td><span class="chip danger">v1 不作为正式凭据来源</span></td><td>不能滚动 refresh，也不应直接发给 agent</td></tr><tr><td>一次性满权限 bootstrap token</td><td><span class="chip danger">不推荐且非必要</span></td><td>Broker-guided manifest flow 更安全且足够</td></tr><tr><td>master key 明文</td><td><span class="chip danger">禁止显示/手输</span></td><td>broker 随机生成并写入 WCM</td></tr><tr><td>“一个万能满权限 token”</td><td><span class="chip danger">不是设计目标</span></td><td>broker 用授权链生成受限 scoped child token</td></tr></table></div>
</div>
<div class="grid cols2" style="margin-top:16px"><div class="card"><h2>本地服务</h2><table class="table"><tr><td>discovery bind</td><td><span class="chip ok">127.0.0.1 only</span></td></tr><tr><td>WebUI bind</td><td><select><option>127.0.0.1</option><option>localhost</option></select></td></tr><tr><td>日志级别</td><td><select><option>info</option><option>debug（不脱敏禁止）</option></select></td></tr></table><a class="btn primary" href="#saved-local">保存本地设置</a><div id="saved-local" class="target-note">保存示意：不能配置成 LAN 暴露 discovery。</div></div><div class="card"><h2>能力授权默认值</h2><table class="table"><tr><td>新 agent 默认策略上限</td><td><select><option>全部禁止，逐项显式开放</option><option>只读可申请</option></select></td></tr><tr><td>分支名规则默认</td><td><select><option>默认拒绝，黑名单优先</option><option>不允许配置（高风险）</option></select></td></tr><tr><td>merge gate</td><td><span class="chip ok">固定：仅 CI 绿；无 CI 禁止</span></td></tr><tr><td>公开仓库创建</td><td><span class="chip warn">必须逐资源显式确认</span></td></tr><tr><td>raw token 兼容模式</td><td><span class="chip danger">未批准</span></td></tr></table><a class="btn danger" href="#danger-save">修改高风险默认值</a><div id="danger-save" class="target-note danger-note">高风险设置变更确认示意：真实实现需要单独确认并写审计。</div></div></div>
<div class="card" style="margin-top:16px"><h2>no-bypass 边界（只读）</h2><table class="table"><tr><td>agent-wide 仓库创建授权</td><td><span class="chip danger">禁止表达</span></td></tr><tr><td>main protection 弱化/解除</td><td><span class="chip danger">第一版禁止</span></td></tr><tr><td>force push</td><td><span class="chip danger">默认固定禁止</span></td></tr><tr><td>无法验证约束时</td><td><span class="chip danger">失败关闭，不用更宽凭据替代</span></td></tr><tr><td>secret store 不可用</td><td><span class="chip danger">client secret/private key/refresh token 写入与读取失败关闭</span></td></tr></table></div>
''')

page(
    "states.html", "状态与危险确认", "agent", "Dashboard", "Safety States", "异常状态与危险确认",
    "集中展示空、错误、reauth、policy denied、本地凭据存储和 revoke 的设计语言。",
    '''
<div class="grid cols2">
  <div class="card"><h2>空状态</h2><div class="empty">暂无待审批申请<br><a class="btn primary" href="authorization-code.html" style="margin-top:10px;display:inline-block">生成授权码</a></div></div>
  <div class="card"><h2>policy denied</h2><div class="banner danger">agent 请求超出批准边界的仓库资源操作。系统拒绝该请求，未创建授权。</div><a class="btn" href="audit-agent.html">查看审计</a></div>
  <div class="card"><h2>本地凭据存储错误</h2><div class="banner danger">无法解密 refresh token。不会回退到 plaintext，也不会请求 parent token。</div><a class="btn" href="settings-manual.html#credential-source">去 Settings 检查 secret store</a></div>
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
<div class="row wrap" style="margin-bottom:12px"><button class="btn primary" type="button" data-branch-save-return>保存当前仓库规则并返回仓库能力</button><a class="btn" data-branch-cancel href="repo-capabilities.html?repo=repo-a">放弃更改并返回</a><a class="btn ghost" href="approval-inbox.html">返回 approval inbox</a></div><div class="banner info">这是某个仓库资源的分支规则子配置页，不是统一审批页中的独立审批区。第一版不暴露复杂 ordered ACL：默认拒绝 → 黑名单优先 → 白名单放行。merged、未更新时长和每日次数不是分支名 pattern，而是独立删除条件。细节页中的删除能力开关只是约束镜像；最终仍受该仓库能力矩阵约束，更严格拒绝优先。force push 独立且默认禁止。</div>
<div class="card" style="margin-top:16px"><h2>仓库上下文</h2><div class="muted small" data-branch-context>当前页面只加载入口指定的单个仓库；不会在同一页面堆叠其他仓库的规则编辑器。要配置其他仓库，必须返回对应仓库的能力子配置页进入。</div></div>
<div id="branch-rule-editors" style="margin-top:16px">
  <section class="card emph" data-repo-rules><h2>正在加载仓库分支规则…</h2><div class="muted small">正在加载交互编辑器…</div></section>
</div>
<div class="card" style="margin-top:16px"><h2>规则语义</h2><table class="table"><tr><td>默认结果</td><td>未命中白名单即拒绝</td></tr><tr><td>冲突结果</td><td>黑名单永远优先于白名单</td></tr><tr><td>force push</td><td><span class="chip danger">独立能力，固定禁止</span></td></tr><tr><td>独立删除条件</td><td>合并状态、未更新天数、条件组合方式和每日次数分别可调；测试分支的 merged/更新时间/当日已删除次数也可模拟</td></tr><tr><td>非法输入</td><td>空 pattern、单独 `*`、包含 `**` 或非法条件会阻止保存</td></tr></table><div id="invalid-pattern" class="target-note danger-note">非法 pattern 状态会在编辑器中实时显示；不再只是静态示意。</div></div>
''')


print("generated high fidelity pages")
