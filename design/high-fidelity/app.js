(function () {
  window.__demoErrors = [];
  window.addEventListener('error', (event) => {
    window.__demoErrors.push(event.message || 'unknown error');
  });
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const text = (el) => (el && el.textContent ? el.textContent : '').trim();
  const isDeniedValue = (value) => value === '拒绝' || value === '禁止';
  const escapeHtml = (value) => String(value).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const BRANCH_STORAGE_KEY = 'gtbDemoBranchRules';
  const BOOTSTRAP_STORAGE_KEY = 'gtbDemoBootstrapConfig';
  const CREDENTIAL_SETUP_KEY = 'gtbDemoCredentialSetup';
  const ADMIN_SESSION_KEY = 'gtbDemoAdminSession';
  const ADMIN_HASH_KEY = 'gtbDemoAdminPasswordHash';

  function authStorageGet(key) {
    try {
      const value = localStorage.getItem(key);
      if (value !== null) return value;
    } catch (_) { /* localStorage can be unavailable for file:// previews */ }
    try { return sessionStorage.getItem(key); } catch (_) { return null; }
  }

  function authStorageSet(key, value) {
    let stored = false;
    try {
      localStorage.setItem(key, value);
      stored = true;
    } catch (_) { /* localStorage can be unavailable for file:// previews */ }
    if (stored) {
      try { sessionStorage.removeItem(key); } catch (_) { /* best-effort migration */ }
      return;
    }
    try { sessionStorage.setItem(key, value); } catch (_) { /* demo login state can still be reset manually */ }
  }

  function authStorageRemove(key) {
    try { localStorage.removeItem(key); } catch (_) { /* best effort */ }
    try { sessionStorage.removeItem(key); } catch (_) { /* best effort */ }
  }

  const REPO_CAP_STORAGE_KEY = 'gtbDemoRepoCapabilities';
  const REPO_ACCOUNTS = { 'repo-a': 'octo', 'repo-b': 'acme', 'repo-c': 'octo' };
  function repoDisplay(repoName) { return `${REPO_ACCOUNTS[repoName] || 'octo'}/${repoName}`; }
  const REPO_CAP_DEFAULTS = {
    'repo-a': {
      decision: '批准并使用自定义子集',
      read: '允许',
      createBranch: '按分支黑白名单限制',
      write: '按分支黑白名单限制',
      deleteBranch: '按分支规则和删除条件限制',
      mainProtection: '允许加强到批准模板',
      pr: '允许',
      prLimit: '3',
      merge: '禁止',
      issues: '只读/评论',
      saved: true
    },
    'repo-b': {
      decision: '拒绝',
      read: '拒绝',
      createBranch: '拒绝',
      write: '拒绝',
      deleteBranch: '拒绝',
      mainProtection: '拒绝',
      pr: '拒绝',
      prLimit: '1',
      merge: '禁止',
      issues: '拒绝',
      saved: true
    },
    'repo-c': {
      decision: '批准并使用自定义子集',
      read: '允许',
      createBranch: '拒绝',
      write: '按分支黑白名单限制',
      deleteBranch: '拒绝',
      mainProtection: '拒绝',
      pr: '允许',
      prLimit: '1',
      merge: '仅 CI 绿；无 CI 禁止',
      issues: '拒绝',
      saved: true
    }
  };
  const REPO_CAP_REQUESTS = {
    'repo-a': {
      reason: '继续已有功能迭代：读取仓库、推送 agent/* 分支并打开 PR；如获授权，仅清理符合条件的短期分支。',
      use: 'clone/pull 仓库，推送 agent/*，创建或更新 PR；不请求直接写 main。',
      necessity: '只读无法完成分支迭代；删除分支只用于清理已完成实验，不是核心路径。',
      boundary: '不直接写 main/release，不 force push，不删除受保护分支，不关闭他人 issue。'
    },
    'repo-b': {
      reason: '顺带申请以便可能批量迁移，但没有给出具体任务或时间窗口。',
      use: '描述模糊，只说“可能需要读写”。',
      necessity: '必要性不足：没有说明为什么不能用 repo-a/repo-c 或只读权限完成。',
      boundary: '没有明确边界；这正是默认拒绝它的原因。'
    },
    'repo-c': {
      reason: '做一次受限实验集成验证，只需要一个实验分支和一个 PR。',
      use: '读取仓库，推送 agent/exp-*，创建一个 PR；只有 CI 绿时才可能自动 merge。',
      necessity: '需要写实验分支和 PR；不需要删除分支，也不需要 issues 写权限。',
      boundary: '最多一个活跃实验分支；无 CI 不 merge；不使用 issues；不删除任何分支。'
    }
  };

  function cloneRepoCapDefaults() {
    return JSON.parse(JSON.stringify(REPO_CAP_DEFAULTS));
  }

  function loadRepoCapStates() {
    const base = cloneRepoCapDefaults();
    try {
      const stored = JSON.parse(sessionStorage.getItem(REPO_CAP_STORAGE_KEY) || '{}');
      Object.keys(base).forEach((repoName) => {
        if (stored[repoName]) base[repoName] = Object.assign(base[repoName], stored[repoName]);
      });
    } catch (_) { /* invalid demo state is ignored */ }
    return base;
  }

  function persistRepoCapState(repoName, caps) {
    caps.saved = true;
    try {
      const stored = JSON.parse(sessionStorage.getItem(REPO_CAP_STORAGE_KEY) || '{}');
      stored[repoName] = Object.assign({}, caps, { saved: true });
      sessionStorage.setItem(REPO_CAP_STORAGE_KEY, JSON.stringify(stored));
    } catch (_) { /* local demo can continue without session storage */ }
  }

  function validateRepoCapState(caps) {
    const errors = [];
    if (!caps || caps.decision.includes('拒绝')) return errors;
    if (caps.pr === '允许') {
      const value = Number(caps.prLimit);
      if (!Number.isInteger(value) || value < 1) errors.push('打开 PR 数量上限必须是大于等于 1 的整数');
    }
    if (caps.write === '拒绝' && caps.createBranch !== '拒绝') errors.push('写入分支被拒绝时，创建远端分支也必须拒绝');
    return errors;
  }

  function shortCapValue(value) {
    if (value.includes('所有分支')) return '所有分支（高风险）';
    if (value.includes('删除条件')) return '规则+条件受限';
    if (value.includes('黑白名单')) return '规则受限';
    return value;
  }

  function summarizeRepoCaps(caps) {
    if (!caps || caps.decision.includes('拒绝')) return '无能力，不创建授权';
    const pr = caps.pr === '允许' ? `PR≤${caps.prLimit}` : 'PR拒绝';
    const protection = caps.mainProtection && caps.mainProtection.includes('允许') ? '允许加强' : '拒绝';
    return `建支：${shortCapValue(caps.createBranch)}；写：${shortCapValue(caps.write)}；删：${shortCapValue(caps.deleteBranch)}；main保护：${protection}；${pr}；merge：${caps.merge}`;
  }

  function repoDecisionMeta(caps) {
    if (!caps || caps.decision.includes('拒绝')) return { label: '拒绝', kind: 'danger' };
    if (caps.decision.includes('按申请上限')) return { label: '按申请上限', kind: 'danger' };
    return { label: '自定义子集', kind: 'warn' };
  }

  const BOOTSTRAP_DEFAULTS = {
    resourceId: 'new-repo-1',
    name: 'agent-exp-new-project',
    visibility: '私有',
    publicConfirmed: false,
    createDecision: '拒绝',
    initializeDecision: '拒绝',
    protectDecision: '拒绝'
  };

  function loadBootstrapConfig() {
    const config = Object.assign({}, BOOTSTRAP_DEFAULTS);
    try {
      const stored = JSON.parse(sessionStorage.getItem(BOOTSTRAP_STORAGE_KEY) || 'null');
      if (stored) Object.assign(config, stored);
    } catch (_) { /* invalid demo state is ignored */ }
    return config;
  }

  function bootstrapVisibility(config) {
    if (config.visibility !== '公开') return '私有';
    return config.publicConfirmed ? '公开（已显式确认）' : '公开（未确认）';
  }

  function summarizeBootstrapConfig(config) {
    const createDenied = config.createDecision && config.createDecision.includes('拒绝');
    const create = createDenied ? '拒绝创建' : '允许创建';
    const protect = createDenied ? '不适用' : (config.protectDecision && config.protectDecision.includes('拒绝') ? '拒绝' : '允许加强');
    return `${config.name || '(未命名)'}；${bootstrapVisibility(config)}；创建：${create}；main保护：${protect}`;
  }

  function updateNewRepoResourceDisplays() {
    const config = loadBootstrapConfig();
    const createDenied = config.createDecision && config.createDecision.includes('拒绝');
    const create = createDenied ? '拒绝' : '允许';
    const protect = createDenied ? '不适用' : (config.protectDecision && config.protectDecision.includes('拒绝') ? '拒绝' : '允许加强到批准模板');
    $$('[data-new-repo-resource]').forEach((row) => {
      const name = row.querySelector('[data-new-repo-name]');
      const visibility = row.querySelector('[data-new-repo-visibility]');
      const createCell = row.querySelector('[data-new-repo-create]');
      const protectCell = row.querySelector('[data-new-repo-protect]');
      if (name) name.textContent = config.name || '(未命名)';
      if (visibility) visibility.textContent = bootstrapVisibility(config);
      if (createCell) createCell.textContent = create;
      if (protectCell) protectCell.textContent = protect;
    });
    const overview = document.querySelector('[data-bootstrap-overview]');
    if (overview) overview.textContent = summarizeBootstrapConfig(config);
  }

  function rowByLabel(root, label) {
    return $$('tr', root).find((tr) => text(tr.cells && tr.cells[0]).includes(label));
  }

  function noteInCell(cell, key) {
    if (!cell) return { textContent: '', className: '' };
    let note = cell.querySelector(`[data-note="${key}"]`);
    if (!note) {
      note = document.createElement('div');
      note.dataset.note = key;
      note.className = 'field-note muted small';
      cell.appendChild(note);
    }
    return note;
  }

  function setControlsDisabled(root, disabled, except) {
    $$('select,input,button', root).forEach((el) => {
      if (el !== except) el.disabled = disabled;
    });
  }

  function findOverviewCell(repo) {
    const row = $$('tr').find((tr) => text(tr.cells && tr.cells[0]) === `${repoDisplay(repo)}`);
    if (!row || !row.cells[2]) return null;
    row.cells[2].dataset.summary = repo;
    return row.cells[2];
  }

  function capabilityRows(section) {
    const labels = ['读取仓库内容', '写入分支', '删除分支', '创建/更新 Pull Request', 'Merge Pull Request', 'Issues'];
    const rows = {};
    labels.forEach((label) => {
      const row = rowByLabel(section, label);
      if (row) rows[label] = row;
    });
    return rows;
  }

  function validatePositiveInt(input, note, label) {
    const value = Number(input.value);
    if (!Number.isInteger(value) || value < 1) {
      input.classList.add('invalid');
      note.textContent = `${label}必须是大于等于 1 的整数。`;
      note.className = 'field-note danger-text small';
      return false;
    }
    input.classList.remove('invalid');
    if (value > 10) {
      note.textContent = `${label}为 ${value}，属于较高风险放大，需要额外确认。`;
      note.className = 'field-note warn-text small';
    } else {
      note.textContent = `${label}为 ${value}。需要更多时可调整，但会扩大 agent 并发影响面。`;
      note.className = 'field-note muted small';
    }
    return true;
  }

  function initPartialApproval() {
    if (!location.pathname.endsWith('partial-approval.html')) return;
    const repos = ['repo-a', 'repo-b', 'repo-c'];

    function renderRepoOverview() {
      const states = loadRepoCapStates();
      repos.forEach((repoName) => {
        const row = document.querySelector(`[data-repo-overview="${repoName}"]`);
        if (!row) return;
        const caps = states[repoName];
        const meta = repoDecisionMeta(caps);
        const chip = row.querySelector('[data-repo-decision]');
        const summary = row.querySelector('[data-repo-summary]');
        if (chip) {
          chip.textContent = meta.label;
          chip.className = `chip ${meta.kind}`;
        }
        if (summary) summary.textContent = summarizeRepoCaps(caps);
      });
    }

    function applySavedSubconfigs() {
      updateNewRepoResourceDisplays();
    }

    renderRepoOverview();
    applySavedSubconfigs();

    const confirm = $$('a.btn').find((a) => text(a).includes('确认仓库资源授权'));
    const confirmed = document.getElementById('confirmed');
    if (confirm && confirmed) {
      confirm.addEventListener('click', (event) => {
        event.preventDefault();
        const states = loadRepoCapStates();
        const invalid = repos.filter((repoName) => validateRepoCapState(states[repoName]).length);
        confirmed.style.display = 'block';
        if (invalid.length) {
          confirmed.classList.add('danger-note');
          confirmed.textContent = `不能确认：${invalid.join('、')} 的仓库能力配置无效。请先进入仓库能力子配置页修正。`;
          return;
        }
        confirmed.classList.remove('danger-note');
        const bootstrap = loadBootstrapConfig();
        confirmed.textContent = `确认结果预览：repo-a（${summarizeRepoCaps(states['repo-a'])}）；repo-b（${summarizeRepoCaps(states['repo-b'])}）；repo-c（${summarizeRepoCaps(states['repo-c'])}）；new-repo-1（${summarizeBootstrapConfig(bootstrap)}）。各仓库分支规则约束与待创建仓库资源细节也会作为同一次决定记录；本原型只更新浏览器内状态，不持久化。`;
      });
    }

    const rejectAll = $$('a.btn').find((a) => text(a).includes('全部拒绝'));
    const rejectNote = document.getElementById('reject-all');
    if (rejectAll && rejectNote) {
      rejectAll.addEventListener('click', (event) => {
        event.preventDefault();
        const states = loadRepoCapStates();
        repos.forEach((repoName) => {
          Object.assign(states[repoName], {
            decision: '拒绝',
            read: '拒绝',
            createBranch: '拒绝',
            write: '拒绝',
            deleteBranch: '拒绝',
            mainProtection: '拒绝',
            pr: '拒绝',
            merge: '禁止',
            issues: '拒绝'
          });
          persistRepoCapState(repoName, states[repoName]);
        });
        const bootstrap = loadBootstrapConfig();
        Object.assign(bootstrap, { createDecision: '拒绝', initializeDecision: '拒绝', protectDecision: '拒绝' });
        try { sessionStorage.setItem(BOOTSTRAP_STORAGE_KEY, JSON.stringify(bootstrap)); } catch (_) { /* demo can continue without session storage */ }
        updateNewRepoResourceDisplays();
        renderRepoOverview();
        rejectNote.style.display = 'block';
        rejectNote.classList.add('danger-note');
        rejectNote.textContent = '已在浏览器内 demo 将全部仓库和 new-repo-1 创建决定设为拒绝；本状态未持久化。';
      });
    }
  }

  function initRepoCapabilities() {
    if (!location.pathname.endsWith('repo-capabilities.html')) return;
    const editor = document.getElementById('repo-capability-editor');
    const tabs = document.querySelector('[data-repo-tabs]');
    if (!editor || !tabs) return;
    const repos = ['repo-a', 'repo-b', 'repo-c'];
    const state = loadRepoCapStates();
    let current = new URLSearchParams(location.search).get('repo') || 'repo-a';
    if (!repos.includes(current)) current = 'repo-a';
    const upperBounds = {
      read: '允许',
      createBranch: '所有分支',
      write: '所有分支',
      deleteBranch: '所有分支',
      mainProtection: '允许加强到批准模板',
      pr: '允许',
      prLimit: '10',
      merge: '直接允许',
      issues: '读写'
    };

    function optionTags(values, selected) {
      return values.map((value) => `<option ${value === selected ? 'selected' : ''}>${escapeHtml(value)}</option>`).join('');
    }

    function renderTabs() {
      tabs.innerHTML = repos.map((repoName) => {
        const caps = state[repoName];
        const meta = repoDecisionMeta(caps);
        const active = repoName === current;
        return `<button class="btn ${active ? 'primary' : ''}" type="button" data-repo-tab="${repoName}">${repoDisplay(repoName)} · ${meta.label}${caps.saved ? '' : ' · 未保存'}</button>`;
      }).join('') + '<button class="btn danger" type="button" data-new-repo-jump>octo/new-repo-1 · 待创建资源</button>';
    }

    function updateValidationNote() {
      const caps = state[current];
      const note = editor.querySelector('[data-validation-note]');
      if (!note) return;
      const errors = validateRepoCapState(caps);
      const prInput = editor.querySelector('[data-cap-field="prLimit"]');
      if (prInput) prInput.classList.toggle('invalid', errors.length > 0);
      note.textContent = errors.length ? errors.join('；') : '当前仓库配置可保存；保存只写入浏览器内 demo 状态。';
      note.className = errors.length ? 'field-note danger-text small' : 'field-note muted small';
    }

    function updateMergeGate() {
      const ci = editor.querySelector('[data-ci-state]');
      const result = editor.querySelector('[data-merge-gate-result]');
      if (!ci || !result) return;
      const caps = state[current];
      let allowed = false;
      let reason = '';
      if (caps.decision.includes('拒绝')) reason = '仓库整体被拒绝，不创建授权。';
      else if (caps.merge === '禁止') reason = 'merge 能力已被禁止。';
      else if (caps.merge.includes('直接')) {
        allowed = true;
        reason = '直接允许不经过 CI-green gate；这是高风险扩大。';
      } else if (ci.value === 'CI 绿') {
        allowed = true;
        reason = 'CI 绿，允许 agent 自动 merge。';
      } else {
        reason = `${ci.value}，不允许 agent 自动 merge。`;
      }
      result.className = allowed ? 'banner info' : 'banner danger';
      result.textContent = `${allowed ? '允许' : '拒绝'}：${reason}`;
    }

    function renderEditor() {
      const caps = state[current];
      const req = REPO_CAP_REQUESTS[current];
      const meta = repoDecisionMeta(caps);
      const rejected = caps.decision.includes('拒绝');
      const disabled = rejected ? 'disabled' : '';
      const prDisabled = rejected || caps.pr === '拒绝' ? 'disabled' : '';
      const createBranchDisabled = rejected || caps.write === '拒绝' ? 'disabled' : '';
      const upperWarning = caps.decision.includes('按申请上限') && !rejected
        ? '<div class="banner danger" style="margin-top:12px">按申请上限批准会把各项能力扩大到 agent 申请的上限；旧约束确认失效，必须逐项重新确认。</div>'
        : '';
      editor.innerHTML = `<section class="card emph" data-current-repo="${current}">
        <div class="between"><h2>${repoDisplay(current)}</h2><span class="chip ${meta.kind}">${meta.label}</span></div>
        <h3>agent 申请说明（未验证）</h3>
        <table class="table"><tr><td>申请理由</td><td>${escapeHtml(req.reason)}</td></tr><tr><td>准备如何使用</td><td>${escapeHtml(req.use)}</td></tr><tr><td>必要性</td><td>${escapeHtml(req.necessity)}</td></tr><tr><td>边界情况</td><td>${escapeHtml(req.boundary)}</td></tr></table>
        <div class="banner info" style="margin-top:12px">这些说明只用于帮助判断，不是安全事实。最终仍以下面的能力矩阵和约束为准。</div>
        ${upperWarning}
        <table class="table" style="margin-top:12px"><tr><td>仓库决定</td><td><select data-cap-field="decision">${optionTags(['批准并使用自定义子集', '按申请上限批准', '拒绝'], caps.decision)}</select></td></tr></table>
        <h3 style="margin-top:14px">能力矩阵</h3>
        <table class="table"><tr><th>能力</th><th>申请上限</th><th>最终授权</th><th>约束</th></tr>
          <tr><td>读取仓库内容</td><td>允许</td><td><select data-cap-field="read" ${disabled}>${optionTags(['允许', '拒绝'], caps.read)}</select></td><td>全部内容；拒绝读取时其他能力无意义。</td></tr>
          <tr><td>创建远端分支</td><td>所有分支</td><td><select data-cap-field="createBranch" ${createBranchDisabled}>${optionTags(['按分支黑白名单限制', '所有分支', '拒绝'], caps.createBranch)}</select></td><td>独立控制 git push 创建新远端分支；拒绝时仍可在“写入分支”允许的前提下更新已存在分支。分支名范围由黑白名单控制。</td></tr>
          <tr><td>写入/更新分支</td><td>所有分支</td><td><select data-cap-field="write" ${disabled}>${optionTags(['按分支黑白名单限制', '所有分支', '拒绝'], caps.write)}</select></td><td>只允许更新已存在分支或配合创建分支能力使用；默认拒绝，黑名单优先。<br><a href="branch-rules.html?repo=${current}">编辑 ${current} 写入规则</a></td></tr>
          <tr><td>删除分支</td><td>所有分支</td><td><select data-cap-field="deleteBranch" ${disabled}>${optionTags(['按分支规则和删除条件限制', '所有分支', '拒绝'], caps.deleteBranch)}</select></td><td>分支名黑白名单只决定候选；merged、未更新天数和每日次数在分支规则页独立调整；若细节页开关与本能力决定不一致，以更严格拒绝为准。<br><a href="branch-rules.html?repo=${current}">编辑 ${current} 删除规则与条件</a></td></tr>
          <tr><td>创建/更新 Pull Request</td><td>允许</td><td><select data-cap-field="pr" ${disabled}>${optionTags(['允许', '拒绝'], caps.pr)}</select></td><td><input class="input small" style="width:70px;display:inline-block" data-cap-field="prLimit" value="${escapeHtml(caps.prLimit)}" ${prDisabled}> 个打开 PR；可按需要调整，过高数量需额外确认<div data-validation-note class="field-note muted small"></div></td></tr>
          <tr><td>Merge Pull Request</td><td>直接 merge</td><td><select data-cap-field="merge" ${disabled}>${optionTags(['直接允许', '仅 CI 绿；无 CI 禁止', '禁止'], caps.merge)}</select></td><td>broker 只执行 CI-green gate；不保证 CI 或 review 质量。</td></tr>
          <tr><td>main 保护操作</td><td>允许设置/加强保护</td><td><select data-cap-field="mainProtection" ${disabled}>${optionTags(['允许加强到批准模板', '拒绝'], caps.mainProtection)}</select></td><td>这是该仓库自己的高风险操作，不是 agent-wide 开关。系统必须先读取当前保护状态；只能加强到批准模板（禁止直接 push main、只能 PR），不得弱化、解除或绕过现有保护。</td></tr>
          <tr><td>Issues</td><td>读写</td><td><select data-cap-field="issues" ${disabled}>${optionTags(['读写', '只读/评论', '拒绝'], caps.issues)}</select></td><td>不可关闭他人 issue；不需要时应拒绝。</td></tr>
        </table>
        <div class="card" style="margin-top:14px" data-demo-harness="merge CI 外部状态注入（真实产品里 CI 状态由 GitHub/CI 查询得出，用户不能选择）"><h3>merge CI-green gate 实时模拟</h3><div class="grid cols2"><div><label class="muted small">CI 状态</label><select data-ci-state><option selected>CI 绿</option><option>没有 CI</option><option>CI 非绿</option><option>CI 状态查询失败</option></select></div><div><label class="muted small">模拟结果</label><div data-merge-gate-result class="banner info">等待计算</div></div></div></div>
        <div class="row wrap" style="margin-top:14px"><button class="btn primary" type="button" data-repo-action="save-current">保存当前仓库</button><button class="btn" type="button" data-repo-action="save-all">保存全部并返回权限配置</button><a class="btn ghost" href="partial-approval.html#repository-capabilities">放弃更改并返回</a><span class="${caps.saved ? 'muted' : 'warn-text'} small">${caps.saved ? '已保存到浏览器内 demo 状态。' : '有未保存修改。'}</span></div>
      </section>`;
      updateValidationNote();
      updateMergeGate();
    }

    function renderAll() {
      renderTabs();
      renderEditor();
    }

    function saveCurrent() {
      const caps = state[current];
      const errors = validateRepoCapState(caps);
      if (errors.length) {
        updateValidationNote();
        showTarget('repo-cap-save-error', `不能保存 ${current}：${errors.join('；')}`, true);
        return false;
      }
      persistRepoCapState(current, caps);
      const errorBox = document.getElementById('repo-cap-save-error');
      if (errorBox) errorBox.style.display = 'none';
      renderAll();
      return true;
    }

    function saveAllAndReturn() {
      const invalid = repos.filter((repoName) => validateRepoCapState(state[repoName]).length);
      if (invalid.length) {
        current = invalid[0];
        history.replaceState(null, '', `repo-capabilities.html?repo=${current}`);
        renderAll();
        showTarget('repo-cap-save-error', `不能保存并返回：${invalid.join('、')} 的配置无效。`, true);
        return;
      }
      repos.forEach((repoName) => persistRepoCapState(repoName, state[repoName]));
      window.location.href = 'partial-approval.html#repository-capabilities';
    }

    tabs.addEventListener('click', (event) => {
      const jump = event.target.closest('[data-new-repo-jump]');
      if (jump) {
        document.getElementById('new-repository-resources')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      const btn = event.target.closest('[data-repo-tab]');
      if (!btn) return;
      current = btn.dataset.repoTab;
      history.replaceState(null, '', `repo-capabilities.html?repo=${current}`);
      renderAll();
    });

    editor.addEventListener('input', (event) => {
      const el = event.target;
      const field = el.dataset ? el.dataset.capField : '';
      if (!field) return;
      state[current][field] = el.value;
      if (field === 'write' && el.value === '拒绝') state[current].createBranch = '拒绝';
      state[current].saved = false;
      if (field !== 'decision' && state[current].decision.includes('按申请上限')) state[current].decision = '批准并使用自定义子集';
      updateValidationNote();
      renderTabs();
    });

    editor.addEventListener('change', (event) => {
      const el = event.target;
      if (el.matches('[data-ci-state]')) {
        updateMergeGate();
        return;
      }
      const field = el.dataset ? el.dataset.capField : '';
      if (!field) return;
      state[current][field] = el.value;
      if (field === 'write' && el.value === '拒绝') state[current].createBranch = '拒绝';
      state[current].saved = false;
      if (field === 'decision' && el.value.includes('按申请上限')) Object.assign(state[current], upperBounds);
      if (field !== 'decision' && state[current].decision.includes('按申请上限')) state[current].decision = '批准并使用自定义子集';
      renderAll();
    });

    document.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-repo-action]');
      if (!btn) return;
      event.preventDefault();
      if (btn.dataset.repoAction === 'save-current') saveCurrent();
      if (btn.dataset.repoAction === 'save-all') saveAllAndReturn();
    });

    renderAll();
    updateNewRepoResourceDisplays();
  }

  function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function globToRegex(pattern) {
    return new RegExp('^' + pattern.split('*').map(escapeRegExp).join('.*') + '$');
  }

  function initBranchRules() {
    if (!location.pathname.endsWith('branch-rules.html')) return;
    const root = document.getElementById('branch-rule-editors');
    if (!root) return;

    const initialState = {
      'repo-a': {
        denied: false,
        deleteEnabled: true,
        writeAllow: [{ pattern: 'agent/*', enabled: true }],
        writeDeny: [{ pattern: 'main', enabled: true }, { pattern: 'release/*', enabled: true }],
        deleteAllow: [{ pattern: 'agent/*', enabled: true }],
        deleteDeny: [{ pattern: 'main', enabled: true }, { pattern: 'release/*', enabled: true }, { pattern: 'protected/*', enabled: true }],
        mergeRule: '仅允许已合并',
        ageRule: '至少 N 天未更新',
        ageDays: '7',
        conditionMode: '满足任一',
        rateLimitEnabled: true,
        rateLimitCount: '5',
        test: 'agent/fix-1',
        testMerged: '已合并',
        testAge: '8',
        testUsedToday: '0',
        saved: false
      },
      'repo-c': {
        denied: false,
        deleteEnabled: false,
        writeAllow: [{ pattern: 'agent/exp-*', enabled: true }],
        writeDeny: [{ pattern: 'main', enabled: true }],
        deleteAllow: [],
        deleteDeny: [{ pattern: 'main', enabled: true }, { pattern: 'release/*', enabled: true }, { pattern: 'protected/*', enabled: true }],
        mergeRule: '仅允许已合并',
        ageRule: '至少 N 天未更新',
        ageDays: '7',
        conditionMode: '满足任一',
        rateLimitEnabled: true,
        rateLimitCount: '1',
        test: 'agent/exp-demo',
        testMerged: '已合并',
        testAge: '8',
        testUsedToday: '0',
        saved: false
      },
      'repo-b': {
        deleteEnabled: false,
        writeAllow: [],
        writeDeny: [{ pattern: 'main', enabled: true }, { pattern: 'release/*', enabled: true }],
        deleteAllow: [],
        deleteDeny: [{ pattern: 'main', enabled: true }, { pattern: 'release/*', enabled: true }, { pattern: 'protected/*', enabled: true }],
        mergeRule: '不限制合并状态',
        ageRule: '不限制更新时间',
        ageDays: '7',
        conditionMode: '满足任一',
        rateLimitEnabled: false,
        rateLimitCount: '1',
        test: 'agent/exp-demo',
        testMerged: '已合并',
        testAge: '0',
        testUsedToday: '0',
        saved: false
      }
    };

    function freshState() {
      const base = JSON.parse(JSON.stringify(initialState));
      try {
        const stored = JSON.parse(sessionStorage.getItem(BRANCH_STORAGE_KEY) || '{}');
        ['repo-a', 'repo-b', 'repo-c'].forEach((repoName) => {
          if (stored[repoName]) base[repoName] = Object.assign(base[repoName], stored[repoName]);
        });
      } catch (_) { /* invalid demo state is ignored */ }
      return base;
    }
    const state = freshState();
    const repos = ['repo-a', 'repo-b', 'repo-c'];
    const queryRepo = new URLSearchParams(location.search).get('repo');
    const hashMatch = location.hash.match(/^#(repo-[abc])-rules$/);
    const requestedRepo = queryRepo || (hashMatch ? hashMatch[1] : 'repo-a');
    const current = repos.includes(requestedRepo) ? requestedRepo : 'repo-a';

    function repoDenied(repoName) {
      const caps = loadRepoCapStates()[repoName] || {};
      return String(caps.decision || '').includes('拒绝');
    }

    function updateBranchContext() {
      const context = document.querySelector('[data-branch-context]');
      if (context) {
        context.textContent = `当前仓库：${repoDisplay(current)}。本页只加载这个仓库的分支规则编辑器，不包含其他仓库的规则内容；要配置其他仓库，请返回对应仓库的能力子配置页进入。`;
      }
      const cancel = document.querySelector('[data-branch-cancel]');
      if (cancel) cancel.href = `repo-capabilities.html?repo=${current}`;
      const saveReturnButton = document.querySelector('[data-branch-save-return]');
      if (saveReturnButton) saveReturnButton.textContent = repoDenied(current) ? `返回 ${current} 仓库能力` : `保存 ${current} 规则并返回仓库能力`;
      const heading = document.querySelector('.pagehead h1');
      if (heading) heading.textContent = `${repoDisplay(current)} 分支黑白名单`;
      document.title = `${repoDisplay(current)} 分支规则 — GH Token Broker`;
    }

    function persistBranchState(repoName) {
      try {
        const stored = JSON.parse(sessionStorage.getItem(BRANCH_STORAGE_KEY) || '{}');
        stored[repoName] = state[repoName];
        sessionStorage.setItem(BRANCH_STORAGE_KEY, JSON.stringify(stored));
      } catch (_) { /* local demo can continue without session storage */ }
    }

    function optionTags(values, selected) {
      return values.map((value) => `<option ${value === selected ? 'selected' : ''}>${escapeHtml(value)}</option>`).join('');
    }

    function positiveInt(value) {
      return /^\d+$/.test(String(value)) && Number(value) >= 1;
    }

    function nonNegativeInt(value) {
      return /^\d+$/.test(String(value)) && Number(value) >= 0;
    }

    function patternValidity(pattern) {
      if (!pattern.trim()) return 'empty';
      if (pattern.trim() === '*' || pattern.includes('**')) return 'too-broad';
      return 'ok';
    }

    function activeRules(rules) {
      return rules.filter((rule) => rule.enabled && patternValidity(rule.pattern) === 'ok');
    }

    function decideWrite(ref, repo) {
      if (activeRules(repo.writeDeny).some((rule) => globToRegex(rule.pattern.trim()).test(ref))) return 'deny-blacklist';
      if (activeRules(repo.writeAllow).some((rule) => globToRegex(rule.pattern.trim()).test(ref))) return 'allow';
      return 'deny-default';
    }

    function activeConditionResults(repo) {
      const results = [];
      if (repo.mergeRule === '仅允许已合并') results.push(repo.testMerged === '已合并');
      if (repo.mergeRule === '仅允许未合并（高风险）') results.push(repo.testMerged !== '已合并');
      if (repo.ageRule === '至少 N 天未更新') results.push(Number(repo.testAge) >= Number(repo.ageDays));
      if (repo.ageRule === '最近 N 天内有更新（高风险）') results.push(Number(repo.testAge) <= Number(repo.ageDays));
      return results;
    }

    function decideDelete(ref, repo) {
      if (!repo.deleteEnabled) return 'capability-off';
      if (activeRules(repo.deleteDeny).some((rule) => globToRegex(rule.pattern.trim()).test(ref))) return 'deny-blacklist';
      if (!activeRules(repo.deleteAllow).some((rule) => globToRegex(rule.pattern.trim()).test(ref))) return 'deny-default';
      const results = activeConditionResults(repo);
      const conditionPass = results.length === 0 || (repo.conditionMode === '满足任一' ? results.some(Boolean) : results.every(Boolean));
      if (!conditionPass) return 'deny-condition';
      if (repo.rateLimitEnabled && Number(repo.testUsedToday) >= Number(repo.rateLimitCount)) return 'deny-rate';
      return 'allow-now';
    }

    function validationErrors(repo) {
      const errors = [];
      const keys = [['writeAllow', '写入白名单'], ['writeDeny', '写入黑名单']];
      if (repo.deleteEnabled) keys.push(['deleteAllow', '删除白名单'], ['deleteDeny', '删除黑名单']);
      keys.forEach(([key, label]) => {
        repo[key].forEach((rule) => {
          if (patternValidity(rule.pattern) !== 'ok') errors.push(`${label}: ${rule.pattern || '(空)'}`);
        });
      });
      if (repo.deleteEnabled) {
        if (repo.ageRule !== '不限制更新时间' && !positiveInt(repo.ageDays)) errors.push('未更新天数必须是大于等于 1 的整数');
        if (repo.rateLimitEnabled && !positiveInt(repo.rateLimitCount)) errors.push('每日删除次数必须是大于等于 1 的整数');
        if (!nonNegativeInt(repo.testAge)) errors.push('测试分支未更新天数必须是非负整数');
        if (!nonNegativeInt(repo.testUsedToday)) errors.push('当日已删除次数必须是非负整数');
      }
      return errors;
    }

    function chipFor(result) {
      if (result === 'allow') return '<span class="chip ok">允许写入</span>';
      if (result === 'allow-now') return '<span class="chip ok">当前模拟允许删除</span>';
      if (result === 'deny-condition') return '<span class="chip warn">候选命中，但删除条件不满足</span>';
      if (result === 'deny-rate') return '<span class="chip warn">候选命中，但达到每日次数上限</span>';
      if (result === 'deny-blacklist') return '<span class="chip danger">黑名单拒绝</span>';
      if (result === 'capability-off') return '<span class="chip danger">删除能力关闭</span>';
      return '<span class="chip danger">默认拒绝</span>';
    }

    function describeConditions(repo) {
      const parts = [];
      if (repo.mergeRule !== '不限制合并状态') parts.push(repo.mergeRule);
      if (repo.ageRule !== '不限制更新时间') parts.push(repo.ageRule.replace('N', repo.ageDays));
      const condition = parts.length ? `${parts.join('、')}；组合：${repo.conditionMode}` : 'merged/更新时间不额外限制';
      const rate = repo.rateLimitEnabled ? `每天最多 ${repo.rateLimitCount} 次` : '不限次数（高风险）';
      return `${condition}；频率：${rate}`;
    }

    function ruleRows(repoName, kind, type) {
      const key = `${kind}${type === 'allow' ? 'Allow' : 'Deny'}`;
      return state[repoName][key].map((rule, index) => `<tr>
        <td>${type === 'allow' ? '白名单' : '黑名单'}</td>
        <td><input class="input small" value="${escapeHtml(rule.pattern)}" data-repo="${repoName}" data-key="${key}" data-index="${index}" data-field="pattern" placeholder="例如 agent/*"></td>
        <td><select data-repo="${repoName}" data-key="${key}" data-index="${index}" data-field="enabled"><option ${rule.enabled ? 'selected' : ''}>启用</option><option ${rule.enabled ? '' : 'selected'}>禁用</option></select></td>
        <td><button class="btn ghost smallbtn" type="button" data-action="remove-rule" data-repo="${repoName}" data-key="${key}" data-index="${index}">删除</button></td>
      </tr>`).join('');
    }

    function renderPreview(repoName) {
      const repo = state[repoName];
      const section = root.querySelector(`[data-repo-rules="${repoName}"]`);
      if (!section || repoName !== current || repoDenied(repoName)) return;
      const refs = ['main', 'agent/fix-1', 'agent/main', 'release/1.0', 'docs/readme'];
      if (repo.test.trim() && !refs.includes(repo.test.trim())) refs.push(repo.test.trim());
      const rows = refs.map((ref) => `<tr><td>${escapeHtml(ref)}</td><td>${chipFor(decideWrite(ref, repo))}</td><td>${chipFor(decideDelete(ref, repo))}</td></tr>`).join('');
      const errors = validationErrors(repo);
      const condText = describeConditions(repo);
      const testText = `测试分支状态：${repo.testMerged}、${escapeHtml(repo.testAge)} 天未更新、今天已删除 ${escapeHtml(repo.testUsedToday)} 次`;
      const preview = section.querySelector('[data-preview]');
      preview.innerHTML = `<table class="table"><tr><th>分支</th><th>写入</th><th>删除</th></tr>${rows}</table>
        <div class="${errors.length ? 'target-note danger-note' : 'target-note'}" style="display:block">${errors.length ? `存在非法或过宽 pattern/条件：${errors.map(escapeHtml).join('、')}。保存会被阻止。` : `当前规则有效；删除条件：${escapeHtml(condText)}。${escapeHtml(testText)}。`}</div>`;
      const saveStatus = section.querySelector('[data-save-status]');
      saveStatus.textContent = repo.saved ? '已保存到浏览器内 demo 状态；刷新页面会丢失。' : '有未保存修改。';
      saveStatus.className = repo.saved ? 'muted small' : 'warn-text small';
    }

    function renderRepo(repoName) {
      if (repoName !== current) return;
      const repo = state[repoName];
      root.innerHTML = `<section class="card emph" id="${repoName}-rules" data-repo-rules="${repoName}"></section>`;
      const section = root.querySelector(`[data-repo-rules="${repoName}"]`);
      if (!section) return;
      if (repoDenied(repoName)) {
        section.className = 'card is-disabled';
        section.innerHTML = `<div class="between"><h2>${repoDisplay(repoName)}</h2><span class="chip danger">仓库已拒绝</span></div><div class="banner danger">该仓库在当前 application 中被整体拒绝；不创建授权，分支规则不可编辑。若要查看分支规则编辑态，必须先在仓库能力子配置页把该仓库改为批准/自定义子集。</div>`;
        return;
      }
      section.className = 'card emph';
      const caps = loadRepoCapStates()[repoName] || {};
      section.innerHTML = `<div class="between"><h2>${repoDisplay(repoName)}</h2><span class="chip warn">该仓库独立规则</span></div>
        <div class="banner info" style="margin-bottom:12px">能力矩阵上下文：创建远端分支=${escapeHtml(caps.createBranch || '未配置')}；写入/更新=${escapeHtml(caps.write || '未配置')}；删除=${escapeHtml(caps.deleteBranch || '未配置')}；main保护=${escapeHtml(caps.mainProtection || '未配置')}。本页只编辑分支名黑白名单和删除条件，不替代这些仓库级能力开关。</div>
        <div class="grid cols2">
          <div>
            <h3>写入规则：分支名黑白名单</h3>
            <table class="table"><tr><th>类型</th><th>pattern</th><th>状态</th><th>操作</th></tr>${ruleRows(repoName, 'write', 'allow')}${ruleRows(repoName, 'write', 'deny')}</table>
            <div class="row wrap" style="margin-top:8px"><button class="btn" type="button" data-action="add-rule" data-repo="${repoName}" data-key="writeAllow">加写入白名单</button><button class="btn danger" type="button" data-action="add-rule" data-repo="${repoName}" data-key="writeDeny">加写入黑名单</button></div>
            <div class="muted small" style="margin-top:8px">force push：<span class="chip danger">固定禁止</span></div>
          </div>
          <div>
            <h3>删除规则：分支名黑白名单 + 独立条件</h3>
            <div class="row" style="margin-bottom:8px"><span class="muted small">删除能力</span><select style="max-width:180px" data-repo="${repoName}" data-field="deleteEnabled"><option ${repo.deleteEnabled ? 'selected' : ''}>启用</option><option ${repo.deleteEnabled ? '' : 'selected'}>禁用</option></select></div>
            <div data-delete-dependent>
              <table class="table"><tr><th>类型</th><th>pattern</th><th>状态</th><th>操作</th></tr>${ruleRows(repoName, 'delete', 'allow')}${ruleRows(repoName, 'delete', 'deny')}</table>
              <div class="row wrap" style="margin-top:8px"><button class="btn" type="button" data-action="add-rule" data-repo="${repoName}" data-key="deleteAllow">加删除白名单</button><button class="btn danger" type="button" data-action="add-rule" data-repo="${repoName}" data-key="deleteDeny">加删除黑名单</button></div>
              <h4 style="margin-top:12px">独立删除条件</h4>
              <div class="grid cols3">
                <div><label class="muted small">合并状态</label><select data-repo="${repoName}" data-field="mergeRule">${optionTags(['不限制合并状态', '仅允许已合并', '仅允许未合并（高风险）'], repo.mergeRule)}</select></div>
                <div><label class="muted small">更新时间条件</label><select data-repo="${repoName}" data-field="ageRule">${optionTags(['不限制更新时间', '至少 N 天未更新', '最近 N 天内有更新（高风险）'], repo.ageRule)}</select></div>
                <div><label class="muted small">条件组合</label><select data-repo="${repoName}" data-field="conditionMode">${optionTags(['满足任一', '必须同时满足'], repo.conditionMode)}</select></div>
              </div>
              <div class="row wrap" style="margin-top:8px"><span class="muted small">N =</span><input class="input small" style="width:70px" value="${escapeHtml(repo.ageDays)}" data-repo="${repoName}" data-field="ageDays"><span class="muted small">天</span><select style="max-width:190px" data-repo="${repoName}" data-field="rateLimitEnabled"><option ${repo.rateLimitEnabled ? 'selected' : ''}>启用频率上限</option><option ${repo.rateLimitEnabled ? '' : 'selected'}>不限次数（高风险）</option></select><span class="muted small">每天最多</span><input class="input small" style="width:70px" value="${escapeHtml(repo.rateLimitCount)}" data-repo="${repoName}" data-field="rateLimitCount"><span class="muted small">次</span></div>
              <div class="muted small" style="margin-top:8px">merged、更新时间和频率上限是三个独立维度；它们不是分支名 pattern，不能合理套用同一份黑白名单。分支名仍由上方黑白名单控制。</div>
              <h4 style="margin-top:12px">删除结果测试状态</h4>
              <div class="row wrap"><select style="max-width:130px" data-repo="${repoName}" data-field="testMerged">${optionTags(['已合并', '未合并'], repo.testMerged)}</select><input class="input small" style="width:80px" value="${escapeHtml(repo.testAge)}" data-repo="${repoName}" data-field="testAge"><span class="muted small">天未更新；今天已删</span><input class="input small" style="width:70px" value="${escapeHtml(repo.testUsedToday)}" data-repo="${repoName}" data-field="testUsedToday"><span class="muted small">次</span></div>
            </div>
          </div>
        </div>
        <div class="row wrap" style="margin-top:12px"><input class="input" style="max-width:300px" value="${escapeHtml(repo.test)}" placeholder="输入测试分支" data-repo="${repoName}" data-field="test"><button class="btn primary" type="button" data-action="save" data-repo="${repoName}">保存 ${repoName} 规则</button><button class="btn ghost" type="button" data-action="reset" data-repo="${repoName}">重置</button><span data-save-status class="muted small"></span></div>
        <div data-preview style="margin-top:12px"></div>`;
      if (!repo.deleteEnabled) {
        const dependent = section.querySelector('[data-delete-dependent]');
        $$('input,select,button', dependent).forEach((el) => { el.disabled = true; });
      }
      const ageInput = section.querySelector('input[data-field="ageDays"]');
      if (ageInput) ageInput.disabled = !repo.deleteEnabled || repo.ageRule === '不限制更新时间';
      const rateInput = section.querySelector('input[data-field="rateLimitCount"]');
      if (rateInput) rateInput.disabled = !repo.deleteEnabled || !repo.rateLimitEnabled;
      renderPreview(repoName);
    }

    function renderAll() {
      updateBranchContext();
      renderRepo(current);
    }

    root.addEventListener('input', (event) => {
      const el = event.target;
      const repoName = el.dataset.repo;
      if (!repoName || !state[repoName]) return;
      const repo = state[repoName];
      repo.saved = false;
      if (el.dataset.key) {
        repo[el.dataset.key][Number(el.dataset.index)][el.dataset.field] = el.value;
      } else if (el.dataset.field) {
        repo[el.dataset.field] = el.type === 'checkbox' ? el.checked : el.value;
      }
      const status = document.querySelector(`[data-repo-rules="${repoName}"] [data-save-status]`);
      if (status) status.textContent = '未保存（仅本地 demo）';
      renderPreview(repoName);
    });

    root.addEventListener('change', (event) => {
      const el = event.target;
      const repoName = el.dataset.repo;
      if (!repoName || !state[repoName]) return;
      const repo = state[repoName];
      repo.saved = false;
      if (el.dataset.key) {
        repo[el.dataset.key][Number(el.dataset.index)].enabled = !el.value.includes('禁用');
      } else if (el.dataset.field === 'deleteEnabled') {
        repo.deleteEnabled = !el.value.includes('禁用');
        renderRepo(repoName);
        return;
      } else if (el.dataset.field === 'rateLimitEnabled') {
        repo.rateLimitEnabled = !el.value.includes('不限');
        renderRepo(repoName);
        return;
      } else if (el.dataset.field === 'ageRule') {
        repo.ageRule = el.value;
        renderRepo(repoName);
        return;
      } else if (el.dataset.field) {
        repo[el.dataset.field] = el.type === 'checkbox' ? el.checked : el.value;
      }
      const status = document.querySelector(`[data-repo-rules="${repoName}"] [data-save-status]`);
      if (status) status.textContent = '未保存（仅本地 demo）';
      renderPreview(repoName);
    });

    root.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-action]');
      if (!btn) return;
      const repoName = btn.dataset.repo;
      const repo = state[repoName];
      if (!repo) return;
      if (btn.dataset.action === 'add-rule') {
        repo[btn.dataset.key].push({ pattern: '', enabled: true });
        repo.saved = false;
        renderRepo(repoName);
      }
      if (btn.dataset.action === 'remove-rule') {
        repo[btn.dataset.key].splice(Number(btn.dataset.index), 1);
        repo.saved = false;
        renderRepo(repoName);
      }
      if (btn.dataset.action === 'reset') {
        state[repoName] = JSON.parse(JSON.stringify(initialState[repoName]));
        persistBranchState(repoName);
        renderRepo(repoName);
      }
      if (btn.dataset.action === 'save') {
        const errors = validationErrors(repo);
        const status = root.querySelector(`[data-repo-rules="${repoName}"] [data-save-status]`);
        if (errors.length) {
          repo.saved = false;
          status.textContent = `保存被阻止：${errors.map(escapeHtml).join('、')}`;
          status.className = 'danger-text small';
        } else {
          repo.saved = true;
          persistBranchState(repoName);
          renderPreview(repoName);
        }
      }
    });

    renderAll();

    const saveReturn = document.querySelector('[data-branch-save-return]');
    if (saveReturn) saveReturn.addEventListener('click', () => {
      if (repoDenied(current)) {
        window.location.href = `repo-capabilities.html?repo=${current}`;
        return;
      }
      const errors = validationErrors(state[current]);
      if (errors.length) {
        const status = root.querySelector(`[data-repo-rules="${current}"] [data-save-status]`);
        if (status) {
          status.textContent = `存在非法规则，不能保存并返回：${errors.map(escapeHtml).join('、')}`;
          status.className = 'danger-text small';
        }
        return;
      }
      state[current].saved = true;
      persistBranchState(current);
      window.location.href = `repo-capabilities.html?repo=${current}`;
    });
  }

  function linkByText(label) {
    return $$('a.btn').find((a) => text(a).includes(label));
  }

  function showTarget(id, message, danger = false) {
    const target = document.getElementById(id);
    if (!target) return null;
    target.style.display = 'block';
    target.classList.toggle('danger-note', danger);
    if (message) target.textContent = message;
    return target;
  }

  function initAuthorizationCode() {
    if (!location.pathname.endsWith('authorization-code.html')) return;
    const code = document.querySelector('.code')?.textContent.trim() || '';
    const copy = linkByText('复制授权码');
    const revoke = linkByText('撤销');
    let revoked = false;
    if (copy) copy.addEventListener('click', async (event) => {
      event.preventDefault();
      if (revoked) {
        showTarget('copied', '该授权码已撤销，不能复制使用。', true);
        return;
      }
      try { await navigator.clipboard.writeText(code); } catch (_) { /* clipboard may be unavailable in local review */ }
      showTarget('copied', '已复制到剪贴板（本地 demo；真实 UI 不记录明文）。');
    });
    if (revoke) revoke.addEventListener('click', (event) => {
      event.preventDefault();
      revoked = true;
      copy?.classList.add('is-disabled');
      showTarget('revoked', '授权码已撤销：后续提交申请会失败关闭；该状态只存在于浏览器内 demo。', true);
    });
  }

  function initApprovalInbox() {
    if (!location.pathname.endsWith('approval-inbox.html')) return;
    const detail = document.getElementById('detail');
    if (!detail) return;
    const simpleApplications = {
      'app-cli-001': {
        risk: 'medium',
        html: `<div class="between"><h2>Local CLI Agent</h2><span class="chip warn" data-application-status>窄范围写申请</span></div><div class="banner info">这是本地 CLI/git helper 的独立申请示例，不是 Devin Coding Agent。它只请求 repo-c 的窄范围写能力，不涉及 repo-a/repo-b、main 保护、merge、删除分支或仓库创建。</div><table class="table"><tr><th>范围</th><th>申请能力</th><th>token TTL（不是授权期限）</th><th>建议</th></tr><tr><td>octo/repo-c</td><td>读取；创建/更新 <span class="code inline">agent/cli-*</span> 分支；最多创建/更新 1 个 PR</td><td>1h</td><td><span class="chip warn">按窄范围批准</span></td></tr><tr><td>未申请能力</td><td>删除分支、merge、issues、main 保护、仓库创建、设置/协作者</td><td>—</td><td><span class="chip danger">明确拒绝</span></td></tr></table><h3>agent 申请说明（未验证）</h3><table class="table"><tr><td>申请理由</td><td>本地实验脚本需要把一个 bugfix 分支推到 repo-c 并打开一个 PR 供用户检查。</td></tr><tr><td>准备如何使用</td><td>读取 repo-c，推送一个 <span class="code inline">agent/cli-*</span> 分支，创建或更新一个 PR。</td></tr><tr><td>必要性</td><td>只读无法提交补丁；不需要删除分支、merge 或仓库级管理操作。</td></tr><tr><td>边界情况</td><td>只创建一个实验分支；不写 main/release；不 force push；不删除分支；无 CI 不 merge。</td></tr></table><div class="banner info">自述用途与申请上限基本一致，风险明显低于 Devin 的批量高风险申请；但自述仍未验证。</div><div class="row wrap"><a class="btn primary" href="#approved" data-approval-action="approve">按窄范围批准</a><a class="btn danger" href="#rejected" data-approval-action="reject">拒绝申请</a></div><div id="approved" class="target-note">批准确认示意：只覆盖 octo/repo-c 的窄范围写和一个 PR；授权持续有效，1h 只是每次 token 寿命。</div><div id="rejected" class="target-note danger-note">拒绝确认示意：拒绝会返回机器可读结果并写审计。</div>`
      },
      'app-research-001': {
        risk: 'low',
        html: `<div class="between"><h2>Research Bot</h2><span class="chip ok" data-application-status>只读低权限申请</span></div><div class="banner info">这是只读研究 agent 的独立申请示例。它只请求 acme/public-research 30 分钟 token TTL 的读取能力，没有任何写入、PR、merge、删除或仓库创建能力。</div><table class="table"><tr><th>范围</th><th>申请能力</th><th>token TTL（不是授权期限）</th><th>建议</th></tr><tr><td>acme/public-research</td><td>读取仓库内容和公开 PR/issue 元数据</td><td>30m</td><td><span class="chip ok">低风险，可批准</span></td></tr><tr><td>未申请能力</td><td>所有写入、PR、merge、删除、main 保护、仓库创建、设置/协作者</td><td>—</td><td><span class="chip danger">明确拒绝</span></td></tr></table><h3>agent 申请说明（未验证）</h3><table class="table"><tr><td>申请理由</td><td>汇总 acme/public-research 最近 PR 和 issue 状态，生成只读研究摘要。</td></tr><tr><td>准备如何使用</td><td>只读取仓库内容和公开元数据，不创建分支、PR 或评论。</td></tr><tr><td>必要性</td><td>需要短期读取权限完成汇总；30 分钟足够。</td></tr><tr><td>边界情况</td><td>不写入、不下载秘密、不访问其他仓库；token 超时后可在原授权下重新申请；授权本身不因此失效。</td></tr></table><div class="banner info">申请上限与自述一致且全部只读；低风险申请可以使用更低摩擦确认，但仍写审计。</div><div class="row wrap"><a class="btn primary" href="#approved" data-approval-action="approve">批准只读申请</a><a class="btn danger" href="#rejected" data-approval-action="reject">拒绝申请</a></div><div id="approved" class="target-note">批准示意：只授予 acme/public-research 读取能力，不包含任何写入；30 分钟只是 token TTL，授权本身持续有效。</div><div id="rejected" class="target-note danger-note">拒绝确认示意：拒绝会返回机器可读结果并写审计。</div>`
      }
    };
    const requested = new URLSearchParams(location.search).get('app') || 'app-devin-001';
    const current = simpleApplications[requested] ? requested : 'app-devin-001';
    $$('[data-application-link]').forEach((item) => {
      const active = item.dataset.applicationLink === current;
      item.classList.toggle('sel', active);
      if (!active) item.classList.remove('sel');
    });
    if (simpleApplications[current]) {
      detail.dataset.currentApp = current;
      detail.dataset.risk = simpleApplications[current].risk;
      detail.innerHTML = simpleApplications[current].html;
    } else {
      detail.dataset.currentApp = 'app-devin-001';
      detail.dataset.risk = 'high';
    }

    let approveArmed = false;
    let rejected = false;
    detail.addEventListener('click', (event) => {
      const action = event.target.closest('[data-approval-action]');
      if (!action) return;
      event.preventDefault();
      const kind = action.dataset.approvalAction;
      const statusChip = detail.querySelector('[data-application-status]');
      const approveButtons = $$('[data-approval-action="approve"]', detail);
      if (kind === 'reject') {
        rejected = true;
        approveArmed = false;
        if (statusChip) {
          statusChip.textContent = '已拒绝（demo）';
          statusChip.className = 'chip danger';
        }
        approveButtons.forEach((btn) => btn.classList.add('is-disabled'));
        showTarget('rejected', '已在浏览器内 demo 拒绝该 agent 的这份申请；不会影响其他 agent 示例。真实实现应返回机器可读结果并写审计。', true);
        return;
      }
      if (rejected) {
        showTarget('rejected', '申请已拒绝，不能再批准。', true);
        return;
      }
      const risk = detail.dataset.risk || 'high';
      if (risk !== 'low' && !approveArmed) {
        approveArmed = true;
        action.textContent = '再次确认批准';
        const warning = risk === 'high'
          ? '高风险警告：全部批准会包含广泛读写和各仓库资源上的高风险操作。再次点击才会在 demo 中批准。'
          : '确认警告：该申请仍包含写分支和 PR 能力。再次点击才会在 demo 中批准。';
        showTarget('approved', warning, true);
        return;
      }
      if (statusChip) {
        statusChip.textContent = '已批准（demo）';
        statusChip.className = risk === 'low' ? 'chip ok' : 'chip warn';
      }
      action.textContent = '已批准（demo）';
      const message = current === 'app-devin-001'
        ? '已在浏览器内 demo 标记 Devin Coding Agent 的复杂申请为全部批准；未持久化，也未签发任何凭据。'
        : current === 'app-cli-001'
          ? '已在浏览器内 demo 批准 Local CLI Agent 的窄范围申请：仅 repo-c、agent/cli-* 分支和一个 PR。'
          : '已在浏览器内 demo 批准 Research Bot 的 acme/public-research 只读申请。';
      showTarget('approved', message);
    });
  }


  function initAccessModelPage() {
    const root = $('[data-access-model]');
    if (!root) return;
    const agent = $('[data-am-agent]', root);
    const account = $('[data-am-account]', root);
    const approval = $('[data-am-approval]', root);
    const accountState = $('[data-am-account-state]', root);
    const issue = $('[data-am-issue]', root);
    const renew = $('[data-am-renew]', root);
    const status = $('[data-am-token-status]', root);
    const result = $('[data-am-result]', root);
    let sequence = 0;
    let tokenMeta = null;

    function failureReason() {
      if (approval.value === 'revoked') return '不能签发：用户已撤销持久授权。token 过期续签不会恢复授权。';
      if (approval.value === 'changed') return '不能签发：用户已修改授权边界；agent 必须提交/匹配新的授权决定，不能沿用旧 token 权限。';
      if (accountState.value === 'reauth') return `不能签发：github.com/${account.value} 的 GitHub 授权链为 reauth_required。这里需要用户重新完成 GitHub account 授权，不需要重新审批 agent 权限。`;
      return '';
    }

    function renderIdle() {
      setChip(status, tokenMeta ? `${tokenMeta.id} · active` : '尚无 token', tokenMeta ? 'ok' : 'warn');
    }

    function issueToken(kind) {
      const reason = failureReason();
      if (reason) {
        result.classList.add('danger-note');
        result.textContent = reason;
        setChip(status, '签发失败关闭', 'danger');
        return;
      }
      sequence += 1;
      tokenMeta = { id: `tok_demo_${sequence}`, account: account.value, agent: agent.value };
      setChip(status, `${tokenMeta.id} · active · 2h`, 'ok');
      result.classList.remove('danger-note');
      result.textContent = `${kind === 'renew' ? '续签成功' : '签发成功'}：agent credential 已认证，持久授权未修改/撤销，github.com/${account.value} 授权链有效。broker 只返回短期 scoped access token 给执行通道；UI 只显示 metadata/hash。过期后可再次申请，不需要用户重新审批。`;
    }

    if (issue) issue.addEventListener('click', () => issueToken('issue'));
    if (renew) renew.addEventListener('click', () => {
      if (!tokenMeta) {
        result.classList.add('danger-note');
        result.textContent = '不能续签：还没有已签发 token。请先模拟首次签发。';
        setChip(status, '续签失败关闭', 'danger');
        return;
      }
      issueToken('renew');
    });
    [agent, account, approval, accountState].filter(Boolean).forEach((control) => control.addEventListener('change', renderIdle));
    renderIdle();
  }

  function initAuditFilters() {
    const isAgentAudit = location.pathname.endsWith('audit-agent.html');
    const isManualAudit = location.pathname.endsWith('audit-manual.html');
    if (!isAgentAudit && !isManualAudit) return;
    const filterCard = document.getElementById('filters') || $$('.card').find((card) => text(card.querySelector('h2')) === '筛选');
    const table = $$('table').find((t) => text(t).includes('时间') && text(t).includes('事件'));
    if (!filterCard || !table) return;
    const selects = $$('select', filterCard);
    const input = $('input', filterCard);
    const rows = $$('tr', table).slice(1);
    const count = document.createElement('div');
    count.className = 'muted small';
    count.style.marginTop = '8px';
    filterCard.appendChild(count);
    function apply() {
      const first = selects[0] ? selects[0].value : '全部';
      const second = selects[1] ? selects[1].value : '全部';
      const query = input && input.value.trim() !== 'correlation id / repo / fingerprint prefix' ? input.value.trim().toLowerCase() : '';
      let shown = 0;
      rows.forEach((row) => {
        const body = row.textContent.toLowerCase();
        let visible = true;
        if (!first.includes('全部') && !body.includes(first.toLowerCase())) visible = false;
        if (!second.includes('全部') && !body.includes(second.toLowerCase())) visible = false;
        if (query && !body.includes(query)) visible = false;
        row.style.display = visible ? '' : 'none';
        if (visible) shown += 1;
      });
      count.textContent = `筛选结果：${shown}/${rows.length} 条（本地 demo 过滤）。`;
    }
    filterCard.addEventListener('change', apply);
    filterCard.addEventListener('input', apply);
    apply();
  }


  function currentPageName() {
    return location.pathname.split('/').pop() || 'index.html';
  }

  function initAuthGuard() {
    const page = currentPageName();
    if (page === 'login.html' || page === 'index.html') return true;
    if (authStorageGet(ADMIN_SESSION_KEY) === 'active') return true;
    const next = page + location.search + location.hash;
    location.replace('login.html?next=' + encodeURIComponent(next));
    return false;
  }

  async function demoSha256(value) {
    const bytes = new TextEncoder().encode(value);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  function initLoginPage() {
    if (!location.pathname.endsWith('login.html')) return;
    const setupPassword = $('[data-setup-password]');
    const setupConfirm = $('[data-setup-confirm]');
    const setupBtn = $('[data-setup-admin]');
    const setupMessage = $('[data-setup-message]');
    const loginPassword = $('[data-login-password]');
    const loginBtn = $('[data-login-submit]');
    const logoutBtn = $('[data-logout]');
    const loginMessage = $('[data-login-message]');
    const next = new URLSearchParams(location.search).get('next') || 'dashboard.html';
    const setupCard = $('[data-setup-card]');
    const loginCard = $('[data-login-card]');
    const continueLink = $('[data-login-continue]');
    let setupArmed = false;

    function note(el, message, danger = false) {
      if (!el) return;
      el.textContent = message;
      el.classList.toggle('danger-note', danger);
    }

    function render() {
      const initialized = Boolean(authStorageGet(ADMIN_HASH_KEY));
      const active = authStorageGet(ADMIN_SESSION_KEY) === 'active';
      if (setupCard) setupCard.style.display = initialized ? 'none' : '';
      if (loginCard) loginCard.style.display = initialized ? '' : 'none';
      setChip($('[data-login-session-status]'), active ? '已登录（demo）' : '未登录', active ? 'ok' : 'warn');
      if (continueLink) continueLink.style.display = active ? '' : 'none';
    }

    if (setupBtn) setupBtn.addEventListener('click', () => {
      const password = setupPassword ? setupPassword.value : '';
      const confirm = setupConfirm ? setupConfirm.value : '';
      if (password.length < 8) {
        note(setupMessage, '不能初始化：demo 密码至少 8 位。真实实现还应加入强度/锁定策略。', true);
        return;
      }
      if (password !== confirm) {
        note(setupMessage, '不能初始化：两次输入不一致。', true);
        return;
      }
      if (!setupArmed) {
        setupArmed = true;
        setupBtn.textContent = '再次确认初始化管理员';
        note(setupMessage, '初始化会创建 broker-local 管理员校验材料；再次点击确认。demo 不保存明文密码。', true);
        return;
      }
      demoSha256(password).then((hash) => {
        authStorageSet(ADMIN_HASH_KEY, hash);
        if (setupPassword) setupPassword.value = '';
        if (setupConfirm) setupConfirm.value = '';
        setupArmed = false;
        setupBtn.textContent = '初始化管理员';
        note(setupMessage, '已在浏览器内 demo 初始化管理员：只保存哈希形态校验材料，不保存明文。现在请登录。');
        render();
        note(loginMessage, '初始化完成：首次设置已关闭，请使用刚设置的密码登录。');
      }).catch(() => note(setupMessage, '当前浏览器不支持 demo 哈希计算；无法完成初始化。', true));
    });

    if (loginBtn) loginBtn.addEventListener('click', () => {
      const expected = authStorageGet(ADMIN_HASH_KEY) || '';
      const password = loginPassword ? loginPassword.value : '';
      if (!expected) {
        note(loginMessage, '尚未初始化本地管理员；请先完成初始化。', true);
        return;
      }
      demoSha256(password).then((hash) => {
        if (hash !== expected) {
          note(loginMessage, '登录失败：密码不匹配。真实实现应限速/锁定并写审计。', true);
          return;
        }
        authStorageSet(ADMIN_SESSION_KEY, 'active');
        if (loginPassword) loginPassword.value = '';
        render();
        note(loginMessage, '登录成功（demo）：正在进入受保护页面。');
        setTimeout(() => { window.location.href = next; }, 250);
      });
    });

    if (logoutBtn) logoutBtn.addEventListener('click', () => {
      authStorageRemove(ADMIN_SESSION_KEY);
      render();
      note(loginMessage, '已退出 demo session。再次访问 Dashboard/Settings 会回到本页。');
    });

    render();
  }

  function defaultCredentialSetupState() {
    return {
      host: 'github.com',
      appName: 'gh-token-broker-dev',
      accountType: 'personal',
      accountName: '',
      clientId: '',
      authorizedUser: '',
      appConfigured: false,
      clientSecretConfigured: false,
      privateKeyConfigured: false,
      storageConfirmed: false,
      manifestState: 'not_started',
      appRegistered: false,
      installationState: 'not_started',
      masterKeyInitialized: false,
      keyVersion: 0,
      sqlitePath: '%LOCALAPPDATA%/GHTokenBroker/broker.db',
      targetName: 'GHTokenBroker/master-key',
      refreshTokenStored: false,
      parentTokenCached: false,
      flowState: 'not_started'
    };
  }

  function loadCredentialSetupState() {
    const base = defaultCredentialSetupState();
    try {
      return Object.assign(base, JSON.parse(sessionStorage.getItem(CREDENTIAL_SETUP_KEY) || '{}'));
    } catch (_) {
      return base;
    }
  }

  function persistCredentialSetupState(state) {
    try {
      sessionStorage.setItem(CREDENTIAL_SETUP_KEY, JSON.stringify(state));
    } catch (_) { /* demo can continue without session storage */ }
  }

  function setChip(el, label, kind) {
    if (!el) return;
    el.textContent = label;
    el.className = kind ? `chip ${kind}` : 'chip';
  }


  function initAgentGuidedSettings() {
    if (!location.pathname.endsWith('settings-agent.html')) return;
    if (!$('[data-agent-guided-settings]')) return;
    const state = loadCredentialSetupState();
    const sqliteInput = $('[data-agent-sqlite-path]');
    const targetInput = $('[data-agent-key-target]');
    const storageBtn = $('[data-agent-storage-confirm]');
    const startBtn = $('[data-agent-bootstrap-start]');
    const panel = $('[data-agent-bootstrap-panel]');
    const manifestCompleteBtn = $('[data-agent-manifest-complete]');
    const installCompleteBtn = $('[data-agent-install-complete]');
    const cancelBtn = $('[data-agent-bootstrap-cancel]');
    const accountTypeInput = $('[data-agent-account-type]');
    const accountNameInput = $('[data-agent-account-name]');
    const targetChip = $('[data-agent-target-chip]');
    const storageMessage = $('[data-agent-storage-message]');
    const bootstrapMessage = $('[data-agent-bootstrap-message]');
    let storageArmed = false;
    let storageDirty = false;
    let importedPrivateKey = '';
    let importedPrivateKeyName = '';

    if (sqliteInput) sqliteInput.value = state.sqlitePath;
    if (targetInput) targetInput.value = state.targetName;
    if (accountTypeInput) accountTypeInput.value = state.accountType || 'personal';
    if (accountNameInput) accountNameInput.value = state.accountName || '';
    if (accountTypeInput) accountTypeInput.addEventListener('change', () => { state.accountType = accountTypeInput.value; persistCredentialSetupState(state); render(); });
    if (accountNameInput) accountNameInput.addEventListener('input', () => { state.accountName = accountNameInput.value.trim(); persistCredentialSetupState(state); render(); });

    function note(el, message, danger = false) {
      if (!el) return;
      el.textContent = message;
      el.classList.toggle('danger-note', danger);
    }

    function storageError() {
      const sqlitePath = sqliteInput ? sqliteInput.value.trim() : '';
      const targetName = targetInput ? targetInput.value.trim() : '';
      if (!sqlitePath || !targetName) return '不能确认：SQLite path 和 WCM target name 都不能为空。';
      if (!targetName.startsWith('GHTokenBroker/')) return '不能确认：demo 约束要求 WCM target name 使用 GHTokenBroker/ 前缀。';
      return '';
    }

    function render() {
      const storageLabel = storageDirty ? '有未保存修改' : (state.storageConfirmed ? '已确认' : '未确认');
      setChip($('[data-agent-storage-status]'), storageLabel, state.storageConfirmed && !storageDirty ? 'ok' : (storageDirty ? 'warn' : 'danger'));
      setChip($('[data-agent-master-status]'), state.masterKeyInitialized ? `broker generated · key v${state.keyVersion}` : 'missing', state.masterKeyInitialized ? 'ok' : 'danger');
      setChip($('[data-agent-app-registration]'), state.appRegistered ? '已创建（demo）' : (state.appConfigured ? '已配置（既有/手工）' : '未创建'), state.appRegistered || state.appConfigured ? 'ok' : 'danger');
      const installLabel = state.installationState === 'completed' ? '已完成' : (state.installationState === 'waiting_user' ? '等待用户在 GitHub 确认' : '未开始');
      setChip($('[data-agent-installation]'), installLabel, state.installationState === 'completed' ? 'ok' : 'warn');
      setChip($('[data-agent-user-auth]'), state.authorizedUser ? `已授权 · ${state.authorizedUser}` : '未授权', state.authorizedUser ? 'ok' : 'warn');
      const targetLabel = state.accountName ? `${state.accountType === 'org' ? '组织' : '个人'} · ${state.accountName}` : '未指定';
      setChip(targetChip, targetLabel, state.accountName ? 'ok' : 'warn');
      if (accountTypeInput) accountTypeInput.disabled = !!state.appRegistered;
      if (accountNameInput) accountNameInput.disabled = !!state.appRegistered;
      const ready = state.storageConfirmed && state.masterKeyInitialized;
      if (startBtn) {
        startBtn.disabled = false;
        startBtn.textContent = state.installationState === 'completed' ? 'Broker 引导设置已完成' : (ready ? '开始 Broker 引导设置' : '开始 Broker 引导设置（需先确认本地存储）');
      }
      if (panel) panel.style.display = ['waiting_github', 'registered'].includes(state.manifestState) ? 'block' : 'none';
      if (manifestCompleteBtn) manifestCompleteBtn.disabled = state.manifestState !== 'waiting_github';
      if (installCompleteBtn) installCompleteBtn.disabled = !(state.appRegistered && state.installationState === 'waiting_user');
      if (sqliteInput) sqliteInput.disabled = state.masterKeyInitialized;
      if (targetInput) targetInput.disabled = state.masterKeyInitialized;
      if (storageBtn && !storageArmed) storageBtn.textContent = state.masterKeyInitialized ? '确认存储位置与凭据名称' : '确认存储并让 Broker 初始化保护';
    }

    [sqliteInput, targetInput].filter(Boolean).forEach((input) => {
      input.addEventListener('input', () => {
        storageDirty = true;
        if (storageArmed) {
          storageArmed = false;
          note(storageMessage, '存储位置或凭据名称已变化，之前的确认已失效；请重新确认。', true);
        }
        render();
      });
    });

    if (storageBtn) storageBtn.addEventListener('click', () => {
      const error = storageError();
      if (error) {
        note(storageMessage, error, true);
        return;
      }
      if (!storageArmed) {
        storageArmed = true;
        storageBtn.textContent = '再次确认存储位置和凭据名称';
        note(storageMessage, '确认后，Broker 会把这两个非秘密值作为本地 secret store 配置；若 master key 缺失，会随机生成并写入当前用户 Windows Credential Manager。再次点击确认。', true);
        return;
      }
      state.sqlitePath = sqliteInput.value.trim();
      state.targetName = targetInput.value.trim();
      state.storageConfirmed = true;
      if (!state.masterKeyInitialized) {
        state.masterKeyInitialized = true;
        state.keyVersion = Math.max(1, state.keyVersion || 1);
      }
      persistCredentialSetupState(state);
      storageArmed = false;
      storageDirty = false;
      note(storageMessage, `已确认 SQLite path 与 WCM target name；Broker 已准备 secret store，master key 状态为 v${state.keyVersion}。key 值不可见。`);
      render();
    });

    if (startBtn) startBtn.addEventListener('click', () => {
      if (state.installationState === 'completed') {
        note(bootstrapMessage, '引导设置已经完成（demo）：如需变更 GitHub account/installation，应在 GitHub Apps/account authorization chains 中查看或重新授权，而不是重复创建 App。');
        return;
      }
      if (!(state.storageConfirmed && state.masterKeyInitialized)) {
        note(bootstrapMessage, '不能开始：请先在右侧“本地存储确认”中确认 SQLite path/WCM target name，并允许 Broker 初始化 secret store。按钮现在保持可点击，是为了让前置条件可见而不是无反馈。', true);
        return;
      }
      if (!state.accountName) {
        note(bootstrapMessage, '不能开始：必须先指定目标 GitHub 账号/组织。Broker 无法替你猜测要在哪个账号下创建 App——个人账号 App 将创建在你在 github.com 当前登录的用户名下，组织 App 创建在指定组织名下。', true);
        return;
      }
      state.manifestState = 'waiting_github';
      persistCredentialSetupState(state);
      note(bootstrapMessage, `manifest flow 已启动（demo）：真实实现会打开 GitHub 的 App 创建确认页（目标：${state.accountType === 'org' ? '组织' : '个人账号'} ${state.accountName}）；请确认你在 github.com 登录的是正确身份。Broker 不要求 PAT、GitHub 密码或一次性满权限 token。`);
      render();
    });

    if (manifestCompleteBtn) manifestCompleteBtn.addEventListener('click', () => {
      if (state.manifestState !== 'waiting_github') return;
      state.manifestState = 'registered';
      state.appRegistered = true;
      state.appConfigured = true;
      state.clientSecretConfigured = true;
      state.privateKeyConfigured = true;
      state.clientId = state.clientId || 'Iv1.demo-guided';
      state.installationState = 'waiting_user';
      persistCredentialSetupState(state);
      note(bootstrapMessage, 'GitHub App 创建完成（demo）：client secret/private key 已作为 secret refs 加密保存；下一步仍需你在 GitHub 页面安装 App、选择仓库并完成 device flow。');
      render();
    });

    if (installCompleteBtn) installCompleteBtn.addEventListener('click', () => {
      if (!(state.appRegistered && state.installationState === 'waiting_user')) return;
      state.installationState = 'completed';
      state.manifestState = 'completed';
      state.flowState = 'authorized';
      state.authorizedUser = 'octo';
      state.refreshTokenStored = true;
      state.parentTokenCached = true;
      persistCredentialSetupState(state);
      note(bootstrapMessage, '安装与 device flow 已完成（demo）：refresh token 加密保存，parent access token 仅在 broker 内存中；后续只应按批准范围生成 scoped child token/grant。');
      render();
    });

    if (cancelBtn) cancelBtn.addEventListener('click', () => {
      state.manifestState = 'cancelled';
      state.installationState = state.installationState === 'completed' ? 'completed' : 'not_started';
      persistCredentialSetupState(state);
      note(bootstrapMessage, '引导设置未完成：未取得新的 GitHub App 授权；scoped token/grant/helper 请求必须失败关闭或使用既有独立授权状态。', true);
      render();
    });

    render();
  }

  function initCredentialSettings() {
    if (!location.pathname.endsWith('settings-manual.html')) return;
    if (!$('[data-credential-settings]')) return;
    const state = loadCredentialSetupState();
    const hostInput = $('[data-cred-host]');
    const appNameInput = $('[data-cred-app-name]');
    const clientIdInput = $('[data-cred-client-id]');
    const secretInput = $('[data-cred-client-secret]');
    const privateKeyInput = $('[data-cred-private-key]');
    const privateKeyFileInput = $('[data-cred-private-key-file]');
    const sqlitePathInput = $('[data-key-sqlite-path]');
    const targetInput = $('[data-key-target]');
    const saveBtn = $('[data-cred-save]');
    const startFlowBtn = $('[data-cred-start-flow]');
    const initKeyBtn = $('[data-key-init]');
    const testKeyBtn = $('[data-key-test]');
    const rotateKeyBtn = $('[data-key-rotate]');
    const saveStorageBtn = $('[data-key-save-storage]');
    const flowPanel = $('[data-flow-panel]');
    const flowCompleteBtn = $('[data-flow-complete]');
    const flowCancelBtn = $('[data-flow-cancel]');
    const credMessage = $('[data-cred-message]');
    const keyMessage = $('[data-key-message]');
    let saveArmed = false;
    let initArmed = false;
    let rotateArmed = false;
    let storageArmed = false;
    let storageDirty = false;
    let importedPrivateKey = '';
    let importedPrivateKeyName = '';

    if (hostInput) hostInput.value = state.host;
    if (appNameInput) appNameInput.value = state.appName;
    if (clientIdInput) clientIdInput.value = state.clientId;
    if (sqlitePathInput) sqlitePathInput.value = state.sqlitePath;
    if (targetInput) targetInput.value = state.targetName;

    function note(el, message, danger = false) {
      if (!el) return;
      el.textContent = message;
      el.classList.toggle('danger-note', danger);
    }

    let credentialDirty = false;

    function render() {
      setChip($('[data-key-status]'), state.masterKeyInitialized ? 'configured' : 'missing', state.masterKeyInitialized ? 'ok' : 'danger');
      setChip($('[data-key-version]'), state.masterKeyInitialized ? `v${state.keyVersion}` : '—', state.masterKeyInitialized ? 'ok' : '');
      setChip($('[data-chain-app]'), state.appConfigured ? (credentialDirty ? '已配置 · 有未保存修改' : '已配置') : '未配置', state.appConfigured ? (credentialDirty ? 'warn' : 'ok') : 'danger');
      setChip($('[data-chain-user]'), state.authorizedUser || '未授权', state.authorizedUser ? 'ok' : 'warn');
      setChip($('[data-chain-secret]'), state.clientSecretConfigured ? 'secret ref configured' : '缺失', state.clientSecretConfigured ? 'ok' : 'danger');
      setChip($('[data-chain-private-key]'), state.privateKeyConfigured ? 'secret ref configured' : '缺失', state.privateKeyConfigured ? 'ok' : 'danger');
      setChip($('[data-storage-status]'), storageDirty ? '有未保存修改' : (state.storageConfirmed ? '已确认' : '未确认'), state.storageConfirmed && !storageDirty ? 'ok' : (storageDirty ? 'warn' : 'danger'));
      setChip($('[data-chain-master]'), state.masterKeyInitialized ? `可用 · key v${state.keyVersion}` : '不可用', state.masterKeyInitialized ? 'ok' : 'danger');
      setChip($('[data-chain-refresh]'), state.refreshTokenStored ? `加密保存 · ${state.authorizedUser || 'authorized'}` : (state.flowState === 'reauth_required' ? 'reauth_required' : '未授权'), state.refreshTokenStored ? 'ok' : 'warn');
      setChip($('[data-chain-parent]'), state.parentTokenCached ? '内存缓存可用' : '不可用', state.parentTokenCached ? 'ok' : 'danger');
      const scopedReady = state.masterKeyInitialized && state.appConfigured && state.clientSecretConfigured && state.privateKeyConfigured && state.refreshTokenStored && state.parentTokenCached;
      setChip($('[data-chain-scoped]'), scopedReady ? '可用（demo）' : '不可用', scopedReady ? 'ok' : 'danger');
      if (startFlowBtn) startFlowBtn.disabled = !(state.masterKeyInitialized && state.appConfigured && state.clientSecretConfigured && state.privateKeyConfigured);
      if (initKeyBtn) initKeyBtn.disabled = state.masterKeyInitialized || !state.storageConfirmed;
      if (rotateKeyBtn) rotateKeyBtn.disabled = !state.masterKeyInitialized;
      if (sqlitePathInput) sqlitePathInput.disabled = state.masterKeyInitialized;
      if (targetInput) targetInput.disabled = state.masterKeyInitialized;
      if (flowPanel) flowPanel.style.display = state.flowState === 'waiting_user' ? 'block' : 'none';
    }

    function keyConfigError() {
      const sqlitePath = sqlitePathInput ? sqlitePathInput.value.trim() : '';
      const targetName = targetInput ? targetInput.value.trim() : '';
      if (!sqlitePath || !targetName) return '不能初始化：SQLite path 和 WCM target name 都不能为空。';
      if (!targetName.startsWith('GHTokenBroker/')) return '不能初始化：demo 约束要求 WCM target name 使用 GHTokenBroker/ 前缀，避免写入任意凭据目标。';
      return '';
    }

    function credentialConfigError() {
      const host = hostInput ? hostInput.value.trim() : '';
      const appName = appNameInput ? appNameInput.value.trim() : '';
      const clientId = clientIdInput ? clientIdInput.value.trim() : '';
      const secret = secretInput ? secretInput.value.trim() : '';
      const pastedPrivateKey = privateKeyInput ? privateKeyInput.value.trim() : '';
      const privateKey = importedPrivateKey || pastedPrivateKey;
      if (!host || /\s/.test(host) || host.includes('/')) return '不能保存：host 必须是 github.com 或 GitHub Enterprise 主机名，不能包含路径或空白字符。';
      if (!appName) return '不能保存：App 名称不能为空。';
      if (!clientId || clientId.length < 8) return '不能保存：client_id 缺失或过短。';
      if (!secret) return '不能保存：完整 scoped token demo 需要 write-only client secret。';
      if (/^(ghp|gho|ghu|ghs|ghr)_/.test(secret) || secret.startsWith('github_pat_')) return '不能保存：client secret 输入值看起来像 GitHub token/PAT，不是 GitHub App client secret。这里不提供 token 粘贴入口。';
      if (secret.length < 8) return '不能保存：client secret 演示值过短。';
      if (importedPrivateKey && pastedPrivateKey) return '不能保存：private key 的 write-only 粘贴和 .pem 导入只能任选其一；请清空其中一种后再保存。';
      if (!privateKey) return '不能保存：GitHub App private key/PEM 缺失。手工 fallback 需要同时配置 client secret 和 private key；更推荐使用 Broker-guided manifest flow。';
      if (/^(ghp|gho|ghu|ghs|ghr)_/.test(privateKey) || privateKey.startsWith('github_pat_')) return '不能保存：private key 字段中看起来是 GitHub token/PAT，不是 PEM/私钥材料。';
      const pemShape = /BEGIN\s+[A-Z0-9\s-]*PRIVATE\s+KEY/i.test(privateKey) && /END\s+[A-Z0-9\s-]*PRIVATE\s+KEY/i.test(privateKey);
      if (!pemShape) return '不能保存：private key/PEM 演示值缺少 PEM 边界形态。demo 不保存该值，但需要验证字段没有误填成普通 token。';
      return '';
    }

    if (privateKeyFileInput) privateKeyFileInput.addEventListener('change', () => {
      const file = privateKeyFileInput.files && privateKeyFileInput.files[0];
      importedPrivateKey = '';
      importedPrivateKeyName = '';
      if (!file) {
        credentialDirty = true;
        render();
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        importedPrivateKey = String(reader.result || '');
        importedPrivateKeyName = file.name || 'pem file';
        credentialDirty = true;
        note(credMessage, `已读取 PEM 导入文件 ${importedPrivateKeyName}（demo 仅内存暂存用于校验，不会持久化）。保存前仍会二次确认。`);
        render();
      };
      reader.onerror = () => note(credMessage, '无法读取所选 PEM 文件；请重新选择或改用 write-only 粘贴。', true);
      reader.readAsText(file);
    });

    [hostInput, appNameInput, clientIdInput, secretInput, privateKeyInput].filter(Boolean).forEach((input) => {
      input.addEventListener('input', () => {
        credentialDirty = true;
        if (saveArmed) {
          saveArmed = false;
          note(credMessage, '凭据配置已变化，之前的确认已失效；请重新检查后再确认保存。', true);
        }
        if (saveBtn) saveBtn.textContent = '保存手工凭据配置（有未保存修改）';
        render();
      });
    });

    [sqlitePathInput, targetInput].filter(Boolean).forEach((input) => {
      input.addEventListener('input', () => {
        storageDirty = true;
        if (storageArmed) {
          storageArmed = false;
          if (saveStorageBtn) saveStorageBtn.textContent = '确认存储位置与凭据名称';
          note(keyMessage, '存储位置或凭据名称已变化，之前的存储确认已失效；请重新确认。', true);
        }
        if (!initArmed) {
          render();
          return;
        }
        initArmed = false;
        if (initKeyBtn) initKeyBtn.textContent = '初始化/生成 master key';
        note(keyMessage, 'secret store 配置已变化，之前的初始化确认已失效；请重新确认。', true);
        render();
      });
    });


    if (saveStorageBtn) saveStorageBtn.addEventListener('click', () => {
      const error = keyConfigError();
      if (error) {
        note(keyMessage, error.replace('不能初始化', '不能确认'), true);
        return;
      }
      if (!storageArmed) {
        storageArmed = true;
        saveStorageBtn.textContent = '再次确认存储位置与凭据名称';
        note(keyMessage, '确认的是两个非秘密配置：SQLite path 和 WCM target name。master key 值不会在这里输入或显示。再次点击确认。', true);
        return;
      }
      state.sqlitePath = sqlitePathInput.value.trim();
      state.targetName = targetInput.value.trim();
      state.storageConfirmed = true;
      persistCredentialSetupState(state);
      storageArmed = false;
      storageDirty = false;
      saveStorageBtn.textContent = '确认存储位置与凭据名称';
      note(keyMessage, '已确认 SQLite path 与 WCM target name；Agent Settings 会看到同一份非秘密存储配置。下一步可以初始化/生成 master key。');
      render();
    });

    if (initKeyBtn) initKeyBtn.addEventListener('click', () => {
      if (!state.storageConfirmed) {
        note(keyMessage, '不能初始化：必须先确认 SQLite path 和 WCM target name。Agent 和人工模式都需要这份非秘密确认。', true);
        return;
      }
      const error = keyConfigError();
      if (error) {
        note(keyMessage, error, true);
        return;
      }
      if (!initArmed) {
        initArmed = true;
        initKeyBtn.textContent = '再次确认生成 master key';
        note(keyMessage, '初始化会在真实实现中生成随机 master key 并写入当前用户 Windows Credential Manager。再次点击确认 demo 初始化。', true);
        return;
      }
      state.masterKeyInitialized = true;
      state.keyVersion = Math.max(1, state.keyVersion || 1);
      state.sqlitePath = sqlitePathInput.value.trim();
      state.targetName = targetInput.value.trim();
      persistCredentialSetupState(state);
      initArmed = false;
      initKeyBtn.textContent = '初始化/生成 master key';
      note(keyMessage, '已在浏览器内 demo 初始化 master key：key 值不可见，只能看到 key version 和配置状态。');
      render();
    });

    if (testKeyBtn) testKeyBtn.addEventListener('click', () => {
      if (!state.masterKeyInitialized) {
        note(keyMessage, '测试失败：master key missing，secret store 不可用；client secret/refresh token 读写必须失败关闭。', true);
        return;
      }
      note(keyMessage, `测试成功（demo）：可以使用 WCM 中的 master key v${state.keyVersion} 解密 SQLite secret payload。未显示任何秘密。`);
    });

    if (rotateKeyBtn) rotateKeyBtn.addEventListener('click', () => {
      if (!state.masterKeyInitialized) {
        note(keyMessage, '不能轮换：master key 尚未初始化。', true);
        return;
      }
      if (!rotateArmed) {
        rotateArmed = true;
        rotateKeyBtn.textContent = '再次确认轮换 master key';
        note(keyMessage, 'master key rotation 会重加密 SQLite secret payload；再次点击才会执行 demo rotation。', true);
        return;
      }
      state.keyVersion += 1;
      persistCredentialSetupState(state);
      rotateArmed = false;
      rotateKeyBtn.textContent = '轮换 master key';
      note(keyMessage, `已在浏览器内 demo 轮换到 key v${state.keyVersion}；真实实现必须在事务内重加密并处理失败恢复。`);
      render();
    });

    if (saveBtn) saveBtn.addEventListener('click', () => {
      if (!state.masterKeyInitialized) {
        note(credMessage, '不能保存：master key/secret store 不可用。必须先初始化 master key；不能把 client secret 写入普通配置。', true);
        return;
      }
      const error = credentialConfigError();
      if (error) {
        note(credMessage, error, true);
        return;
      }
      if (!saveArmed) {
        saveArmed = true;
        saveBtn.textContent = '再次确认写入加密 secret store';
        note(credMessage, '保存 client secret 属于秘密材料写入。再次点击确认；demo 不会保存或回显该值。', true);
        return;
      }
      const nextHost = hostInput.value.trim();
      const nextClientId = clientIdInput.value.trim();
      const sameApp = state.host === nextHost && state.clientId === nextClientId;
      state.host = nextHost;
      state.appName = appNameInput.value.trim();
      state.clientId = nextClientId;
      state.appConfigured = true;
      state.clientSecretConfigured = true;
      state.privateKeyConfigured = true;
      if (!sameApp) {
        state.authorizedUser = '';
        state.refreshTokenStored = false;
        state.parentTokenCached = false;
        state.flowState = 'not_started';
      }
      if (secretInput) secretInput.value = '';
      if (privateKeyInput) privateKeyInput.value = '';
      if (privateKeyFileInput) privateKeyFileInput.value = '';
      importedPrivateKey = '';
      importedPrivateKeyName = '';
      persistCredentialSetupState(state);
      saveArmed = false;
      credentialDirty = false;
      saveBtn.textContent = '保存手工凭据配置';
      note(credMessage, '已在浏览器内 demo 保存 GitHub App metadata，并生成 client secret/private key secret refs。秘密值已清除且不会回显；下一步可以显式启动 device flow。');
      render();
    });

    if (startFlowBtn) startFlowBtn.addEventListener('click', () => {
      if (!(state.masterKeyInitialized && state.appConfigured && state.clientSecretConfigured && state.privateKeyConfigured)) {
        note(credMessage, '不能启动 device flow：GitHub App metadata、client secret/private key refs 或 master key/secret store 尚未就绪。', true);
        return;
      }
      state.flowState = 'waiting_user';
      persistCredentialSetupState(state);
      note(credMessage, 'device flow 已启动（demo）：请在 GitHub 页面完成授权；broker 只接收授权结果，不要求 GitHub 密码或手动粘贴 token。');
      render();
    });

    if (flowCompleteBtn) flowCompleteBtn.addEventListener('click', () => {
      state.flowState = 'authorized';
      state.authorizedUser = 'octo';
      state.refreshTokenStored = true;
      state.parentTokenCached = true;
      persistCredentialSetupState(state);
      note(credMessage, '授权完成（demo）：refresh token 已加密保存，parent access token 只在 broker 内存缓存；现在可以生成 scoped child token。');
      render();
    });

    if (flowCancelBtn) flowCancelBtn.addEventListener('click', () => {
      state.flowState = 'reauth_required';
      state.authorizedUser = '';
      state.refreshTokenStored = false;
      state.parentTokenCached = false;
      persistCredentialSetupState(state);
      note(credMessage, '授权未完成：refresh token 不可用，后续 scoped token/grant/helper 请求必须失败关闭并进入 reauth_required。', true);
      render();
    });

    render();
  }

  function initSettingsPages() {
    const isAgent = location.pathname.endsWith('settings-agent.html');
    const isManual = location.pathname.endsWith('settings-manual.html');
    if (!isAgent && !isManual) return;
    if (isAgent) initAgentGuidedSettings();
    if (isManual) initCredentialSettings();
    $$('select').forEach((select) => select.addEventListener('change', () => {
      const save = linkByText(isAgent ? '保存设置' : '保存本地设置');
      if (save) save.textContent = isAgent ? '保存设置（有未保存修改）' : '保存本地设置（有未保存修改）';
    }));
    const save = linkByText(isAgent ? '保存设置' : '保存本地设置');
    if (save) save.addEventListener('click', (event) => {
      event.preventDefault();
      const values = $$('select').map((x) => x.value).join('；');
      showTarget(isAgent ? 'saved' : 'saved-local', `已保存到浏览器内 demo 状态：${values}。未持久化。`);
      save.textContent = isAgent ? '保存设置' : '保存本地设置';
    });
    const danger = linkByText('修改高风险默认值');
    let armed = false;
    if (danger) danger.addEventListener('click', (event) => {
      event.preventDefault();
      if (!armed) {
        armed = true;
        danger.textContent = '再次确认修改高风险默认值';
        showTarget('danger-save', '高风险默认值变更需要二次确认；再次点击才会在 demo 中生效。', true);
      } else {
        showTarget('danger-save', '已在浏览器内 demo 记录高风险默认值变更；真实实现必须写审计。', true);
      }
    });
  }

  function initGithubApps() {
    if (!location.pathname.endsWith('github-apps.html')) return;
    const save = linkByText('保存元数据');
    const inputs = $$('#add-app input');
    if (save) save.addEventListener('click', (event) => {
      event.preventDefault();
      const clientId = inputs[0]?.value.trim() || '';
      const secretRef = inputs[1]?.value.trim() || '';
      if (!clientId || clientId === 'Client ID') {
        showTarget('saved-app', '不能保存：请填写 client_id。secret ref 是可选引用，不能填写秘密明文。', true);
        return;
      }
      if (secretRef && secretRef.includes('不是 secret 明文')) {
        showTarget('saved-app', '不能保存：secret ref 只能是引用，不能是秘密明文。', true);
        return;
      }
      showTarget('saved-app', secretRef
        ? `已保存元数据到浏览器内 demo 状态：client_id=${clientId}，secret ref 已配置。未持久化。`
        : `已保存元数据到浏览器内 demo 状态：client_id=${clientId}。尚未配置 client secret ref，scoped token 能力不可用；请到 Settings 完成凭据来源。`);
    });
    const detail = linkByText('详情');
    if (detail) detail.addEventListener('click', (event) => {
      event.preventDefault();
      const card = document.getElementById('app-detail');
      card.classList.add('emph');
      card.querySelector('p').textContent = '详情已在本地 demo 中展开：只显示元数据、错误码和授权状态；秘密材料不可见。';
    });
  }

  function initAgentsPages() {
    if (location.pathname.endsWith('agents.html')) {
      const generate = linkByText('生成 credential');
      if (generate) generate.addEventListener('click', (event) => {
        event.preventDefault();
        showTarget('created', '生成成功（demo）：credential 明文只显示一次，后续仅可见 fingerprint。新 credential 默认没有任何仓库能力。示例 fingerprint：sha256:demo7a…。');
        generate.textContent = '已生成（demo）';
      });
    }
    if (!location.pathname.endsWith('agents-edit.html')) return;

    const storageKey = 'gtbDemoManualAgents';
    const profiles = {
      devin: {
        name: 'Devin Coding Agent',
        type: '云端 coding agent',
        fingerprint: 'sha256:9f2a…',
        status: 'enabled',
        host: 'github.com',
        resources: 'octo/repo-a、octo/repo-c、acme/repo-b；可提交 octo/new-repo-N 创建申请',
        applicationId: 'app-devin-001',
        applicationLabel: '3 repos + new-repo-1 · 批量高风险申请',
        fixedDeny: '删除仓库、解除/弱化 protection、settings、协作者、force push、直接写 main',
        implementation: 'scoped token 执行普通读写；main 保护和仓库创建必须走 broker-mediated executor；不能满足 no-bypass 时能力不可用。',
        ceiling: {
          read: '允许申请',
          createBranch: '允许申请，分支规则上限',
          write: '允许申请，分支规则上限',
          deleteBranch: '允许申请，分支规则+删除条件上限',
          mainProtection: '只允许申请加强到批准模板',
          pr: '允许申请，最多 3 个/应用',
          merge: '只允许申请 CI-green gate',
          repoCreation: '允许提交 new-repo-N 创建申请（不是授权）'
        }
      },
      'local-cli': {
        name: 'Local CLI Agent',
        type: '本地 CLI/git helper',
        fingerprint: 'sha256:71bc…',
        status: 'enabled',
        host: 'github.com',
        resources: '仅 octo/repo-c',
        applicationId: 'app-cli-001',
        applicationLabel: 'repo-c · agent/cli-* + 1 个 PR · 窄范围申请',
        fixedDeny: '删除分支、merge、issues、main 保护、仓库创建、settings、协作者、force push、main/release 写入',
        implementation: '只允许窄范围 scoped write；分支名和执行约束必须在兑换/执行时再次验证。',
        ceiling: {
          read: '允许申请',
          createBranch: '允许申请，分支规则上限',
          write: '允许申请，分支规则上限',
          deleteBranch: '禁止',
          mainProtection: '禁止',
          pr: '允许申请，最多 1 个/应用',
          merge: '禁止',
          repoCreation: '禁止提交申请'
        }
      },
      'research-bot': {
        name: 'Research Bot',
        type: '只读研究 agent',
        fingerprint: 'sha256:aa10…',
        status: 'enabled',
        host: 'github.com',
        resources: '仅 acme/public-research read-only',
        applicationId: 'app-research-001',
        applicationLabel: 'acme/public-research · read-only · token TTL 30m',
        fixedDeny: '所有写入、分支操作、PR、merge、删除、main 保护、仓库创建、settings、协作者',
        implementation: '只读 scoped token 或 broker-mediated read；任何写操作都应被策略和执行层双重拒绝。',
        ceiling: {
          read: '允许申请',
          createBranch: '禁止',
          write: '禁止',
          deleteBranch: '禁止',
          mainProtection: '禁止',
          pr: '禁止',
          merge: '禁止',
          repoCreation: '禁止提交申请'
        }
      }
    };
    const ceilingMeta = [
      ['read', '读取仓库', ['禁止', '允许申请']],
      ['createBranch', '创建远端分支', ['禁止', '允许申请，分支规则上限', '允许申请，所有分支（高风险）']],
      ['write', '写入/更新分支', ['禁止', '允许申请，分支规则上限', '允许申请，所有分支（高风险）']],
      ['deleteBranch', '删除分支', ['禁止', '允许申请，分支规则+删除条件上限', '允许申请，所有分支（高风险）']],
      ['mainProtection', 'main 保护操作', ['禁止', '只允许申请加强到批准模板']],
      ['pr', '创建/更新 PR', ['禁止', '允许申请，最多 1 个/应用', '允许申请，最多 3 个/应用', '允许申请，数量由应用决定（高风险）']],
      ['merge', 'merge PR', ['禁止', '只允许申请 CI-green gate', '允许直接 merge（高风险）']],
      ['repoCreation', '仓库创建申请资格', ['禁止提交申请', '允许提交 new-repo-N 创建申请（不是授权）']]
    ];
    const ids = Object.keys(profiles);
    const requested = new URLSearchParams(location.search).get('agent') || 'devin';
    const current = ids.includes(requested) ? requested : 'devin';
    const state = JSON.parse(JSON.stringify(profiles));
    try {
      const stored = JSON.parse(sessionStorage.getItem(storageKey) || '{}');
      ids.forEach((id) => {
        if (!stored[id]) return;
        if (stored[id].status) state[id].status = stored[id].status;
        if (stored[id].fingerprint) state[id].fingerprint = stored[id].fingerprint;
        if (stored[id].ceiling) Object.assign(state[id].ceiling, stored[id].ceiling);
      });
    } catch (_) { /* invalid demo state is ignored */ }

    const root = document.getElementById('agent-edit-root');
    const context = document.querySelector('[data-agent-edit-context]');
    if (!root) return;
    let saveArmed = false;

    function optionTags(values, selected) {
      return values.map((value) => `<option ${value === selected ? 'selected' : ''}>${escapeHtml(value)}</option>`).join('');
    }

    function highRiskSelections(profile) {
      return Object.entries(profile.ceiling)
        .filter(([, value]) => value.includes('所有分支') || value.includes('直接 merge') || value.includes('数量由应用决定'))
        .map(([key, value]) => `${key}: ${value}`);
    }

    function persistCurrent() {
      try {
        const stored = JSON.parse(sessionStorage.getItem(storageKey) || '{}');
        stored[current] = {
          status: state[current].status,
          fingerprint: state[current].fingerprint,
          ceiling: state[current].ceiling
        };
        sessionStorage.setItem(storageKey, JSON.stringify(stored));
      } catch (_) { /* local demo can continue without session storage */ }
    }

    function render() {
      const profile = state[current];
      $$('[data-agent-edit-tabs] a').forEach((link) => {
        const active = link.href.includes(`agent=${current}`);
        link.classList.toggle('primary', active);
      });
      if (context) context.textContent = `当前编辑：${profile.name}（${profile.type}）。这里只调整该 agent 的策略上限；不会修改其他 agent，也不会直接产生仓库授权。`;
      const ceilingRows = ceilingMeta.map(([key, label, options]) => `<tr><td>${label}</td><td><select data-ceiling-field="${key}">${optionTags(options, profile.ceiling[key])}</select></td><td class="muted small">只是可申请上限；application 只能更窄</td></tr>`).join('');
      root.innerHTML = `<div class="grid cols2">
        <section class="card emph"><div class="between"><h2>${escapeHtml(profile.name)}</h2><span class="chip ${profile.status === 'enabled' ? 'ok' : 'danger'}" data-agent-status-chip>${escapeHtml(profile.status)}</span></div>
          <table class="table"><tr><td>类型</td><td>${escapeHtml(profile.type)}</td></tr><tr><td>fingerprint</td><td><span class="code inline" data-agent-fingerprint>${escapeHtml(profile.fingerprint)}</span></td></tr><tr><td>状态</td><td><select data-agent-field="status">${optionTags(['enabled', 'disabled'], profile.status)}</select></td></tr><tr><td>host</td><td>${escapeHtml(profile.host)}</td></tr><tr><td>资源范围上限</td><td>${escapeHtml(profile.resources)}</td></tr></table>
          <h3>能力策略上限</h3><table class="table"><tr><th>能力</th><th>agent-level ceiling</th><th>语义</th></tr>${ceilingRows}</table>
          <div class="banner danger" style="margin-top:12px">固定禁止：${escapeHtml(profile.fixedDeny)}。这些不进入可申请上限。</div>
          <div class="row wrap" style="margin-top:12px"><button class="btn primary" type="button" data-agent-action="save">保存策略上限</button><button class="btn danger" type="button" data-agent-action="disable">禁用</button><span class="muted small" data-agent-save-state></span></div>
          <div id="saved" class="target-note">保存示意。</div><div id="disable-agent" class="target-note danger-note">禁用确认示意。</div>
        </section>
        <section class="card"><h2>当前申请与执行映射</h2><table class="table"><tr><td>当前 application</td><td><a href="approval-inbox.html?app=${escapeHtml(profile.applicationId)}">${escapeHtml(profile.applicationLabel)}</a></td></tr><tr><td>授权语义</td><td>application 只能在这些上限内逐项批准；任何实际授权都按 GitHub account + 仓库/资源实例记录。批准后授权持续有效，短期 token 过期可在原授权下续签。</td></tr><tr><td>高级执行映射</td><td>${escapeHtml(profile.implementation)}</td></tr></table>
          <h3>credential rotation</h3><p class="muted">轮换后旧 credential 立即失效；新明文只显示一次。rotation 不扩大任何能力。</p><div class="row wrap"><button class="btn" type="button" data-agent-action="rotate">轮换 credential</button><button class="btn danger" type="button" data-agent-action="revoke-grants">撤销相关 grants</button></div>
          <div id="rotated" class="target-note">轮换确认示意：记录 agent_credential_rotated。</div><div id="revoke-grants" class="target-note danger-note">撤销 grants 确认示意：只影响未兑换/未过期 grant，不伪造已用 token 立即失效。</div>
        </section>
      </div>`;
    }

    function markDirty() {
      saveArmed = false;
      const saveState = root.querySelector('[data-agent-save-state]');
      if (saveState) saveState.textContent = '有未保存修改（仅浏览器 demo）';
    }

    root.addEventListener('change', (event) => {
      const el = event.target;
      if (el.matches('[data-agent-field="status"]')) {
        state[current].status = el.value;
        const chip = root.querySelector('[data-agent-status-chip]');
        if (chip) {
          chip.textContent = el.value;
          chip.className = `chip ${el.value === 'enabled' ? 'ok' : 'danger'}`;
        }
        markDirty();
      }
      if (el.matches('[data-ceiling-field]')) {
        state[current].ceiling[el.dataset.ceilingField] = el.value;
        markDirty();
      }
    });

    root.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-agent-action]');
      if (!btn) return;
      const action = btn.dataset.agentAction;
      const profile = state[current];
      if (action === 'save') {
        const risky = highRiskSelections(profile);
        if (risky.length && !saveArmed) {
          saveArmed = true;
          btn.textContent = '再次确认保存高风险上限';
          showTarget('saved', `高风险策略上限需要二次确认：${risky.map(escapeHtml).join('、')}。再次点击保存才会在 demo 中生效。`, true);
          return;
        }
        saveArmed = false;
        btn.textContent = '保存策略上限';
        persistCurrent();
        showTarget('saved', `已保存 ${profile.name} 的策略上限到浏览器内 demo 状态。实际授权仍必须由 application 逐项批准。`);
        const saveState = root.querySelector('[data-agent-save-state]');
        if (saveState) saveState.textContent = '已保存（仅浏览器 demo）';
      }
      if (action === 'disable' || action === 'rotate' || action === 'revoke-grants') {
        const confirmMeta = {
          disable: ['disable-agent', '禁用', `${profile.name} 禁用后后续 credential、grant 和 helper 请求都会失败关闭。再次点击才会执行 demo 禁用。`, '再次确认禁用'],
          rotate: ['rotated', '轮换 credential', `${profile.name} 轮换后旧 credential 会立即失效。再次点击才会执行 demo rotation。`, '再次确认轮换'],
          'revoke-grants': ['revoke-grants', '撤销相关 grants', `${profile.name} 的相关 grants 会被撤销；已签发 token 不被伪造立即失效。再次点击才会执行 demo 撤销。`, '再次确认撤销 grants']
        };
        const meta = confirmMeta[action];
        if (btn.dataset.armed !== '1') {
          btn.dataset.armed = '1';
          btn.textContent = meta[3];
          showTarget(meta[0], meta[2], true);
          return;
        }
        btn.dataset.armed = '';
        btn.textContent = meta[1];
      }
      if (action === 'disable') {
        profile.status = 'disabled';
        const statusSelect = root.querySelector('[data-agent-field="status"]');
        if (statusSelect) statusSelect.value = 'disabled';
        const chip = root.querySelector('[data-agent-status-chip]');
        if (chip) {
          chip.textContent = 'disabled';
          chip.className = 'chip danger';
        }
        persistCurrent();
        showTarget('disable-agent', `${profile.name} 已在 demo 中禁用：后续 credential、grant 和 helper 请求失败关闭。`, true);
      }
      if (action === 'rotate') {
        profile.fingerprint = 'sha256:demo-new…';
        const fp = root.querySelector('[data-agent-fingerprint]');
        if (fp) fp.textContent = profile.fingerprint;
        persistCurrent();
        showTarget('rotated', `${profile.name} 的 credential 已在 demo 中轮换：旧 credential 立即失效，新 fingerprint 已更新。`);
      }
      if (action === 'revoke-grants') {
        showTarget('revoke-grants', `${profile.name} 的相关 grants 已在 demo 中撤销；不伪造已签发 token 立即失效。`, true);
      }
    });

    render();
  }

  function initTokenGrants() {
    if (!location.pathname.endsWith('token-grants.html')) return;
    const revokeToken = linkByText('撤销选中 token');
    const revokeGrant = linkByText('撤销 active grant');
    function armThen(button, warningId, warning, doneLabel, done) {
      if (button.dataset.armed !== '1') {
        button.dataset.armed = '1';
        button.textContent = `再次确认${doneLabel}`;
        showTarget(warningId, warning, true);
        return;
      }
      button.dataset.armed = '';
      button.textContent = doneLabel;
      done();
    }
    if (revokeToken) revokeToken.addEventListener('click', (event) => {
      event.preventDefault();
      armThen(revokeToken, 'revoke-token', '撤销 token 是高风险操作；真实 GitHub revoke 语义未实测前，界面必须标注不确定结果。再次点击才会执行 demo 撤销。', '撤销选中 token', () => {
        const active = $$('.chip.ok').find((chip) => text(chip) === 'active');
        if (active) { active.textContent = 'revoked'; active.className = 'chip danger'; }
        showTarget('revoke-token', '选中 token 已在 demo 中标记为 revoked；真实 GitHub revoke 语义仍需实测确认。', true);
      });
    });
    if (revokeGrant) revokeGrant.addEventListener('click', (event) => {
      event.preventDefault();
      armThen(revokeGrant, 'revoke-grant', '撤销 active grant 会阻止后续兑换；已签发 token 不被伪造立即失效。再次点击才会执行 demo 撤销。', '撤销 active grant', () => {
        const active = $$('.chip.ok').find((chip) => text(chip) === 'active');
        if (active) { active.textContent = 'revoked'; active.className = 'chip danger'; }
        showTarget('revoke-grant', 'active grant 已在 demo 中撤销；未兑换 grant 不可再使用，已签发 token 不被伪造立即失效。', true);
      });
    });
  }

  function initReauthPages() {
    const isAgent = location.pathname.endsWith('reauth.html');
    const isManual = location.pathname.endsWith('reauth-manual.html');
    if (!isAgent && !isManual) return;
    const start = linkByText('显式启动 device flow');
    const pause = linkByText(isAgent ? '暂停该账号' : '暂停账号');
    const flowId = isAgent ? 'device-flow' : 'start-flow';
    const main = document.querySelector('main.main');
    const harness = document.createElement('div');
    harness.className = 'row wrap';
    harness.style.marginTop = '8px';
    harness.setAttribute('data-demo-harness', 'device flow 外部结果注入（真实产品里由用户在 GitHub 完成或取消授权触发）');
    harness.innerHTML = '<button class="btn" type="button" data-reauth-result="success" disabled>模拟完成</button><button class="btn danger" type="button" data-reauth-result="failure" disabled>模拟失败</button>';
    if (main) main.appendChild(harness);
    let paused = false;
    if (start) start.addEventListener('click', (event) => {
      event.preventDefault();
      if (paused) {
        showTarget(isAgent ? 'disable' : 'pause-account', '账号已暂停，不能启动新的 device flow。', true);
        return;
      }
      const target = showTarget(flowId, '');
      target.innerHTML = 'device flow 已启动：verification URI=<span class="code inline">https://github.com/login/device</span>，user code=<span class="code inline">DEMO-1234</span>。完成或取消是 GitHub 端外部事件；请使用页面底部演示控制台注入结果。';
      harness.querySelectorAll('[data-reauth-result]').forEach((btn) => { btn.disabled = false; });
    });
    document.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-reauth-result]');
      if (!btn) return;
      showTarget(flowId, btn.dataset.reauthResult === 'success' ? 'reauth_completed（demo）：refresh chain 恢复，未记录 token。' : 'reauth_failed（demo）：记录错误码，不记录秘密。', btn.dataset.reauthResult !== 'success');
    });
    if (pause) pause.addEventListener('click', (event) => {
      event.preventDefault();
      paused = true;
      start?.classList.add('is-disabled');
      showTarget(isAgent ? 'disable' : 'pause-account', '账号已在 demo 中暂停：后续授权、grant 和 helper 请求失败关闭。', true);
    });
  }

  function initCapabilityBindings() {
    if (!location.pathname.endsWith('capability-bindings.html')) return;
    const detailText = document.querySelector('[data-binding-detail-text]');
    const result = document.querySelector('[data-binding-result]');
    const capabilitySelect = document.querySelector('[data-binding-capability]');
    const scenarioSelect = document.querySelector('[data-binding-scenario]');
    const details = {
      read: '读取仓库内容：执行前验证 agent credential enabled、repo exact match、grant/token 未过期。审计事件示例：capability_execution_allowed / denied。',
      'create-branch': '创建远端分支：先验证写入能力未拒绝，再按分支黑白名单检查目标 ref；黑名单优先，force push 固定禁止。约束不通过时不得创建分支。',
      'delete-branch': '删除分支：分支名黑白名单只决定候选；merged、未更新天数、每日次数和受保护分支检查在执行时独立计算。任一条件失败即拒绝。',
      'main-protection': 'main 保护操作：broker-mediated executor 只能加强到批准模板；不得弱化、解除或绕过现有 protection/ruleset。无法确认当前状态时显示不可用。',
      'merge-pr': 'merge PR：执行时重新查询 CI。只有 CI green 才允许；无 CI、CI 非绿或查询失败都拒绝。broker 不保证 review 质量或 CI 覆盖质量。',
      'create-repo': '创建仓库资源：每个 new-repo-N 独立验证名称、可见性、初始化 main 和 main protection。公开仓库必须有显式确认；protection 失败时标记未安全就绪。'
    };
    document.addEventListener('click', (event) => {
      const detailButton = event.target.closest('[data-binding-detail]');
      if (detailButton && detailText) {
        const key = detailButton.dataset.bindingDetail;
        detailText.textContent = details[key] || details.read;
        $$('[data-binding-row]').forEach((row) => row.classList.toggle('emph', row.dataset.bindingRow === key));
      }
      const simulate = event.target.closest('[data-binding-simulate]');
      if (!simulate || !result || !capabilitySelect || !scenarioSelect) return;
      const capability = capabilitySelect.value;
      const scenario = scenarioSelect.value;
      const labels = {
        'create-branch': '创建远端分支',
        'delete-branch': '删除分支',
        'merge-pr': 'merge PR',
        'create-repo': '创建仓库资源'
      };
      const label = labels[capability] || capability;
      result.classList.toggle('danger-note', scenario !== 'allowed');
      if (scenario === 'allowed') {
        const suffix = capability === 'merge-pr' ? '执行时 CI green，允许本次 merge。' : capability === 'create-repo' ? '名称、可见性、初始化和 protection 链均满足，允许按步骤执行。' : '资源、分支名和执行约束均满足，允许执行。';
        result.textContent = `允许执行（demo）：${label} — ${suffix}`;
      } else if (scenario === 'violation') {
        const reason = capability === 'merge-pr' ? 'CI 非绿或无 CI，拒绝 merge。' : capability === 'create-repo' ? '公开仓库未确认或 protection 链不完整，拒绝创建/标记未安全就绪。' : '命中黑名单、默认拒绝或独立删除条件不满足，拒绝执行。';
        result.textContent = `拒绝执行（demo）：${label} — ${reason}`;
      } else {
        result.textContent = `失败关闭（demo）：${label} — 执行时无法验证约束或系统状态，不能用更宽权限替代，必须显示不可用/拒绝。`;
      }
    });
  }

  function initStatesPage() {
    if (!location.pathname.endsWith('states.html')) return;
    const main = document.querySelector('main.main');
    if (!main || document.getElementById('state-simulator')) return;
    const card = document.createElement('div');
    card.className = 'card';
    card.id = 'state-simulator';
    card.setAttribute('data-demo-harness', '异常状态场景注入（真实产品里这些状态由后端/GitHub/secret store 事件触发）');
    card.style.marginTop = '16px';
    card.innerHTML = `<h2>异常状态转换模拟</h2>
      <div class="muted small">选择一种异常并执行本地 demo 转换；这些状态只用于评审失败关闭和显式确认语义。</div>
      <div class="grid cols4" style="margin-top:12px">
        <button class="btn" type="button" data-state-case="reauth">reauth_required</button>
        <button class="btn" type="button" data-state-case="policy">policy denied</button>
        <button class="btn" type="button" data-state-case="secret">本地凭据存储锁定</button>
        <button class="btn danger" type="button" data-state-case="revoke">revoke 确认</button>
      </div>
      <div data-state-detail style="margin-top:12px"></div>`;
    main.appendChild(card);
    const detail = card.querySelector('[data-state-detail]');
    const scenarios = {
      reauth: {
        title: 'reauth_required',
        body: 'refresh chain 失效时不能自动继续。用户必须显式启动 device flow；完成前授权、grant 和 helper 请求失败关闭。',
        actions: '<button class="btn" type="button" data-state-action="reauth-start">启动 device flow</button><button class="btn" type="button" data-state-action="reauth-complete">模拟完成</button><button class="btn danger" type="button" data-state-action="fail">模拟失败</button>'
      },
      policy: {
        title: 'policy denied',
        body: '请求超出批准边界时不 mint token，也不允许用更宽权限替代。用户可以查看原因、降权重试或拒绝。',
        actions: '<button class="btn" type="button" data-state-action="policy-detail">查看原因</button><button class="btn" type="button" data-state-action="policy-downgrade">降权重试</button><button class="btn danger" type="button" data-state-action="fail">拒绝</button>'
      },
      secret: {
        title: '本地凭据存储锁定/错误',
        body: '本地凭据存储不可用时不回退 plaintext，不打印秘密；用户可重试或暂停账号并排障。',
        actions: '<button class="btn" type="button" data-state-action="secret-retry">重试解锁</button><button class="btn danger" type="button" data-state-action="secret-pause">暂停账号</button><a class="btn" href="manual-mode.html">去人工模式排障</a>'
      },
      revoke: {
        title: 'revoke 二次确认',
        body: 'revoke grant 与 revoke token 是不同动作。高风险 revoke 必须显式二次确认，并写审计。',
        actions: '<button class="btn danger" type="button" data-state-action="revoke-arm">第一次确认</button><button class="btn" type="button" data-state-action="cancel">取消</button>'
      }
    };
    function render(caseName, result) {
      const item = scenarios[caseName];
      detail.innerHTML = `<div class="banner ${caseName === 'revoke' ? 'danger' : 'info'}"><strong>${item.title}</strong></div><p class="muted">${item.body}</p><div class="row wrap">${item.actions}</div>${result ? `<div class="target-note ${result.danger ? 'danger-note' : ''}" style="display:block;margin-top:10px">${result.text}</div>` : ''}`;
    }
    let revokeArmed = false;
    card.addEventListener('click', (event) => {
      const caseBtn = event.target.closest('[data-state-case]');
      if (caseBtn) {
        revokeArmed = false;
        render(caseBtn.dataset.stateCase);
        return;
      }
      const action = event.target.closest('[data-state-action]');
      if (!action) return;
      const kind = action.dataset.stateAction;
      const current = detail.querySelector('strong')?.textContent || '';
      const map = {
        'reauth-start': ['device flow 已启动（demo）；等待用户完成外部授权。', false],
        'reauth-complete': ['reauth_completed（demo）；refresh chain 恢复，未记录 token。', false],
        'policy-detail': ['拒绝原因：请求超出该 agent 已批准能力上限；未 mint token。', true],
        'policy-downgrade': ['已生成降权重试预览（demo）；仍需用户重新确认。', false],
        'secret-retry': ['本地凭据存储重试成功（demo）；未显示任何秘密材料。', false],
        'secret-pause': ['账号已暂停（demo）；后续凭据请求失败关闭。', true],
        cancel: ['操作已取消；未产生 revoke。', false]
      };
      if (kind === 'revoke-arm') {
        if (!revokeArmed) {
          revokeArmed = true;
          render('revoke', { text: '第一次确认已记录。再次点击第一次确认按钮才会执行 demo revoke。', danger: true });
          const btn = detail.querySelector('[data-state-action="revoke-arm"]');
          if (btn) btn.textContent = '再次确认执行 revoke';
          return;
        }
        render('revoke', { text: 'revoke 已执行（demo）；审计事件已记录。已签发 token 是否立即失效按真实 GitHub revoke 语义显示，不夸大。', danger: true });
        return;
      }
      if (kind === 'fail') {
        const caseKey = Object.keys(scenarios).find((key) => scenarios[key].title === current) || 'reauth';
        render(caseKey, { text: `${current}：操作失败/被拒绝（demo），保持失败关闭。`, danger: true });
        return;
      }
      const result = map[kind];
      if (!result) return;
      const caseName = kind.startsWith('secret') ? 'secret' : kind.startsWith('policy') ? 'policy' : 'reauth';
      render(caseName, { text: result[0], danger: result[1] });
    });
    render('reauth');
  }

  function initHashDemoFallback() {
    document.addEventListener('click', (event) => {
      if (event.defaultPrevented) return;
      const link = event.target.closest('a.btn[href^="#"]');
      if (!link) return;
      const id = link.getAttribute('href').slice(1);
      const target = document.getElementById(id);
      if (!target || !target.classList.contains('target-note')) return;
      event.preventDefault();
      if (!target.dataset.originalText) target.dataset.originalText = target.textContent;
      target.style.display = 'block';
      if (!target.textContent.includes('本地 demo 状态')) {
        target.textContent = `${target.dataset.originalText}（本地 demo 状态已触发，未持久化）。`;
      }
    });
  }

  function initBootstrap() {
    if (!location.pathname.endsWith('repository-bootstrap.html')) return;
    const table = $$('table').find((t) => text(t).includes('创建 new-repo-1（按批准可见性）'));
    if (!table || table.dataset.ready) return;
    table.dataset.ready = '1';
    const rows = $$('tr', table).slice(1);
    const controls = [];
    rows.slice(0, 3).forEach((tr, index) => {
      const cell = tr.cells[1];
      const select = document.createElement('select');
      select.innerHTML = '<option>允许</option><option selected>拒绝</option>';
      select.dataset.step = String(index);
      cell.textContent = '';
      cell.appendChild(select);
      controls.push(select);
    });
    const result = document.createElement('div');
    result.className = 'target-note';
    result.style.display = 'block';
    table.parentElement.appendChild(result);
    const repoName = document.querySelector('[data-repo-name]');
    const repoNameNote = repoName ? noteInCell(repoName.closest('td'), 'repo-name') : null;
    const visibility = document.querySelector('[data-repo-visibility]');
    const publicConfirm = document.querySelector('[data-public-confirm]');
    const save = document.querySelector('[data-bootstrap-save]');
    try {
      const saved = JSON.parse(sessionStorage.getItem(BOOTSTRAP_STORAGE_KEY) || 'null');
      if (saved) {
        if (repoName && saved.name) repoName.value = saved.name;
        if (visibility) visibility.value = saved.visibility === '公开' ? '公开（高风险，需确认）' : '私有';
        if (publicConfirm) publicConfirm.checked = Boolean(saved.publicConfirmed);
        [['createDecision', 0], ['initializeDecision', 1], ['protectDecision', 2]].forEach(([key, index]) => {
          if (saved[key] && controls[index]) controls[index].value = saved[key].includes('拒绝') ? '拒绝' : '允许';
        });
      }
    } catch (_) { /* invalid demo state is ignored */ }
    if (repoName) repoName.addEventListener('input', update);
    if (visibility) visibility.addEventListener('change', update);
    if (publicConfirm) publicConfirm.addEventListener('change', update);
    const buttons = document.createElement('div');
    buttons.className = 'row wrap';
    buttons.style.marginTop = '10px';
    buttons.setAttribute('data-demo-harness', '仓库创建外部结果注入（真实产品里由 GitHub/executor 执行结果触发）');
    buttons.innerHTML = '<button class="btn" type="button" data-sim="success">模拟全部成功</button><button class="btn danger" type="button" data-sim="protect-fail">模拟 protection 失败</button><button class="btn danger" type="button" data-sim="direct-push">模拟直接 push main</button>';
    table.parentElement.appendChild(buttons);

    function invalidNameNow() {
      return repoName && !/^agent-exp-[a-z0-9][a-z0-9-]*$/.test(repoName.value.trim());
    }

    function isPublicNow() {
      return visibility && visibility.value.includes('公开');
    }

    function publicUnconfirmedNow() {
      return isPublicNow() && !(publicConfirm && publicConfirm.checked);
    }

    function update() {
      const invalidName = invalidNameNow();
      const isPublic = isPublicNow();
      const publicMissing = publicUnconfirmedNow();
      if (repoName) {
        repoName.classList.toggle('invalid', Boolean(invalidName));
        repoNameNote.textContent = invalidName ? '仓库名不符合批准的 agent-exp-* 约束，不能继续授权。' : '仓库名符合 agent-exp-* 命名约束。';
        repoNameNote.className = invalidName ? 'field-note danger-text small' : 'field-note muted small';
      }
      if (publicConfirm) {
        publicConfirm.disabled = !isPublic;
        if (!isPublic) publicConfirm.checked = false;
      }
      const invalidConfig = Boolean(invalidName || publicMissing);
      controls[0].disabled = false;
      const createDenied = controls[0].value.includes('拒绝');
      if (createDenied) {
        controls[1].value = '拒绝';
        controls[2].value = '拒绝';
      }
      const chainUnavailable = invalidConfig || createDenied;
      controls[1].disabled = chainUnavailable;
      controls[2].disabled = chainUnavailable;
      const highRisk = isPublic;
      result.className = invalidConfig || createDenied || controls[2].value.includes('拒绝') || highRisk ? 'target-note danger-note' : 'target-note';
      if (invalidName) result.textContent = '仓库名不符合约束：不能批准创建，后续初始化推送和 protection 步骤也不可用。';
      else if (publicMissing) result.textContent = '公开仓库会公开暴露内容：必须勾选“明确允许创建公开仓库”后才能继续。';
      else if (createDenied) result.textContent = '创建仓库被拒绝后，后续初始化推送和 protection 步骤均不可用。';
      else if (controls[2].value.includes('拒绝')) result.textContent = '高风险：拒绝保护 main 时，仓库不应被视为安全就绪；后续写 main 能力必须不可用。';
      else if (isPublic) result.textContent = '高风险配置：允许创建公开仓库。公开范围和 main 保护会随统一审批一起确认。';
      else result.textContent = '当前链路允许：创建 new-repo-1 → 初始推送 → 应用该仓库的 main 保护。';
    }

    function validationMessage() {
      if (controls[0].value.includes('拒绝')) return '';
      if (invalidNameNow()) return '不能保存：仓库名不符合 agent-exp-* 约束。';
      if (publicUnconfirmedNow()) return '不能保存：公开仓库必须显式确认。';
      return '';
    }

    if (save) save.addEventListener('click', () => {
      const message = validationMessage();
      if (message) {
        showTarget('bootstrap-save-error', message, true);
        return;
      }
      const payload = {
        resourceId: 'new-repo-1',
        name: repoName ? repoName.value.trim() : '',
        visibility: isPublicNow() ? '公开' : '私有',
        publicConfirmed: Boolean(publicConfirm && publicConfirm.checked),
        createDecision: controls[0].value,
        initializeDecision: controls[1].value,
        protectDecision: controls[2].value
      };
      try { sessionStorage.setItem(BOOTSTRAP_STORAGE_KEY, JSON.stringify(payload)); } catch (_) { /* demo can still navigate back */ }
      window.location.href = 'repo-capabilities.html?repo=repo-a#new-repository-resources';
    });

    controls.forEach((control) => control.addEventListener('change', update));
    buttons.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-sim]');
      if (!btn) return;
      if (btn.dataset.sim === 'success') result.textContent = '成功状态：仓库已创建，main 已初始化，protection 已应用；后续 main 只能通过 PR 修改。';
      if (btn.dataset.sim === 'protect-fail') result.textContent = '部分失败：仓库已创建但 protection 失败。系统必须标记“未安全就绪”，不得继续授予写 main 能力。';
      if (btn.dataset.sim === 'direct-push') result.textContent = '直接 push main 被拒绝：该仓库只允许通过 PR 修改 main。';
    });
    update();
  }


  function initDemoConsole() {
    const harnessNodes = Array.from(document.querySelectorAll('[data-demo-harness]'));
    const style = document.createElement('style');
    style.textContent = `
      body{padding-bottom:46px}
      .demo-console{position:fixed;left:0;right:0;bottom:0;z-index:9999}
      .dc-bar{background:#1b1f27;color:#e6e9ef;display:flex;align-items:center;gap:10px;padding:7px 14px;font-size:12px;border-top:2px solid #f0b429}
      .dc-bar b{color:#f0b429}
      .dc-badge{background:#f0b429;color:#1b1f27;border-radius:10px;padding:1px 8px;font-weight:600;font-size:11px}
      .dc-toggle{margin-left:auto;background:#394052;color:#e6e9ef;border:1px solid #566078;border-radius:5px;padding:3px 10px;cursor:pointer;font-size:12px}
      .dc-drawer{background:#232836;color:#dfe4ee;max-height:48vh;overflow:auto;padding:12px 16px;display:none;border-top:1px solid #394052}
      .demo-console.open .dc-drawer{display:block}
      .dc-section{margin-bottom:12px;padding:10px 12px;border:1px dashed #4a5468;border-radius:8px;background:#1e2330}
      .dc-label{font-size:11px;color:#f0b429;margin-bottom:8px}
      .dc-note{font-size:11px;color:#9aa3b5;margin-top:8px}
      .dc-global{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
      .dc-link{color:#f8d47a;text-decoration:none;border:1px solid #6b5a2b;border-radius:5px;padding:3px 8px;background:#2a2418}
      .dc-link:hover{border-color:#f0b429}
      .dc-reset{background:#7a2630;color:#f2d7da;border:1px solid #a04050;border-radius:5px;padding:4px 10px;cursor:pointer;font-size:12px}
      .dc-placeholder{margin:10px 0;padding:8px 10px;border:1px dashed #b6bec9;border-radius:6px;color:#5b6472;font-size:12px;background:#f7f8fa}
      .dc-drawer .card{margin:0}
    `;
    document.head.appendChild(style);

    const root = document.createElement('div');
    root.className = 'demo-console';
    const count = harnessNodes.length;
    root.innerHTML = `<div class="dc-bar"><b>演示控制台</b><span>非产品 UI：演示注入、评审页面导航与重置</span><span class="dc-badge">本页 ${count} 组演示控制</span><button class="dc-toggle" type="button">展开</button></div><div class="dc-drawer"></div>`;
    document.body.appendChild(root);
    const drawer = root.querySelector('.dc-drawer');
    const toggle = root.querySelector('.dc-toggle');

    const openKey = 'gtbDemoConsoleOpen';
    const setOpen = (open) => {
      root.classList.toggle('open', open);
      toggle.textContent = open ? '收起' : '展开';
      sessionStorage.setItem(openKey, open ? '1' : '0');
    };
    toggle.addEventListener('click', () => setOpen(!root.classList.contains('open')));
    if (sessionStorage.getItem(openKey) === '1') setOpen(true);

    harnessNodes.forEach((node) => {
      const label = node.getAttribute('data-demo-harness') || '演示控制';
      const section = document.createElement('div');
      section.className = 'dc-section';
      const head = document.createElement('div');
      head.className = 'dc-label';
      head.textContent = label;
      const placeholder = document.createElement('div');
      placeholder.className = 'dc-placeholder';
      placeholder.textContent = '此处的演示控制已移至页面底部「演示控制台」——它不是真实产品 UI，而是对 GitHub 回调/外部事件的模拟。';
      node.parentNode.insertBefore(placeholder, node);
      section.appendChild(head);
      section.appendChild(node);
      drawer.appendChild(section);
    });

    const globalSection = document.createElement('div');
    globalSection.className = 'dc-section';
    globalSection.innerHTML = '<div class="dc-label">全局演示控制与评审导航</div><div class="dc-global"><span class="dc-note">演示页面：</span><a class="dc-link" href="index.html">评审索引</a><a class="dc-link" href="access-model.html">授权/续期模型</a><a class="dc-link" href="states.html">异常状态目录</a><button class="dc-reset" type="button" data-demo-reset>清空全部 demo 状态并重置页面</button><span class="dc-note">清除浏览器内登录态/设置状态，相当于重新开始演示。种子数据（审批申请、agent、审计事件）是静态高保真示例内容，代表真实产品里由 agent/后端产生的数据，不属于可交互演示控制。</span></div>';
    drawer.appendChild(globalSection);
    globalSection.querySelector('[data-demo-reset]').addEventListener('click', () => {
      const keys = [];
      for (let i = 0; i < sessionStorage.length; i += 1) keys.push(sessionStorage.key(i));
      keys.forEach((k) => { if (k && k.startsWith('gtb')) sessionStorage.removeItem(k); });
      const localKeys = [];
      for (let i = 0; i < localStorage.length; i += 1) localKeys.push(localStorage.key(i));
      localKeys.forEach((k) => { if (k && k.startsWith('gtb')) localStorage.removeItem(k); });
      sessionStorage.removeItem(openKey);
      window.location.reload();
    });
  }


  function initExplainCollapse() {
    const style = document.createElement('style');
    style.textContent = `
      .xinfo{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;border:1px solid #7d8aa5;color:#5b6b8c;background:#eef2f9;font-size:11px;font-weight:700;cursor:pointer;margin:2px 0;user-select:none;font-family:inherit}
      .xinfo:hover{background:#dce6f7}
      .xinfo.on{background:#2f5fd0;color:#fff;border-color:#2f5fd0}
      .xwrap{margin:8px 0}
      .explain-hidden{display:none!important}
    `;
    document.head.appendChild(style);
    // collapse all banner.info explanations + elements explicitly tagged data-explain
    const nodes = Array.from(document.querySelectorAll('.banner.info, [data-explain]'));
    nodes.forEach((node) => {
      if (node.closest('.dc-drawer') || node.dataset.xdone) return;
      node.dataset.xdone = '1';
      const icon = document.createElement('button');
      icon.type = 'button';
      icon.className = 'xinfo';
      icon.textContent = 'i';
      icon.title = '设计说明（点击展开/收起）';
      const wrap = document.createElement('div');
      wrap.className = 'xwrap';
      node.parentNode.insertBefore(wrap, node);
      wrap.appendChild(icon);
      wrap.appendChild(node);
      node.classList.add('explain-hidden');
      icon.addEventListener('click', () => {
        const hidden = node.classList.toggle('explain-hidden');
        icon.classList.toggle('on', !hidden);
      });
    });
  }

  function initOnboarding() {
    if (!location.pathname.endsWith('dashboard.html')) return;
    const main = document.querySelector('main.main');
    if (!main) return;
    let credState = {};
    try { credState = JSON.parse(sessionStorage.getItem(CREDENTIAL_SETUP_KEY) || '{}'); } catch (_) { credState = {}; }
    const dismissed = sessionStorage.getItem('gtbOnboardDismissed') === '1';
    const steps = [
      { n: 1, title: '确认本地存储', desc: '确认 SQLite 存放位置和 master key 的 WCM 凭据名称；Broker 随后自动初始化加密保护。这是一切凭据功能的前置。', href: 'settings-agent.html', done: !!credState.storageConfirmed },
      { n: 2, title: '引导创建 GitHub App', desc: '指定目标账号后，Broker 生成 manifest，你在 GitHub 页面确认创建；秘密材料自动加密保存。每个 GitHub 账号各做一次。', href: 'settings-agent.html', done: !!credState.appRegistered },
      { n: 3, title: '安装 App 并完成授权', desc: '在 GitHub 页面安装 App、选择仓库，并完成 device flow 授权；之后 refresh chain 持续有效，无需重复操作。', href: 'settings-agent.html', done: credState.installationState === 'completed' },
      { n: 4, title: '生成授权码分发给 agent', desc: 'agent 首次接入时，你生成一次性短寿命授权码交给它；agent 用它注册 credential 并提交权限申请。', href: 'authorization-code.html', done: false },
      { n: 5, title: '审批 agent 权限申请', desc: '审批形成持久授权；之后 agent 每次执行只需申请短期 token，过期自动续签，不用再打扰你。', href: 'approval-inbox.html', done: false },
    ];
    const doneCount = steps.filter((x) => x.done).length;
    const card = document.createElement('div');
    card.className = 'card emph';
    card.style.marginTop = '16px';
    card.innerHTML = `<div class="between"><h2>首次使用引导</h2><span class="chip ${doneCount >= 3 ? 'ok' : 'warn'}">${doneCount}/${steps.length} 已就绪</span></div><p class="muted small">按顺序完成一次即可；每步说明它做什么、为什么需要。完成后 Broker 进入“agent 申请 → 你审批 → 持续有效”的日常状态。</p>` + steps.map((st) => `<div class="row" style="align-items:center;gap:10px;padding:7px 0;border-top:1px solid #e6e9f0"><span class="chip ${st.done ? 'ok' : ''}" style="min-width:26px;text-align:center">${st.done ? '✓' : st.n}</span><div style="flex:1"><b>${st.title}</b><span class="muted small"> — ${st.desc}</span></div><a class="btn smallbtn" href="${st.href}">前往</a></div>`).join('') + '<div class="row" style="margin-top:8px"><button class="btn ghost smallbtn" type="button" data-onboard-dismiss>收起引导</button></div>';
    card.querySelector('[data-onboard-dismiss]').addEventListener('click', () => {
      sessionStorage.setItem('gtbOnboardDismissed', '1');
      card.style.display = 'none';
    });
    if (dismissed) {
      const link = document.createElement('div');
      link.innerHTML = '<a href="#" style="font-size:12px" data-onboard-show>显示首次使用引导</a>';
      link.querySelector('[data-onboard-show]').addEventListener('click', (e) => {
        e.preventDefault();
        sessionStorage.removeItem('gtbOnboardDismissed');
        window.location.reload();
      });
      main.insertBefore(link, main.children[1] || null);
      return;
    }
    main.insertBefore(card, main.children[1] || null);
  }

  function initSeedBadges() {
    const seedHeadings = new Set([
      '系统状态', '最近事件', 'Devin Coding Agent', 'Local CLI Agent', 'Research Bot',
      'agent 申请说明', '仓库资源能力授权', 'octo/repo-a', 'acme/repo-b', 'octo/repo-c',
      '待创建仓库资源', '仓库切换', '事件列表', 'policy denied 详情', 'token issue 元数据',
      '审批决定详情', 'merge CI gate 详情', 'github.com / octo', 'gh-token-broker-dev / octo',
      'gh-token-broker-octo', 'gh-token-broker-acme', 'App 详情', 'Scoped token inventory',
      'Grant lifecycle', '正确生命周期', '多 GitHub account', '与其他凭证的边界',
      '空状态', 'policy denied', '本地凭据存储错误', 'revoke 确认', '新授权码',
      '凭据链状态'
    ]);
    $$('.card').forEach((card) => {
      const heading = card.querySelector('h2');
      if (!heading || heading.querySelector('.seed-badge')) return;
      const label = heading.textContent.replace('示例数据', '').trim();
      if (!seedHeadings.has(label)) return;
      heading.insertAdjacentHTML('beforeend', ' <span class="chip warn seed-badge">示例数据</span>');
    });
    function addContainerBadge(card) {
      if (!card || card.querySelector('.seed-badge')) return;
      card.insertAdjacentHTML('afterbegin', '<div class="row" style="justify-content:flex-end"><span class="chip warn seed-badge">示例数据</span></div>');
    }
    if (location.pathname.endsWith('dashboard.html')) {
      $$('.metric').forEach((metric) => addContainerBadge(metric.closest('.card')));
    }
    if (location.pathname.endsWith('agents.html')) {
      addContainerBadge(document.querySelector('main .card'));
    }
    if (location.pathname.endsWith('audit-manual.html')) {
      $$('.card').forEach((card) => {
        if (!card.querySelector('h2') && card.querySelector('table')) addContainerBadge(card);
      });
    }
    if (!initSeedBadges.wired) {
      initSeedBadges.wired = true;
      document.addEventListener('click', (event) => {
        if (event.target.closest('[data-application-link], [data-repo-tab]')) {
          setTimeout(initSeedBadges, 0);
        }
      });
    }
  }


  document.addEventListener('DOMContentLoaded', () => {
    if (!initAuthGuard()) return;
    initLoginPage();
    initPartialApproval();
    initRepoCapabilities();
    initBranchRules();
    initBootstrap();
    initAuthorizationCode();
    initApprovalInbox();
    initAccessModelPage();
    initAuditFilters();
    initSettingsPages();
    initGithubApps();
    initAgentsPages();
    initTokenGrants();
    initReauthPages();
    initCapabilityBindings();
    initStatesPage();
    initHashDemoFallback();
    initDemoConsole();
    initExplainCollapse();
    initOnboarding();
    initSeedBadges();
  });
})();
