# DESIGN_SPEC — GH Token Broker WebUI 高保真设计说明

状态：高保真完整评审稿，待人工审核；权威当前状态以 [PROJECT_STATUS](PROJECT_STATUS.md) 为准。

入口：[design/high-fidelity/index.html](../design/high-fidelity/index.html)

## 1. 设计目标

本阶段把已批准低保真信息架构转成可评审的高保真桌面界面，重点验证：

- 审批模式是否足够低负担：用户主要只生成授权码并审批申请。
- 批量/高风险申请是否一眼可见。
- 部分批准是否能在**申请权限组上限内**做细粒度降级，而不是只能在 `repo-admin` / `read-only` / 拒绝之间粗选。
- 人工模式是否作为独立高级界面；点击人工模式侧栏中的 Audit、Settings 等页面不得意外跳回 Agent 审批模式。
- Dashboard、授权码、GitHub Apps、Agents、Token/Grants、Audit、Settings、reauth 和危险确认是否都有明确页面或明确交互目标。
- 空、错误、reauth、policy denied、secret store、revoke 等安全状态是否具有明确行动路径。

本设计为 implementation-neutral HTML/CSS artifact，不代表正式前端技术栈、组件库或最终产品实现。

## 2. 页面入口

### 2.1 索引与共享状态

| 页面 | 文件 | 评审重点 |
|---|---|---|
| 高保真索引 | [index.html](../design/high-fidelity/index.html) | 页面清单、完整性修正说明 |
| 本地管理员登录 | [login.html](../design/high-fidelity/login.html) | broker-local 管理员初始化/登录、session 与 CSRF 边界；受保护页面未登录时重定向 |
| 状态与危险确认 | [states.html](../design/high-fidelity/states.html) | 空状态、policy denied、secret store、revoke 区分 |

### 2.2 Agent 审批模式

| 页面 | 文件 | 评审重点 |
|---|---|---|
| Dashboard | [dashboard.html](../design/high-fidelity/dashboard.html) | 待审批、reauth、快速操作、本轮新增审核入口、最近事件均可点击；登录后访问 |
| 访问授权与续期模型 | [access-model.html](../design/high-fidelity/access-model.html) | agent 注册、持久 authorization decision、短期 token 签发/续签、多 GitHub account fail-closed 模拟 |
| 生成授权码 | [authorization-code.html](../design/high-fidelity/authorization-code.html) | 一次性/短寿命/用途限制/撤销状态 |
| Approvals | [approval-inbox.html](../design/high-fidelity/approval-inbox.html) | 三个独立申请/agent 示例、按 application 切换详情、风险差异、agent 自述理由/必要性/边界、批准/拒绝入口 |
| 部分批准与能力授权 | [partial-approval.html](../design/high-fidelity/partial-approval.html) | 统一审批摘要、agent 申请说明、仓库/资源级能力摘要、子配置入口与最终决定 |
| 仓库能力子配置 | [repo-capabilities.html](../design/high-fidelity/repo-capabilities.html) | repo-a/repo-b/repo-c 独立能力矩阵、仓库间快速切换、创建远端分支/main 保护、申请理由/必要性/边界、PR 数量与 merge 门禁 |
| 仓库创建与 main 保护 | [repository-bootstrap.html](../design/high-fidelity/repository-bootstrap.html) | new-repo-1 资源实例的本地 git 创建远端仓库、初始推送、main 保护、链式依赖与失败状态 |
| 分支黑白名单 | [branch-rules.html](../design/high-fidelity/branch-rules.html) | 单个仓库上下文中的写入/删除规则、启禁用、pattern 校验、自定义分支测试与有效结果预览 |
| Audit | [audit-agent.html](../design/high-fidelity/audit-agent.html) | 审批视角审计、能力请求、重新授权入口、denied/token 元数据详情 |
| 重新授权 | [reauth.html](../design/high-fidelity/reauth.html) | 显式启动 device flow，不自动续期 |
| Settings | [settings-agent.html](../design/high-fidelity/settings-agent.html) | 低风险审批偏好、本地存储确认、Broker-guided GitHub App manifest 设置；未满足存储前置时点击开始按钮必须给出可见反馈 |

