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
  const BOOTSTRAP_DECISIONS_KEY = 'gtbDemoBootstrapDecisions';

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
    const row = $$('tr').find((tr) => text(tr.cells && tr.cells[0]) === `octo/${repo}`);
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
    const state = {};

    function chooseOption(row, preferred) {
      const select = row && row.querySelector('select');
      if (!select) return;
      const option = Array.from(select.options).find((opt) => preferred.some((part) => opt.textContent.includes(part)));
      if (option) select.value = option.value;
    }

    function applyUpperBounds(section) {
      const rows = capabilityRows(section);
      chooseOption(rows['写入分支'], ['所有分支']);
      chooseOption(rows['删除分支'], ['所有分支']);
      chooseOption(rows['Merge Pull Request'], ['直接允许']);
      chooseOption(rows['创建/更新 Pull Request'], ['允许']);
      chooseOption(rows['Issues'], ['读写']);
    }

    function upperWarning(section) {
      let warning = section.querySelector('[data-upper-warning]');
      if (!warning) {
        warning = document.createElement('div');
        warning.dataset.upperWarning = '1';
        warning.className = 'banner danger';
        warning.style.marginTop = '10px';
        const firstTable = section.querySelector('table');
        firstTable.parentElement.insertBefore(warning, firstTable.nextSibling);
      }
      return warning;
    }

    function updateRepo(repo) {
      const section = document.getElementById(repo);
      if (!section) return;
      const decision = section.querySelector('select');
      const rows = capabilityRows(section);
      const rejected = decision.value.includes('拒绝');
      const upper = decision.value.includes('按申请上限');
      section.classList.toggle('is-disabled', rejected);
      setControlsDisabled(section, rejected, decision);
      const warning = upperWarning(section);
      warning.style.display = upper && !rejected ? 'block' : 'none';
      warning.textContent = '按申请上限批准会把各项能力扩大到 agent 申请的上限；旧约束确认失效，必须逐项重新确认。';

      Object.entries(rows).forEach(([label, row]) => {
        const control = row.querySelector('select');
        const constraintCell = row.cells[3] || row.cells[row.cells.length - 1];
        const note = noteInCell(constraintCell, `${repo}-${label}`);
        if (!control) return;
        const denied = isDeniedValue(control.value);
        constraintCell.classList.toggle('constraint-off', denied);
        $$('input,select,button', constraintCell).forEach((el) => {
          el.disabled = denied || rejected;
        });
        if (label === '写入分支') {
          if (control.value.includes('拒绝')) note.textContent = '已拒绝写入；branch pattern、数量限制和 force-push 约束均不适用。';
          else if (control.value.includes('所有分支')) note.textContent = '高风险扩大：黑名单仍应保留 main/release/*，且必须重新确认。';
          else note.textContent = `写入范围：${control.value}；默认拒绝，黑名单优先。详细规则在分支规则编辑器中调整。`;
        }
        if (label === '删除分支') {
          if (control.value.includes('拒绝')) note.textContent = '已拒绝删除分支。';
          else if (control.value.includes('所有分支')) note.textContent = '高风险扩大：删除黑名单仍优先，且必须重新确认。';
          else note.textContent = '删除仅允许命中白名单且满足 merged/age/count 条件；protected/default branch 永远禁止。';
        }
        if (label === 'Merge Pull Request') {
          if (isDeniedValue(control.value)) note.textContent = '禁止 agent 自动 merge。';
          else if (control.value.includes('直接')) note.textContent = '高风险：直接 merge 不经过 CI-green gate。';
          else note.textContent = '仅 CI 绿允许 merge；无 CI、CI 非绿或查询失败均拒绝。broker 不保证 CI 质量。';
        }
      });

      const prRow = rows['创建/更新 Pull Request'];
      let prOk = true;
      if (prRow) {
        const input = prRow.querySelector('input');
        if (input) {
          const note = noteInCell(input.closest('td'), `${repo}-pr-limit`);
          prOk = validatePositiveInt(input, note, '打开 PR 数量上限');
        }
      }

      const summary = findOverviewCell(repo);
      if (summary) {
        if (rejected) summary.textContent = '无能力，不创建授权';
        else {
          const write = rows['写入分支'] ? rows['写入分支'].querySelector('select').value : '—';
          const del = rows['删除分支'] ? rows['删除分支'].querySelector('select').value : '—';
          const merge = rows['Merge Pull Request'] ? rows['Merge Pull Request'].querySelector('select').value : '—';
          summary.textContent = `写：${write}；删：${del}；merge：${merge}`;
        }
      }
      state[repo] = { rejected, prOk };
    }

    repos.forEach((repo) => {
      const section = document.getElementById(repo);
      if (!section) return;
      const decision = section.querySelector('select');
      decision.addEventListener('change', () => {
        if (decision.value.includes('按申请上限')) applyUpperBounds(section);
        updateRepo(repo);
      });
      section.addEventListener('change', () => updateRepo(repo));
      section.addEventListener('input', () => updateRepo(repo));
      updateRepo(repo);
    });

    function initRepositoryManagement() {
      const section = document.getElementById('repository-management');
      if (!section) return;
      const createRow = rowByLabel(section, '创建仓库');
      const protectRow = rowByLabel(section, '为新仓库保护 main');
      const existingRow = rowByLabel(section, '为既有仓库保护 main');
      if (!createRow || !protectRow || !existingRow) return;
      const createSel = createRow.cells[3].querySelector('select');
      const protectSel = protectRow.cells[3].querySelector('select');
      const existingSel = existingRow.cells[3].querySelector('select');
      let note = section.querySelector('[data-mgmt-note]');
      if (!note) {
        note = document.createElement('div');
        note.dataset.mgmtNote = '1';
        note.className = 'target-note';
        note.style.display = 'block';
        section.querySelector('table').after(note);
      }
      function update() {
        const createDenied = createSel.value.includes('拒绝');
        protectSel.disabled = createDenied;
        createRow.cells[4].textContent = createDenied ? '禁止创建仓库' : 'agent 可请求创建；不能删除';
        protectRow.cells[4].textContent = createDenied ? '创建被拒绝后不可用' : protectSel.value.includes('拒绝') ? '仓库存在但未安全就绪' : 'main 默认受保护';
        if (createDenied) {
          note.className = 'target-note danger-note';
          note.textContent = '创建仓库被拒绝后，“为新仓库保护 main”作为后续步骤自动禁用。';
        } else if (protectSel.value.includes('拒绝')) {
          note.className = 'target-note danger-note';
          note.textContent = '高风险：允许创建仓库但拒绝保护 main 时，仓库不得被视为安全就绪；写 main 能力必须保持不可用。';
        } else if (existingSel.value.includes('允许')) {
          note.className = 'target-note danger-note';
          note.textContent = '为既有仓库修改 protection 是高风险操作：只允许加强到批准模板，且必须先读取当前状态。';
        } else {
          note.className = 'target-note';
          note.textContent = '当前链式授权一致：创建仓库后必须为本次创建的仓库保护 main。';
        }
        try {
          sessionStorage.setItem(BOOTSTRAP_DECISIONS_KEY, JSON.stringify({ createDecision: createSel.value, protectDecision: protectSel.value }));
        } catch (_) { /* local demo can continue without session storage */ }
      }
      section.addEventListener('change', update);
      update();
    }

    function initMergeGateSimulator() {
      const repoC = document.getElementById('repo-c');
      if (!repoC || document.getElementById('merge-gate-simulator')) return;
      const card = document.createElement('div');
      card.className = 'card';
      card.id = 'merge-gate-simulator';
      card.style.marginTop = '16px';
      card.innerHTML = '<h2>merge CI-green gate 实时模拟</h2><div class="grid cols2"><div><label class="muted small">CI 状态</label><select id="ci-state"><option selected>CI 绿</option><option>没有 CI</option><option>CI 非绿</option><option>CI 状态查询失败</option></select></div><div><label class="muted small">模拟结果</label><div id="merge-gate-result" class="banner info">等待计算</div></div></div><div class="muted small" style="margin-top:8px">该模拟使用 repo-c 当前 merge 授权选择；broker 不评价 CI 质量，只执行明确门禁。</div>';
      repoC.parentElement.after(card);
      const ci = card.querySelector('#ci-state');
      const result = card.querySelector('#merge-gate-result');
      function update() {
        const row = rowByLabel(repoC, 'Merge Pull Request');
        const decision = row ? row.querySelector('select').value : '';
        let allowed = false;
        let reason = '';
        if (isDeniedValue(decision)) reason = 'merge 能力已被禁止。';
        else if (decision.includes('直接')) {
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
      card.addEventListener('change', update);
      repoC.addEventListener('change', update);
      update();
    }

    function applySavedSubconfigs() {
      const management = document.getElementById('repository-management');
      if (management) {
        let bootstrap = null;
        try { bootstrap = JSON.parse(sessionStorage.getItem(BOOTSTRAP_STORAGE_KEY) || 'null'); } catch (_) { bootstrap = null; }
        if (bootstrap) {
          const createRow = rowByLabel(management, '创建仓库');
          const protectRow = rowByLabel(management, '为新仓库保护 main');
          const count = Number.isInteger(bootstrap.count) && bootstrap.count > 0 ? bootstrap.count : 1;
          const visibility = bootstrap.visibility === '公开' ? '公开（已显式确认）' : '私有';
          if (createRow) {
            createRow.cells[2].textContent = `最多 ${count} 个；${visibility}；名称需符合 agent-exp-*`;
            const select = createRow.cells[3].querySelector('select');
            if (select) select.value = bootstrap.createDecision && bootstrap.createDecision.includes('拒绝') ? '拒绝' : '允许';
          }
          if (protectRow) {
            const select = protectRow.cells[3].querySelector('select');
            if (select) select.value = bootstrap.protectDecision && bootstrap.protectDecision.includes('拒绝') ? '拒绝' : '允许';
          }
          const status = management.querySelector('[data-bootstrap-status]');
          if (status) status.textContent = `已从子配置页载入：${visibility}，最多 ${count} 个，仓库名 ${bootstrap.name || '(未填写)'}。保存仍只在浏览器内 demo 生效。`;
          const overview = document.querySelector('[data-bootstrap-overview]');
          if (overview) overview.textContent = `最多 ${count} 个；${visibility}；main 禁止直接 push，只能 PR`;
        }
      }
      const branchCard = document.getElementById('branch-rules');
      if (branchCard) {
        let branchState = null;
        try { branchState = JSON.parse(sessionStorage.getItem(BRANCH_STORAGE_KEY) || 'null'); } catch (_) { branchState = null; }
        if (branchState && (branchState['repo-a'] || branchState['repo-c'])) {
          let note = branchCard.querySelector('[data-branch-import]');
          if (!note) {
            note = document.createElement('div');
            note.dataset.branchImport = '1';
            note.className = 'target-note';
            note.style.display = 'block';
            branchCard.appendChild(note);
          }
          const repos = ['repo-a', 'repo-c'].filter((repoName) => branchState[repoName]).join('、');
          note.textContent = `已从分支规则子配置页载入 ${repos} 的浏览器内 demo 配置；最终授权仍需在本页统一确认。`;
        }
      }
    }

    applySavedSubconfigs();
    initRepositoryManagement();
    initMergeGateSimulator();

    const confirm = $$('a.btn').find((a) => text(a).includes('确认 2 个仓库授权'));
    const confirmed = document.getElementById('confirmed');
    if (confirm && confirmed) {
      confirm.addEventListener('click', (event) => {
        event.preventDefault();
        const invalid = repos.filter((repo) => state[repo] && state[repo].prOk === false);
        confirmed.style.display = 'block';
        if (invalid.length) {
          confirmed.classList.add('danger-note');
          confirmed.textContent = `不能确认：${invalid.join('、')} 的 PR 数量上限无效。请先修正。`;
          return;
        }
        confirmed.classList.remove('danger-note');
        confirmed.textContent = `确认结果预览：repo-a（${text(findOverviewCell('repo-a'))}）；repo-b（${text(findOverviewCell('repo-b'))}）；repo-c（${text(findOverviewCell('repo-c'))}）。本原型只更新浏览器内状态，不持久化。`;
      });
    }

    const rejectAll = $$('a.btn').find((a) => text(a).includes('全部拒绝'));
    const rejectNote = document.getElementById('reject-all');
    if (rejectAll && rejectNote) {
      rejectAll.addEventListener('click', (event) => {
        event.preventDefault();
        repos.forEach((repo) => {
          const decision = document.getElementById(repo)?.querySelector('select');
          if (decision) {
            decision.value = '拒绝';
            decision.dispatchEvent(new Event('change', { bubbles: true }));
          }
        });
        rejectNote.style.display = 'block';
        rejectNote.classList.add('danger-note');
        rejectNote.textContent = '已在浏览器内 demo 将全部仓库决定设为拒绝；仓库管理能力仍需单独确认，本状态未持久化。';
      });
    }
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
        merged: true,
        age: '7',
        count: '5',
        test: 'agent/fix-1',
        saved: false
      },
      'repo-c': {
        denied: false,
        deleteEnabled: false,
        writeAllow: [{ pattern: 'agent/exp-*', enabled: true }],
        writeDeny: [{ pattern: 'main', enabled: true }],
        deleteAllow: [],
        deleteDeny: [{ pattern: 'main', enabled: true }, { pattern: 'release/*', enabled: true }, { pattern: 'protected/*', enabled: true }],
        merged: true,
        age: '7',
        count: '1',
        test: 'agent/exp-demo',
        saved: false
      },
      'repo-b': { denied: true }
    };
    function freshState() {
      const base = JSON.parse(JSON.stringify(initialState));
      try {
        const stored = JSON.parse(sessionStorage.getItem(BRANCH_STORAGE_KEY) || '{}');
        ['repo-a', 'repo-c'].forEach((repoName) => {
          if (stored[repoName]) base[repoName] = Object.assign(base[repoName], stored[repoName]);
        });
      } catch (_) { /* invalid demo state is ignored */ }
      return base;
    }
    const state = freshState();

    function persistBranchState(repoName) {
      try {
        const stored = JSON.parse(sessionStorage.getItem(BRANCH_STORAGE_KEY) || '{}');
        stored[repoName] = state[repoName];
        sessionStorage.setItem(BRANCH_STORAGE_KEY, JSON.stringify(stored));
      } catch (_) { /* local demo can continue without session storage */ }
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

    function decideDelete(ref, repo) {
      if (!repo.deleteEnabled) return 'capability-off';
      if (activeRules(repo.deleteDeny).some((rule) => globToRegex(rule.pattern.trim()).test(ref))) return 'deny-blacklist';
      if (activeRules(repo.deleteAllow).some((rule) => globToRegex(rule.pattern.trim()).test(ref))) return 'conditional';
      return 'deny-default';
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
        if (!/^\d+$/.test(repo.age) || Number(repo.age) < 1) errors.push('删除附加条件 age');
        if (!/^\d+$/.test(repo.count) || Number(repo.count) < 1) errors.push('删除附加条件 count');
      }
      return errors;
    }

    function chipFor(result) {
      if (result === 'allow') return '<span class="chip ok">允许</span>';
      if (result === 'conditional') return '<span class="chip warn">规则允许，仍受删除条件限制</span>';
      if (result === 'deny-blacklist') return '<span class="chip danger">黑名单拒绝</span>';
      if (result === 'capability-off') return '<span class="chip danger">删除能力关闭</span>';
      return '<span class="chip danger">默认拒绝</span>';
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
      if (!section || repo.denied) return;
      const refs = ['main', 'agent/fix-1', 'agent/main', 'release/1.0', 'docs/readme'];
      if (repo.test.trim() && !refs.includes(repo.test.trim())) refs.push(repo.test.trim());
      const rows = refs.map((ref) => `<tr><td>${escapeHtml(ref)}</td><td>${chipFor(decideWrite(ref, repo))}</td><td>${chipFor(decideDelete(ref, repo))}</td></tr>`).join('');
      const errors = validationErrors(repo);
      const condText = `${repo.merged ? 'merged 或 ' : ''}age≥${escapeHtml(repo.age)}d；count≤${escapeHtml(repo.count)}/day`;
      const preview = section.querySelector('[data-preview]');
      preview.innerHTML = `<table class="table"><tr><th>分支</th><th>写入</th><th>删除</th></tr>${rows}</table>
        <div class="${errors.length ? 'target-note danger-note' : 'target-note'}" style="display:block">${errors.length ? `存在非法或过宽 pattern/条件：${errors.map(escapeHtml).join('、')}。保存会被阻止。` : `当前规则有效；删除附加条件：${condText}。`}</div>`;
      const saveStatus = section.querySelector('[data-save-status]');
      saveStatus.textContent = repo.saved ? '已保存到浏览器内 demo 状态；刷新页面会丢失。' : '有未保存修改。';
      saveStatus.className = repo.saved ? 'muted small' : 'warn-text small';
    }

    function renderRepo(repoName) {
      const repo = state[repoName];
      const section = root.querySelector(`[data-repo-rules="${repoName}"]`);
      if (!section || repo.denied) return;
      section.innerHTML = `<div class="between"><h2>octo/${repoName}</h2><span class="chip warn">独立编辑实体</span></div>
        <div class="grid cols2">
          <div>
            <h3>写入规则</h3>
            <table class="table"><tr><th>类型</th><th>pattern</th><th>状态</th><th>操作</th></tr>${ruleRows(repoName, 'write', 'allow')}${ruleRows(repoName, 'write', 'deny')}</table>
            <div class="row wrap" style="margin-top:8px"><button class="btn" type="button" data-action="add-rule" data-repo="${repoName}" data-key="writeAllow">加写入白名单</button><button class="btn danger" type="button" data-action="add-rule" data-repo="${repoName}" data-key="writeDeny">加写入黑名单</button></div>
            <div class="muted small" style="margin-top:8px">force push：<span class="chip danger">固定禁止</span></div>
          </div>
          <div>
            <h3>删除规则</h3>
            <div class="row" style="margin-bottom:8px"><span class="muted small">删除能力</span><select style="max-width:180px" data-repo="${repoName}" data-field="deleteEnabled"><option ${repo.deleteEnabled ? 'selected' : ''}>启用</option><option ${repo.deleteEnabled ? '' : 'selected'}>禁用</option></select></div>
            <table class="table"><tr><th>类型</th><th>pattern</th><th>状态</th><th>操作</th></tr>${ruleRows(repoName, 'delete', 'allow')}${ruleRows(repoName, 'delete', 'deny')}</table>
            <div class="row wrap" style="margin-top:8px"><button class="btn" type="button" data-action="add-rule" data-repo="${repoName}" data-key="deleteAllow" ${repo.deleteEnabled ? '' : 'disabled'}>加删除白名单</button><button class="btn danger" type="button" data-action="add-rule" data-repo="${repoName}" data-key="deleteDeny" ${repo.deleteEnabled ? '' : 'disabled'}>加删除黑名单</button></div>
            <div style="margin-top:8px"><label><input type="checkbox" ${repo.merged ? 'checked' : ''} data-repo="${repoName}" data-field="merged"> 已合并</label> 或 <input class="input small" style="width:60px;display:inline-block" value="${escapeHtml(repo.age)}" data-repo="${repoName}" data-field="age"> 天未更新；最多 <input class="input small" style="width:60px;display:inline-block" value="${escapeHtml(repo.count)}" data-repo="${repoName}" data-field="count"> 次/天</div>
          </div>
        </div>
        <div class="row wrap" style="margin-top:12px"><input class="input" style="max-width:300px" value="${escapeHtml(repo.test)}" placeholder="输入测试分支" data-repo="${repoName}" data-field="test"><button class="btn primary" type="button" data-action="save" data-repo="${repoName}">保存 ${repoName} 规则</button><button class="btn ghost" type="button" data-action="reset" data-repo="${repoName}">重置</button><span data-save-status class="muted small"></span></div>
        <div data-preview style="margin-top:12px"></div>`;
      if (!repo.deleteEnabled) {
        const deleteTable = section.querySelectorAll('table')[1];
        $$('input,select,button', deleteTable).forEach((el) => { el.disabled = true; });
        $$('input[data-field="merged"],input[data-field="age"],input[data-field="count"]', section).forEach((el) => { el.disabled = true; });
      }
      renderPreview(repoName);
    }

    function renderAll() {
      ['repo-a', 'repo-c'].forEach(renderRepo);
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
      const invalid = ['repo-a', 'repo-c'].filter((repoName) => validationErrors(state[repoName]).length);
      if (invalid.length) {
        invalid.forEach((repoName) => {
          const status = root.querySelector(`[data-repo-rules="${repoName}"] [data-save-status]`);
          if (status) {
            status.textContent = '存在非法规则，不能保存并返回。';
            status.className = 'danger-text small';
          }
        });
        return;
      }
      ['repo-a', 'repo-c'].forEach((repoName) => {
        state[repoName].saved = true;
        persistBranchState(repoName);
      });
      window.location.href = 'partial-approval.html#branch-rules';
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
    const approve = linkByText('全部批准');
    const reject = linkByText('拒绝申请');
    const detail = document.getElementById('detail');
    let approveArmed = false;
    let rejected = false;
    if (approve) approve.addEventListener('click', (event) => {
      event.preventDefault();
      if (rejected) {
        showTarget('rejected', '申请已拒绝，不能再执行全部批准。', true);
        return;
      }
      if (!approveArmed) {
        approveArmed = true;
        approve.textContent = '再次确认全部批准';
        showTarget('approved', '高风险警告：全部批准会包含广泛读写和受限仓库管理能力。再次点击才会在 demo 中批准。', true);
        return;
      }
      detail.querySelector('.chip').textContent = '已批准（demo）';
      detail.querySelector('.chip').className = 'chip warn';
      approve.textContent = '已批准';
      showTarget('approved', '已在浏览器内 demo 标记为全部批准；未持久化，也未签发任何凭据。');
    });
    if (reject) reject.addEventListener('click', (event) => {
      event.preventDefault();
      rejected = true;
      detail.querySelector('.chip').textContent = '已拒绝（demo）';
      detail.querySelector('.chip').className = 'chip danger';
      approve?.classList.add('is-disabled');
      showTarget('rejected', '已在浏览器内 demo 拒绝申请；机器可读结果和审计事件应在真实实现中生成。', true);
    });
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

  function initSettingsPages() {
    const isAgent = location.pathname.endsWith('settings-agent.html');
    const isManual = location.pathname.endsWith('settings-manual.html');
    if (!isAgent && !isManual) return;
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
      if (!clientId || !secretRef || clientId === 'Client ID' || secretRef.includes('不是 secret 明文')) {
        showTarget('saved-app', '不能保存：请填写 client_id 和 secret ref；secret ref 只能是引用，不能是秘密明文。', true);
        return;
      }
      showTarget('saved-app', `已保存元数据到浏览器内 demo 状态：client_id=${clientId}，secret ref 已配置。未持久化。`);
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
        showTarget('created', '生成成功（demo）：credential 明文只显示一次，后续仅可见 fingerprint。示例 fingerprint：sha256:demo7a…。');
        generate.textContent = '已生成（demo）';
      });
    }
    if (!location.pathname.endsWith('agents-edit.html')) return;
    const stateSelect = $('select');
    const save = linkByText('保存策略');
    const disable = linkByText('禁用');
    const rotate = linkByText('轮换 credential');
    const revoke = linkByText('撤销相关 grants');
    stateSelect?.addEventListener('change', () => { if (save) save.textContent = '保存策略（有未保存修改）'; });
    if (save) save.addEventListener('click', (event) => {
      event.preventDefault();
      showTarget('saved', `策略已保存到浏览器内 demo 状态：状态=${stateSelect.value}。未持久化。`);
      save.textContent = '保存策略';
    });
    if (disable) disable.addEventListener('click', (event) => {
      event.preventDefault();
      if (stateSelect) stateSelect.value = 'disabled';
      showTarget('disable-agent', 'agent 已在 demo 中禁用：后续 credential、grant 和 helper 请求失败关闭。', true);
    });
    if (rotate) rotate.addEventListener('click', (event) => {
      event.preventDefault();
      const fp = document.querySelector('.code.inline');
      if (fp) fp.textContent = 'sha256:demo-new…';
      showTarget('rotated', 'credential 已在 demo 中轮换：旧 credential 立即失效，新 fingerprint 已更新。');
    });
    if (revoke) revoke.addEventListener('click', (event) => {
      event.preventDefault();
      showTarget('revoke-grants', '相关 grants 已在 demo 中撤销；不伪造已签发 token 立即失效。', true);
    });
  }

  function initTokenGrants() {
    if (!location.pathname.endsWith('token-grants.html')) return;
    const revokeToken = linkByText('撤销选中 token');
    const revokeGrant = linkByText('撤销 active grant');
    if (revokeToken) revokeToken.addEventListener('click', (event) => {
      event.preventDefault();
      const active = $$('.chip.ok').find((chip) => text(chip) === 'active');
      if (active) { active.textContent = 'revoked'; active.className = 'chip danger'; }
      showTarget('revoke-token', '选中 token 已在 demo 中标记为 revoked；真实 GitHub revoke 语义仍需实测确认。', true);
    });
    if (revokeGrant) revokeGrant.addEventListener('click', (event) => {
      event.preventDefault();
      const active = $$('.chip.ok').find((chip) => text(chip) === 'active');
      if (active) { active.textContent = 'revoked'; active.className = 'chip danger'; }
      showTarget('revoke-grant', 'active grant 已在 demo 中撤销；未兑换 grant 不可再使用，已签发 token 不被伪造立即失效。', true);
    });
  }

  function initReauthPages() {
    const isAgent = location.pathname.endsWith('reauth.html');
    const isManual = location.pathname.endsWith('reauth-manual.html');
    if (!isAgent && !isManual) return;
    const start = linkByText('显式启动 device flow');
    const pause = linkByText(isAgent ? '暂停该账号' : '暂停账号');
    const flowId = isAgent ? 'device-flow' : 'start-flow';
    let paused = false;
    if (start) start.addEventListener('click', (event) => {
      event.preventDefault();
      if (paused) {
        showTarget(isAgent ? 'disable' : 'pause-account', '账号已暂停，不能启动新的 device flow。', true);
        return;
      }
      const target = showTarget(flowId, '');
      target.innerHTML = 'device flow 已在 demo 中启动：verification URI=<span class="code inline">https://github.com/login/device</span>，user code=<span class="code inline">DEMO-1234</span>。<div class="row wrap" style="margin-top:8px"><button class="btn" type="button" data-reauth-result="success">模拟完成</button><button class="btn danger" type="button" data-reauth-result="failure">模拟失败</button></div>';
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
      showTarget(isAgent ? 'disable' : 'pause-account', '账号已在 demo 中暂停：后续 scoped mint、grant 和 helper 请求失败关闭。', true);
    });
  }

  function initStatesPage() {
    if (!location.pathname.endsWith('states.html')) return;
    const main = document.querySelector('main.main');
    if (!main || document.getElementById('state-simulator')) return;
    const card = document.createElement('div');
    card.className = 'card';
    card.id = 'state-simulator';
    card.style.marginTop = '16px';
    card.innerHTML = `<h2>异常状态转换模拟</h2>
      <div class="muted small">选择一种异常并执行本地 demo 转换；这些状态只用于评审失败关闭和显式确认语义。</div>
      <div class="grid cols4" style="margin-top:12px">
        <button class="btn" type="button" data-state-case="reauth">reauth_required</button>
        <button class="btn" type="button" data-state-case="policy">policy denied</button>
        <button class="btn" type="button" data-state-case="secret">secret store locked</button>
        <button class="btn danger" type="button" data-state-case="revoke">revoke 确认</button>
      </div>
      <div data-state-detail style="margin-top:12px"></div>`;
    main.appendChild(card);
    const detail = card.querySelector('[data-state-detail]');
    const scenarios = {
      reauth: {
        title: 'reauth_required',
        body: 'refresh chain 失效时不能自动继续。用户必须显式启动 device flow；完成前 scoped mint、grant 和 helper 请求失败关闭。',
        actions: '<button class="btn" type="button" data-state-action="reauth-start">启动 device flow</button><button class="btn" type="button" data-state-action="reauth-complete">模拟完成</button><button class="btn danger" type="button" data-state-action="fail">模拟失败</button>'
      },
      policy: {
        title: 'policy denied',
        body: '请求超出批准边界时不 mint token，也不允许用更宽权限替代。用户可以查看原因、降权重试或拒绝。',
        actions: '<button class="btn" type="button" data-state-action="policy-detail">查看原因</button><button class="btn" type="button" data-state-action="policy-downgrade">降权重试</button><button class="btn danger" type="button" data-state-action="fail">拒绝</button>'
      },
      secret: {
        title: 'secret store locked/error',
        body: 'secret store 不可用时不回退 plaintext，不打印秘密；用户可重试或暂停账号并排障。',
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
        'secret-retry': ['secret store 重试成功（demo）；未显示任何秘密材料。', false],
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
    const table = $$('table').find((t) => text(t).includes('创建仓库（按批准可见性）'));
    if (!table || table.dataset.ready) return;
    table.dataset.ready = '1';
    const rows = $$('tr', table).slice(1);
    const controls = [];
    rows.slice(0, 3).forEach((tr, index) => {
      const cell = tr.cells[1];
      const select = document.createElement('select');
      select.innerHTML = '<option selected>允许</option><option>拒绝</option>';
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
    const repoCount = document.querySelector('[data-repo-count]');
    const visibility = document.querySelector('[data-repo-visibility]');
    const publicConfirm = document.querySelector('[data-public-confirm]');
    const save = document.querySelector('[data-bootstrap-save]');
    try {
      const saved = JSON.parse(sessionStorage.getItem(BOOTSTRAP_STORAGE_KEY) || 'null');
      if (saved) {
        if (repoName && saved.name) repoName.value = saved.name;
        if (repoCount && Number.isInteger(saved.count) && saved.count > 0) repoCount.value = String(saved.count);
        if (visibility) visibility.value = saved.visibility === '公开' ? '公开（高风险，需确认）' : '私有';
        if (publicConfirm) publicConfirm.checked = Boolean(saved.publicConfirmed);
        [['createDecision', 0], ['initializeDecision', 1], ['protectDecision', 2]].forEach(([key, index]) => {
          if (saved[key] && controls[index]) controls[index].value = saved[key].includes('拒绝') ? '拒绝' : '允许';
        });
      }
      const decisions = JSON.parse(sessionStorage.getItem(BOOTSTRAP_DECISIONS_KEY) || 'null');
      if (decisions) {
        if (decisions.createDecision && controls[0]) controls[0].value = decisions.createDecision.includes('拒绝') ? '拒绝' : '允许';
        if (decisions.protectDecision && controls[2]) controls[2].value = decisions.protectDecision.includes('拒绝') ? '拒绝' : '允许';
      }
    } catch (_) { /* invalid demo state is ignored */ }
    if (repoName) repoName.addEventListener('input', update);
    if (repoCount) repoCount.addEventListener('input', update);
    if (visibility) visibility.addEventListener('change', update);
    if (publicConfirm) publicConfirm.addEventListener('change', update);
    const buttons = document.createElement('div');
    buttons.className = 'row wrap';
    buttons.style.marginTop = '10px';
    buttons.innerHTML = '<button class="btn" type="button" data-sim="success">模拟全部成功</button><button class="btn danger" type="button" data-sim="protect-fail">模拟 protection 失败</button><button class="btn danger" type="button" data-sim="direct-push">模拟直接 push main</button>';
    table.parentElement.appendChild(buttons);

    function invalidNameNow() {
      return repoName && !/^agent-exp-[a-z0-9][a-z0-9-]*$/.test(repoName.value.trim());
    }

    function invalidCountNow() {
      if (!repoCount) return false;
      const value = Number(repoCount.value);
      return !Number.isInteger(value) || value < 1;
    }

    function isPublicNow() {
      return visibility && visibility.value.includes('公开');
    }

    function publicUnconfirmedNow() {
      return isPublicNow() && !(publicConfirm && publicConfirm.checked);
    }

    function update() {
      const invalidName = invalidNameNow();
      const invalidCount = invalidCountNow();
      const isPublic = isPublicNow();
      const publicMissing = publicUnconfirmedNow();
      if (repoName) {
        repoName.classList.toggle('invalid', Boolean(invalidName));
        repoNameNote.textContent = invalidName ? '仓库名不符合批准的 agent-exp-* 约束，不能继续授权。' : '仓库名符合 agent-exp-* 命名约束。';
        repoNameNote.className = invalidName ? 'field-note danger-text small' : 'field-note muted small';
      }
      if (repoCount) repoCount.classList.toggle('invalid', invalidCount);
      if (publicConfirm) {
        publicConfirm.disabled = !isPublic;
        if (!isPublic) publicConfirm.checked = false;
      }
      const invalidConfig = Boolean(invalidName || invalidCount || publicMissing);
      controls[0].disabled = invalidConfig;
      const createDenied = controls[0].value.includes('拒绝') || invalidConfig;
      controls[1].disabled = createDenied;
      controls[2].disabled = createDenied;
      const highRisk = isPublic || (repoCount && Number(repoCount.value) > 1);
      result.className = invalidConfig || createDenied || controls[2].value.includes('拒绝') || highRisk ? 'target-note danger-note' : 'target-note';
      if (invalidName) result.textContent = '仓库名不符合约束：创建仓库授权被禁用，后续步骤也不可用。';
      else if (invalidCount) result.textContent = '数量上限必须是大于等于 1 的整数。';
      else if (publicMissing) result.textContent = '公开仓库会公开暴露内容：必须勾选“明确允许创建公开仓库”后才能继续。';
      else if (createDenied) result.textContent = '创建仓库被拒绝后，后续初始化推送和 protection 步骤均不可用。';
      else if (controls[2].value.includes('拒绝')) result.textContent = '高风险：拒绝保护 main 时，仓库不应被视为安全就绪；后续写 main 能力必须不可用。';
      else if (isPublic) result.textContent = '高风险配置：允许创建公开仓库。公开范围、数量和 main 保护会随统一审批一起确认。';
      else if (repoCount && Number(repoCount.value) > 1) result.textContent = `数量上限为 ${repoCount.value}，高于默认 1 个；这会扩大 agent 可创建资源范围。`;
      else result.textContent = '当前链路允许：创建仓库 → 初始推送 → 应用 main 保护。';
    }

    function validationMessage() {
      if (controls[0].value.includes('拒绝')) return '';
      if (invalidNameNow()) return '不能保存：仓库名不符合 agent-exp-* 约束。';
      if (invalidCountNow()) return '不能保存：数量上限必须是大于等于 1 的整数。';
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
        name: repoName ? repoName.value.trim() : '',
        count: repoCount ? Number(repoCount.value) : 1,
        visibility: isPublicNow() ? '公开' : '私有',
        publicConfirmed: Boolean(publicConfirm && publicConfirm.checked),
        createDecision: controls[0].value,
        initializeDecision: controls[1].value,
        protectDecision: controls[2].value
      };
      try { sessionStorage.setItem(BOOTSTRAP_STORAGE_KEY, JSON.stringify(payload)); } catch (_) { /* demo can still navigate back */ }
      window.location.href = 'partial-approval.html#repository-management';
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

  document.addEventListener('DOMContentLoaded', () => {
    initPartialApproval();
    initBranchRules();
    initBootstrap();
    initAuthorizationCode();
    initApprovalInbox();
    initAuditFilters();
    initSettingsPages();
    initGithubApps();
    initAgentsPages();
    initTokenGrants();
    initReauthPages();
    initStatesPage();
    initHashDemoFallback();
  });
})();
