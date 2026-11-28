(function () {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const text = (el) => (el && el.textContent ? el.textContent : '').trim();
  const isDeniedValue = (value) => value === '拒绝' || value === '禁止';
  const escapeHtml = (value) => String(value).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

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
  }

  function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function globToRegex(pattern) {
    return new RegExp('^' + pattern.split('*').map(escapeRegExp).join('.*') + '$');
  }

  function readRules(table) {
    return $$('tr', table).map((tr) => {
      if (text(tr.cells[0]).includes('附加条件')) return null;
      const input = tr.querySelector('input[type="text"],input:not([type])');
      if (!input) return null;
      const status = tr.querySelector('select');
      if (status && status.value.includes('禁用')) return null;
      const type = text(tr.cells[0]).includes('黑') ? 'deny' : 'allow';
      return { type, pattern: input.value.trim(), input };
    }).filter(Boolean);
  }

  function validPattern(rule) {
    if (!rule.pattern) return 'empty';
    if (rule.pattern === '*' || rule.pattern.includes('**')) return 'too-broad';
    return 'ok';
  }

  function decide(ref, rules) {
    if (rules.some((r) => r.type === 'deny' && validPattern(r) === 'ok' && globToRegex(r.pattern).test(ref))) return 'deny-blacklist';
    if (rules.some((r) => r.type === 'allow' && validPattern(r) === 'ok' && globToRegex(r.pattern).test(ref))) return 'allow';
    return 'deny-default';
  }

  function initBranchRules() {
    if (!location.pathname.endsWith('branch-rules.html')) return;
    const writeCard = $$('h2').find((h) => text(h).includes('写入规则'))?.closest('.card');
    const deleteCard = $$('h2').find((h) => text(h).includes('删除规则'))?.closest('.card');
    const previewCard = $$('h2').find((h) => text(h).includes('有效结果预览'))?.closest('.card');
    if (!writeCard || !deleteCard || !previewCard) return;
    const writeTable = writeCard.querySelector('table');
    const deleteTable = deleteCard.querySelector('table');

    function decorate(table, kind) {
      if (table.dataset.ready) return;
      table.dataset.ready = '1';
      const head = table.querySelector('tr');
      if (head) head.insertAdjacentHTML('beforeend', '<th>操作</th>');
      $$('tr', table).slice(1).forEach((tr) => {
        const statusCell = tr.cells[tr.cells.length - 1];
        if (statusCell && text(statusCell) === '启用' && tr.querySelector('input')) {
          statusCell.innerHTML = '<select><option selected>启用</option><option>禁用</option></select>';
        }
        const td = document.createElement('td');
        td.innerHTML = '<button class="btn ghost smallbtn" type="button">删除规则</button>';
        tr.appendChild(td);
      });
      const wrap = document.createElement('div');
      wrap.className = 'row wrap';
      wrap.style.marginTop = '10px';
      wrap.innerHTML = `<button class="btn" type="button" data-add="allow" data-kind="${kind}">加白名单</button><button class="btn danger" type="button" data-add="deny" data-kind="${kind}">加黑名单</button>`;
      table.parentElement.appendChild(wrap);
    }

    function addRule(table, type) {
      const tr = document.createElement('tr');
      const label = type === 'allow' ? '白名单' : '黑名单';
      const effect = type === 'allow' ? '允许' : '永远拒绝';
      const status = '<select><option selected>启用</option><option>禁用</option></select>';
      const action = '<button class="btn ghost smallbtn" type="button">删除规则</button>';
      const wide = table.querySelector('tr').cells.length >= 5;
      tr.innerHTML = wide
        ? `<td>${label}</td><td><input class="input small" value="" placeholder="例如 agent/*"></td><td>${effect}</td><td>${status}</td><td>${action}</td>`
        : `<td>${label}</td><td><input class="input small" value="" placeholder="例如 agent/*"></td><td>${status}</td><td>${action}</td>`;
      table.appendChild(tr);
      update();
    }

    function update() {
      const writeRules = readRules(writeTable);
      const deleteRules = readRules(deleteTable);
      const invalid = [];
      writeRules.concat(deleteRules).forEach((rule) => {
        const validity = validPattern(rule);
        rule.input.classList.toggle('invalid', validity !== 'ok');
        if (validity !== 'ok') invalid.push(rule.pattern || '(空)');
      });
      const mergedCond = document.querySelector('[data-delete-cond="merged"]');
      const ageCond = document.querySelector('[data-delete-cond="age"]');
      const countCond = document.querySelector('[data-delete-cond="count"]');
      const age = ageCond ? ageCond.value.trim() : '7';
      const count = countCond ? countCond.value.trim() : '5';
      const conditionsValid = /^\d+$/.test(age) && Number(age) >= 1 && /^\d+$/.test(count) && Number(count) >= 1;
      if (!conditionsValid) invalid.push('删除附加条件');
      const condText = `${mergedCond && mergedCond.checked ? 'merged 或 ' : ''}age≥${age}d；count≤${count}/day`;
      const tester = document.getElementById('custom-branch-test');
      const customRef = tester && tester.value.trim() ? tester.value.trim() : null;
      const refs = ['main', 'agent/fix-1', 'agent/main', 'release/1.0', 'docs/readme'].concat(customRef ? [customRef] : []);
      const label = (x) => x === 'allow' ? '<span class="chip ok">允许</span>' : x === 'deny-blacklist' ? '<span class="chip danger">黑名单拒绝</span>' : '<span class="chip danger">默认拒绝</span>';
      const deleteLabel = (x) => x === 'allow' ? `<span class="chip warn">规则允许，仍受 ${escapeHtml(condText)} 限制</span>` : label(x);
      const rows = refs.map((ref) => `<tr><td>${escapeHtml(ref)}</td><td>${label(decide(ref, writeRules))}</td><td>${deleteLabel(decide(ref, deleteRules))}</td></tr>`).join('');
      previewCard.innerHTML = `<h2>有效结果预览与异常</h2><div class="muted small">根据当前输入实时计算：默认拒绝，黑名单优先。</div><table class="table" style="margin-top:10px"><tr><th>分支</th><th>写入</th><th>删除</th></tr>${rows}</table><div class="${invalid.length ? 'target-note danger-note' : 'target-note'}" style="display:block">${invalid.length ? `存在非法或过宽 pattern/条件：${invalid.map(escapeHtml).join('、')}。真实 UI 应阻止保存。` : '当前 pattern 基本有效；仍需后端/server-side 二次校验。'}</div>`;
    }

    decorate(writeTable, 'write');
    decorate(deleteTable, 'delete');
    if (!document.getElementById('custom-branch-test')) {
      const testWrap = document.createElement('div');
      testWrap.className = 'card';
      testWrap.style.marginTop = '16px';
      testWrap.innerHTML = '<h2>自定义分支测试</h2><input id="custom-branch-test" class="input" placeholder="输入分支名，例如 agent/test-123"><div class="muted small" style="margin-top:6px">输入后会加入下方有效结果预览。</div>';
      previewCard.parentElement.insertBefore(testWrap, previewCard);
    }
    document.addEventListener('input', (event) => {
      if (event.target.matches('input')) update();
    });
    document.addEventListener('change', (event) => {
      if (event.target.matches('select,input')) update();
    });
    document.addEventListener('click', (event) => {
      const add = event.target.closest('[data-add]');
      if (add) {
        addRule(add.dataset.kind === 'write' ? writeTable : deleteTable, add.dataset.add);
        return;
      }
      const del = event.target.closest('.smallbtn');
      if (del) {
        event.preventDefault();
        del.closest('tr')?.remove();
        update();
      }
    });
    update();
  }

  function initBootstrap() {
    if (!location.pathname.endsWith('repository-bootstrap.html')) return;
    const table = $$('table').find((t) => text(t).includes('创建私有仓库'));
    if (!table || table.dataset.ready) return;
    table.dataset.ready = '1';
    const rows = $$('tr', table).slice(1);
    const controls = [];
    rows.slice(0, 3).forEach((tr, index) => {
      const cell = tr.cells[1];
      const select = document.createElement('select');
      select.innerHTML = '<option selected>允许 1 次</option><option>拒绝</option>';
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
    if (repoName) repoName.addEventListener('input', update);
    const buttons = document.createElement('div');
    buttons.className = 'row wrap';
    buttons.style.marginTop = '10px';
    buttons.innerHTML = '<button class="btn" type="button" data-sim="success">模拟全部成功</button><button class="btn danger" type="button" data-sim="protect-fail">模拟 protection 失败</button><button class="btn danger" type="button" data-sim="direct-push">模拟直接 push main</button>';
    table.parentElement.appendChild(buttons);

    function update() {
      const invalidName = repoName && !/^agent-exp-[a-z0-9][a-z0-9-]*$/.test(repoName.value.trim());
      if (repoName) {
        repoName.classList.toggle('invalid', invalidName);
        repoNameNote.textContent = invalidName ? '仓库名不符合批准的 agent-exp-* 约束，不能继续授权。' : '仓库名符合 agent-exp-* 命名约束。';
        repoNameNote.className = invalidName ? 'field-note danger-text small' : 'field-note muted small';
      }
      controls[0].disabled = Boolean(invalidName);
      const createDenied = controls[0].value.includes('拒绝') || invalidName;
      controls[1].disabled = createDenied;
      controls[2].disabled = createDenied;
      result.className = invalidName || createDenied || controls[2].value.includes('拒绝') ? 'target-note danger-note' : 'target-note';
      if (invalidName) result.textContent = '仓库名不符合约束：创建仓库授权被禁用，后续步骤也不可用。';
      else if (createDenied) result.textContent = '创建仓库被拒绝后，后续初始化推送和 protection 步骤均不可用。';
      else if (controls[2].value.includes('拒绝')) result.textContent = '高风险：拒绝保护 main 时，仓库不应被视为安全就绪；后续写 main 能力必须不可用。';
      else result.textContent = '当前链路允许：创建仓库 → 初始推送 → 应用 main 保护。';
    }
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
  });
})();