### 2.3 人工模式

| 页面 | 文件 | 评审重点 |
|---|---|---|
| 人工模式总览 | [manual-mode.html](../design/high-fidelity/manual-mode.html) | 与审批模式同一 agent/resource/capability/constraints 心智的高级模块入口与边界 |
| GitHub Apps | [github-apps.html](../design/high-fidelity/github-apps.html) | App 元数据、secret ref、refresh chain、凭据来源配置入口 |
| GitHub App 重新授权 | [reauth-manual.html](../design/high-fidelity/reauth-manual.html) | 人工模式内完成显式 reauth，不跳回审批模式 |
| Capability Bindings | [capability-bindings.html](../design/high-fidelity/capability-bindings.html) | 用户层能力到内部执行绑定、no-bypass、fail-closed 模拟 |
| Agents | [agents.html](../design/high-fidelity/agents.html) | Devin / Local CLI / Research 三个独立示例、credential fingerprint、状态、正确编辑入口 |
| 编辑 Agent | [agents-edit.html](../design/high-fidelity/agents-edit.html) | 按 `?agent=` 加载独立上下文、策略上限、禁用、rotation、撤销 grants |
| Token / Grants | [token-grants.html](../design/high-fidelity/token-grants.html) | scoped token inventory、grant lifecycle、revoke 语义区分、能力与约束摘要 |
| Audit | [audit-manual.html](../design/high-fidelity/audit-manual.html) | 完整筛选、导出脱敏审计、application→approval→binding→grant/token 链式排障 |
| Settings | [settings-manual.html](../design/high-fidelity/settings-manual.html) | 手工 GitHub App 凭据 fallback、数据库加密 secret store、master key lifecycle、device flow readiness、本地服务和高风险变更确认 |

## 3. 视觉与交互原则

1. **安全信息优先**：风险 chips、批量警告和权限/理由不匹配提示比 agent 自述身份更醒目。
2. **桌面密度**：使用双栏/三栏布局减少滚动；审批列表和详情同屏展示。
3. **模式隔离**：顶部模式切换是唯一显式切换入口；每个模式的侧栏只链接本模式页面。人工模式下点击 Audit/Settings 必须停留在人工模式。
4. **所见即所得的可交互性**：侧边导航必须有页面；关键授权控件必须能真实改变浏览器内状态、联动约束、校验输入并更新有效结果预览。高保真使用独立 `app.js` 做本地原型交互；它不接入后端、不持久化，也不代表正式前端技术栈。少量真实持久化动作只能以明确标注的状态模拟呈现，不得伪装成已经生效。
5. **不显示秘密**：授权码示例使用明确伪数据；credential 只显示 fingerprint；token inventory 只显示 hash prefix；错误状态不输出 token/secret。
6. **危险操作显式确认**：高风险授权、revoke、disable、rotation 都需要明显确认状态。
7. **未验证声明明确标注**：agent 自报 project/name/version/reason 不作为安全事实。

## 4. Capability-based 授权设计重构

用户进一步指出：仓库管理操作不应作为公共配置，而应按 agent 单独配置；它应取代粗粒度 `Administration` 权限申请。并且既然项目已有 broker，就不应把设计限制在 GitHub 原生权限上。因此高保真从“GitHub permission matrix”重构为“agent / resource / capability / constraints”授权模型。

### 4.1 用户心智

Agent 审批模式只呈现一套统一问题：

```text
这个 agent 对哪些资源，在什么约束下，能做什么？
```

用户不需要关心该能力底层由 GitHub scoped token、GitHub ruleset/protection、broker-side executor 或未来 proxy 实现。实现细节只进入人工/高级模式、审计详情和后端契约。

### 4.2 Per-agent、per-resource、per-capability

- 每个 agent 有独立策略上限；审批 application 只能缩小，不能扩大。agent 层级策略中的仓库创建能力只表示“允许提出这类申请”的资格/上限，不是实际授权。实际授权必须落到具体仓库资源：既有仓库逐仓库配置；待创建仓库必须作为 `new-repo-1`、`new-repo-2` 这类独立资源实例逐项批准名称、可见性、初始化和 main 保护。
- 同一 application 内不同仓库有独立能力矩阵，不能共用一组结果。统一审批页只保留仓库摘要，具体矩阵放入仓库能力子配置页，避免页面过长并支持 repo 间直接切换。
- 删除分支是独立能力，不因“能写分支”自动允许。
- 创建/更新 PR 与 merge PR 是不同能力；agent 自动 merge 只以 CI 绿为门，没有 CI 则不允许。
- 创建远端分支和 main 保护操作是仓库级能力，必须按 repo-a/repo-b/repo-c 分别决定；不存在覆盖全部仓库的 agent-wide 开关。创建远端分支与写入/更新分支也是不同能力：拒绝创建后仍可只允许更新已存在分支。

### 4.3 示例约束

高保真示例包含：

- `repo-a`：可读；可按黑白名单创建/写入 `agent/*`；删除候选仅限 `agent/*`，并且合并状态、未更新天数、每日次数等独立条件分别配置；可开 PR；不可 merge；允许 broker 将 main protection 加强到批准模板。
- `repo-b`：默认整体拒绝；即使用户改为自定义子集，main protection 仍默认拒绝，体现仓库级独立配置。
- `repo-c`：可读；禁止创建新的远端分支，但可在黑白名单允许时更新已存在分支；不可删分支；可开 PR；merge 仅在 CI 绿时允许，无 CI 禁止；main protection 拒绝。
- 待创建仓库：`new-repo-1` 是独立资源实例，不是 agent-wide 创建权限。名称、可见性、初始化 main 和 main 保护只作用于该实例；高风险创建链默认拒绝，必须在资源级子配置页显式允许，公开仓库还必须显式确认；删除仓库、解除保护、修改设置、管理协作者固定禁止。若需要多个仓库，application 必须列出多个资源实例，而不是用一个泛化数量上限覆盖。

这些是设计示例，不是最终 capability catalog。

### 4.4 No-bypass 用户承诺

如果系统不能保证某项限制不被绕过，对应能力必须显示不可用或被拒绝，而不能用更宽权限代替。比如只授权删除 `agent/*` 短期分支时，系统不能同时给 agent 一个可删除任意普通分支的通用写凭据。

### 4.5 仓库能力、分支规则、动态约束与 merge 验证

新增三个专项/子配置页面：`repo-capabilities.html`、`repository-bootstrap.html` 与 `branch-rules.html`。统一审批页只保留仓库/资源摘要和最终确认，不再把 repo-a/repo-b/repo-c 的完整能力矩阵纵向堆叠在同一个长页面中，也不再把分支规则显示为独立审批区。分支规则只是具体仓库能力约束的子配置，必须从对应仓库能力矩阵进入。

- `repo-capabilities.html` 是仓库能力子配置页：顶部可在 repo-a/repo-b/repo-c 间直接切换；每个仓库独立维护授权决定、创建远端分支、写入/删除、main 保护、PR 数量、merge 门禁模拟和保存状态。页面同时列出待创建仓库资源实例。agent 的申请理由、准备如何使用、必要性和边界情况必须与能力矩阵同屏可见，并标注为未验证自述。
- `repository-bootstrap.html` 覆盖一个待创建仓库资源实例（示例 `new-repo-1`）的本地 git 创建远端仓库、初始化 main、main 禁止直接 push/只能 PR、仓库名/可见性约束、公开仓库显式确认、链式步骤联动和部分失败状态；它不再使用泛化仓库数量输入。
- `branch-rules.html` 是单仓库上下文子页面：通过 `?repo=repo-a/repo-b/repo-c` 只加载当前仓库的编辑器，不在同一页面堆叠其他仓库内容。每个仓库仍独立维护自己的写入/删除黑白名单、删除条件、测试分支状态、有效结果预览和浏览器内保存状态；仓库整体被拒绝时只读，若仓库能力决定改为批准/自定义子集则可编辑。保存后返回对应仓库能力子配置页。
- 分支名写入/删除第一版采用可预测规则：默认拒绝；黑名单优先；白名单只在不命中黑名单时放行。支持精确名称、前缀和 glob pattern；复杂 ordered ACL 只放入高级模式后续评估。
- merged、未更新天数和每日次数是三个独立删除条件维度，不是分支名 pattern，因此不能合理套用同一份分支黑白名单。高保真把它们拆成独立控件，并允许模拟测试分支的 merged 状态、未更新天数和当日已删除次数，实时显示条件不满足或达到频率上限。分支规则细节页中的删除开关只是约束镜像；若与仓库能力矩阵不一致，以更严格拒绝为准。
- force push 不是普通写分支的隐含能力，默认固定禁止。
- 授权决定变化必须联动约束：改为拒绝时约束禁用；扩大授权时旧确认失效并必须重新确认；规则冲突时展示有效分支预览。
- PR 数量上限是可配置约束，不是固定为 3；过高数量需要额外确认。
- merge PR 不能相信 agent 自述。broker 只做一道明确门禁：执行时重新验证 CI 为绿；没有 CI、CI 非绿或查询失败即拒绝 agent 自动 merge。review 质量、CI 覆盖是否充分不由 broker 保证。
- 本地 git 项目创建 GitHub 仓库并保护 main 是常见场景：用户可见约束应明确 main 禁止直接 push、只能通过 PR。仓库创建必须按具体待创建资源实例授权；可见性不得硬编码为只能私有，公开仓库可以作为受约束能力申请，但必须显式确认其公开暴露风险。既有仓库 protection 修改也是仓库级高风险能力，必须逐仓库确认且只能加强到批准模板。
- approval inbox 不直接拆成多个审批。它只进入统一权限配置页；仓库能力和待创建仓库资源细节是该统一审批的子配置页，分支规则则是具体仓库能力约束的下一级子配置页。仓库创建细节保存后先返回仓库资源子配置页，分支规则保存后返回对应仓库能力页，最终确认仍只在统一审批页产生一次授权决定。

### 4.6 高级模式边界

人工/高级模式必须与 Agent 审批模式共享同一套 `agent / resource / capability / constraints` 心智。它不是第二套审批系统，也不能退回旧的“仓库 + profile/permission matrix”模型；它只补充普通审批不该暴露的执行与运维细节：agent 策略上限、credential lifecycle、capability execution binding、scoped token/grant、链式审计和重新授权。

高级模式的 Agents 示例必须与 approval inbox 保持独立且一致：Devin Coding Agent、Local CLI Agent、Research Bot 是三个不同 agent；点击 Local CLI Agent 只能进入 `agents-edit.html?agent=local-cli` 的本地 CLI 上下文，不能回退或误跳到 Devin。编辑页调整的是 agent 可申请的策略上限，不会直接授权任何仓库；真正授权仍由每个 application 在 resource/capability 层决定。

Approval inbox 也必须按 application 显示独立上下文。三个示例至少应覆盖：Devin 的多仓库写申请、Local CLI 的窄范围写申请、Research Bot 的只读申请；风险等级、资源、能力、约束、自述理由/必要性/边界和批准摩擦不得复用同一份 Devin 详情。`partial-approval.html` 仍是 Devin 复杂申请的统一配置页，不能当作所有 agent 的通用申请详情。

`capability-bindings.html` 用于解释用户层能力如何映射到内部执行：每个可执行 capability 必须有 binding；binding 必须重新检查 application decision、resource、capability、constraints 和 grant/token 状态；缺 binding、约束无法验证或状态不一致时必须 fail closed。该页还提供 no-bypass 模拟，但只用于设计评审。

这是对低保真和前一版高保真授权页的范式修正；它仍然是设计提案，最终形态待用户审核并反向冻结 CR-0003。

### 4.7 凭据来源、GitHub App bootstrap 与 secret store 设置

Settings 必须明确回答“真实凭据从哪里来”，但不能把错误理解固化成产品界面：本设计不提供“粘贴一个万能/满权限 token”的入口，也不提供 GitHub 账号密码、Windows 账号密码、PAT/parent access token 或 master key 明文输入框。一次性满权限 bootstrap token 不是推荐路径：它过宽、撤销不能撤回已经发生的使用，也不能表达滚动 refresh/scoped token 链；GitHub App 的官方 manifest flow 已经能更安全地完成初始化。

推荐的用户链路是：

```text
Broker 准备 GitHub App manifest
→ 用户在 GitHub 页面显式确认创建 App
→ Broker 用临时 code 换取 App metadata、client secret、private key
→ client secret/private key 加密写入 SQLite secret fields
→ 用户在 GitHub 页面显式安装 App/选择仓库
→ 用户显式 device flow 授权
→ refresh token 加密存 SQLite
→ parent access token 仅在 broker 内存缓存
→ scoped child token / grant / broker-mediated execution
```

Agent Settings 与 Manual Settings 分工不同：

- Agent Settings 面向普通审批用户：提供 Broker-guided manifest wizard、非秘密本地存储确认和 readiness 状态；不提供 client secret/private key/PAT/password 输入框，也不跳转到人工 Settings。manifest bootstrap 必须使用一次性 `state`、loopback callback 和短时限 code exchange，防止把创建完成回调重放到其他本地上下文。
- manifest wizard 的第一步必须是指定**目标 GitHub 账号**（个人/组织 + 名称），Broker 不能替用户猜测。创建权限不来自任何 token：manifest flow 是浏览器流程，由用户本人在 github.com 的 web session 下显式确认创建——个人账号 App 创建在用户当前登录的 GitHub 用户名下，组织 App 创建在指定组织名下（要求用户是该组织 owner）。界面必须提示用户在确认前核对 github.com 当前登录身份。github.com session 是持久 cookie，正常不需要每次重新登录；每个账号的 App 创建是一次性 bootstrap，之后 refresh chain 持续有效，仅链断开时才 reauth。
- 跨浏览器路径：manifest 提交是表单 POST 而非可复制 URL，但也不需要复制——Broker 绑定 127.0.0.1，本机任意浏览器均可访问 WebUI；用户应在登录了目标 GitHub 账号的浏览器中打开 WebUI 并启动引导，确认页即在该浏览器上下文中打开。
- 三个阶段完成检测机制不同，必须分别建模：App 创建依赖浏览器重定向回 loopback `redirect_url`（附一次性 code，Broker 用 code 调 `/app-manifests/{code}/conversions` 换取秘密材料）；installation 可由 Broker 用 App JWT 主动轮询 `GET /app/installations`；device flow 授权本身即轮询机制。用户中途关闭页面时 Broker 不会收到创建回调，必须按超时/失败关闭处理，不能假设成功。
- Manual Settings 面向高级排障/迁移：保留手工 GitHub App metadata、write-only client secret 和 write-only private key/PEM fallback；保存后只显示 secret refs，不回显秘密值。demo 校验应拒绝明显呈 PAT/access token 形态的输入，因为那不是 GitHub App 秘密材料。
- 两种模式都必须确认同一组非秘密本地配置：SQLite path 和 Windows Credential Manager target name。二者是公开/非秘密配置；修改后必须重新确认。高级 key lifecycle（初始化、测试、轮换）只在 Manual Settings 暴露；Agent Settings 只允许 Broker 在用户确认后初始化保护并显示状态。
- device flow 只有在 master key/secret store、GitHub App metadata、client secret ref 和 private key ref 就绪后才可启动；否则必须失败关闭。授权账号 login 由 device flow 结果返回，不要求也不允许手输 GitHub 密码。
- 一个 GitHub App 授权可以覆盖多个仓库，但仅在 app installation 范围与授权用户权限交集覆盖这些仓库时成立。它不是“一个万能满权限 token”。
- **GitHub App 模型决策（用户在交互评审中确认）**：每个 GitHub account 注册独立 private App。private App 只能安装到 owner 账号下，跨账号必须分别注册；secret 材料、installation、refresh/revoke/reauth 状态按账号完全隔离，单个账号的凭据泄露或轮换不影响其他账号。代价是每个账号各走一次 Broker-guided manifest flow，但该流程已由 Broker 自动化引导。不采用“一个 public App 多 installation”的原因：public 可见性对个人工具是不必要暴露，且单一 private key/client secret 的爆炸半径覆盖全部账号。
- 数据库加密 secret store 使用已批准的 encrypted SQLite + Windows Credential Manager master key 模型。master key 用于加密 SQLite 中的秘密字段/密文记录，例如 client secret、private key、refresh token 和 scoped token 秘密材料；这不是对整个 SQLite 文件做透明加密。master key 值由 broker 随机生成并写入当前用户 WCM，不能手输、查看或备份成普通配置。Windows 账号密码不是该机制的一部分。
- parent access token 不明文落盘、不显示、不导出；refresh token 只以密文保存。secret store 不可用时，client secret/private key/refresh token 读写和 scoped token 能力必须失败关闭。


### 4.8 多 GitHub account、持久授权、短期 token 与本地登录修正提案

本轮高保真明确修正此前的单账号和“授权等同于短期 token”误区。它是设计修正提案，尚未冻结为正式规划：

- `GitHub account` 是授权维度的一部分，完整审批语义应理解为 `agent / GitHub account / resource / capability / constraints`。
- 不同 GitHub account 各有独立注册的 private App，其 installation、device flow refresh chain、revocation、reauth 和 scoped token 签发状态必须独立记录；一个 account 的 `reauth_required` 只阻断该 account 的资源，不应误判为所有授权失效。
- 用户批准形成的是持久 `authorization decision`：在用户修改或撤销前持续有效。每次执行签发的 scoped access token 只是短期凭据，例如 2 小时；token 过期不等于授权过期。
- agent 使用独立 `agent credential` 调用 broker API。token 过期后，agent 可重新申请新的短期 token；只要持久授权未修改/撤销、agent 未禁用、对应 GitHub account 授权链仍有效且约束仍可满足，就不需要用户重新审批。
- agent credential、持久授权、短期 token、GitHub refresh chain 和人类 WebUI session 是不同信任域，不能互相替代。
- Dashboard、Settings、manual 页面和本地 API 不能再假设“绑定 127.0.0.1 就足够”。loopback bind 只是网络暴露控制，不是认证。高保真新增 `login.html` 建模 broker-local 管理员登录；真实实现应由后端强制 session 认证、CSRF、高风险管理操作 step-up。认证方式为本地管理员密码，**不采用 passkey/Windows Hello**：本工具是 loopback 本地单管理员场景，WebAuthn 的注册/认证 ceremony、challenge 管理和凭据存储复杂度相对于其防钓鱼收益不成比例，复杂度预算优先投入 session/CSRF/step-up 正确性。`login.html` 虽然使用同一入口地址，但必须按状态呈现不同内容：未初始化时只显示首次初始化，初始化完成后只显示后续登录/退出，不得继续展示可重复设置密码的初始化表单。
- Manual fallback 的 private key/PEM 同时支持 write-only 粘贴和 `.pem` 文件导入，但两种方式必须二选一；秘密不回显、不写入 `sessionStorage`，只保留 secret ref/readiness 状态。

### 4.9 演示脚手架与真实产品 UI 的分离

高保真必须所见即所得：产品页面内只允许出现真实产品控件。对 GitHub 回调、device flow 完成、外部失败、约束场景注入等“真实产品里由外部事件触发、用户无法点击”的演示控制，统一收进页面底部的全局**演示控制台**（深色固定抽屉，明确标注“非产品 UI”）；原位置留下占位提示。演示控制台还提供全局“清空 demo 状态并重置”，并作为评审导航入口集中链接索引页、授权/续期模型页和异常状态目录；这些评审页面不从产品导航进入。静态种子数据（审批申请、agent、审计事件）是内容示例而非交互控制，代表真实产品里由 agent/后端产生的数据；包含这类数据的卡片或表格必须在容器级显示一次小型“示例数据”徽标，不能只在默认收起的控制台里集中说明。整页属于模型演示/设计说明的页面（如 `access-model.html`、`states.html`、索引页）必须在页面顶部以不可折叠横幅明确标注其不属于真实产品界面，并且只能从评审索引、评审材料或演示控制台进入；产品页面不得把这些模型页作为功能导航或操作入口。即使在这些页面，交互模拟也不例外，同样收进演示控制台。产品页面中被保留的交互——如审批/拒绝、生成授权码、分支规则 dry-run 测试、master key 初始化/测试/轮换、本地存储确认——都是真实产品应有的控件，demo 中它们的浏览器内行为即高保真语义。解释性文案按去向分流：与当前操作风险直接相关的内容可保留并重写为终端用户帮助；设计原因、本轮变化、评审导航和实现说明不得伪装成产品正文。

### 4.10 本地交互 demo 范围

当前高保真demo的关键控件均应产生可见的浏览器内行为：本地管理员初始化/登录/未登录重定向、访问授权与短期 token 续签模拟、授权码复制/撤销、多 agent 申请切换/批准/拒绝、仓库能力子配置页切换/编辑/保存、能力授权联动、分支规则与独立删除条件编辑、仓库创建链式步骤、子配置页保存并返回、审计筛选、设置保存、GitHub App 元数据表单、多 agent 独立编辑、禁用/rotation 二次确认、capability binding no-bypass 模拟、token/grant revoke 二次确认、reauth device flow 状态模拟、本地存储位置/凭据名称确认、Broker-guided manifest 创建/安装/device flow 链路、master key 初始化/测试/轮换、手工 GitHub App client secret/private key fallback 校验/保存、PEM write-only 粘贴或文件导入二选一校验，以及 device flow readiness 链路模拟。所有行为都只用于设计评审：不调用后端、不写服务端状态、不签发真实凭据；为模拟“子配置页保存后返回”和凭据链 readiness，demo 可使用当前浏览器标签页的 sessionStorage 临时传递表单状态。broker-local WebUI 登录态在真实产品中通常对同一浏览器的多个标签页有效，因此高保真使用 localStorage 模拟该跨标签页 session；这不是生产持久化或认证实现，秘密输入也不会被保存或回显。演示控制台的重置必须同时清理这两类浏览器内 demo 状态。

## 5. 与低保真基线的保持关系

继续保留：默认 Agent 审批模式；审批/人工模式分离；授权码一次性、短寿命；discovery 严格 `127.0.0.1`；reauth 显式确认；高风险操作写审计；不显示秘密。

本轮修正：模式切换必须显式且稳定；高保真页面必须完整覆盖导航和主要操作；授权模型改为按 agent/GitHub account/resource/capability/constraints 表达；仓库相关高风险能力按仓库/资源实例独立配置，底层安全执行机制放入高级模式和内部契约。

## 6. 待评审选择

这些是高保真设计提案，不是最终批准：

1. Approvals 默认页采用“左侧申请列表 + 右侧详情”的双栏桌面布局。
2. 批量高风险申请使用顶部危险 banner + 风险排序。
3. 仓库能力子配置页的仓库切换方式和 capability matrix 行粒度是否合适：读取、创建远端分支、写入/更新分支、删分支、main 保护、PR、merge、issues 是否足以覆盖第一版心智。
4. 待创建仓库资源实例的用户语言是否足够清楚，尤其是“每个 new-repo-N 独立决定名称、可见性、初始化和 main 保护”的资源级模型。
5. 人工模式将 Token / Grants 合并为一个导航项。
6. Dashboard 指标卡是否足够精简，是否需要增加“最近拒绝/最近 reauth”。
7. 本地交互原型的联动粒度是否足以表达真实交互；哪些状态仍需补成独立页面。
8. 多 GitHub account 示例是否足够清楚：Devin 申请跨 `octo`/`acme`，Research Bot 使用 `acme/public-research`。
9. 持久 authorization decision + 短期 token 续签的文案是否足以消除“2 小时后重新审批”的误解。

## 7. 非目标

不实现生产级路由、API、后端集成或持久化；本地 `app.js` 仅用于高保真原型的所见即所得交互验证，不代表 React/Vue/Svelte 或任何正式 WebUI 技术栈已批准；不进入可运行 Demo 阶段；不改变后端 API/schema 或批准新的权限模型。后端实现仍应等待高保真审核结论，避免前后端契约分叉。
