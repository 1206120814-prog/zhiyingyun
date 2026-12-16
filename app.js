/* ============================================================
   智营云 · 设计院项目经营管理系统 V1（纯静态，零依赖）
   ============================================================ */
(function () {
  'use strict';

  const LS_DB = 'zyy_pm_db_v1';
  const LS_REM = 'zyy_pm_remember';
  const SS_USER = 'zyy_pm_user';

  let db = null;
  let user = null;   // { account, role, personId }
  let me = null;     // person 对象
  const ui = { narrow: false, filters: {} };

  /* ============================ 工具 ============================ */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function today() { return ymd(new Date()); }
  function parseDate(s) { const p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function diffDays(a, b) { return Math.round((parseDate(b) - parseDate(a)) / 86400000); }
  function addDays(s, n) { const d = parseDate(s); d.setDate(d.getDate() + n); return ymd(d); }
  function money(n) { n = Number(n) || 0; return (n < 0 ? '-' : '') + '¥' + Math.abs(n).toLocaleString('zh-CN', { maximumFractionDigits: 0 }); }
  function nowStamp() { const d = new Date(); return pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function fv(k) { return ui.filters[k] || ''; }
  function num(v) { const n = Number(v); return isFinite(n) ? n : 0; }

  /* ============================ DB ============================ */
  function loadDB() {
    try { const raw = localStorage.getItem(LS_DB); if (raw) return JSON.parse(raw); } catch (e) {}
    return window.seedDB();
  }
  function saveDB() { try { localStorage.setItem(LS_DB, JSON.stringify(db)); } catch (e) {} }

  function person(id) { for (let i = 0; i < db.people.length; i++) if (db.people[i].id === id) return db.people[i]; return { id: id || '', name: '—', role: '', dept: '', title: '' }; }
  function dept(id) { for (let i = 0; i < db.depts.length; i++) if (db.depts[i].id === id) return db.depts[i]; return { id: id || '', name: '—' }; }
  function project(id) { for (let i = 0; i < db.projects.length; i++) if (db.projects[i].id === id) return db.projects[i]; return null; }

  /* ============================ 派生计算 ============================ */
  function contractOf(pid) { return db.contracts.filter(c => c.pid === pid)[0] || null; }
  function amendmentsOf(contractId) { return db.amendments.filter(a => a.cid === contractId); }
  function contractTotal(pid) {
    let t = 0;
    db.contracts.forEach(c => { if (c.pid === pid) t += num(c.amount); });
    db.amendments.forEach(a => { if (a.pid === pid) t += num(a.amount); });
    return t;
  }
  function payNodesOf(pid) { return db.paymentNodes.filter(n => n.pid === pid); }
  function plannedPay(pid) { return payNodesOf(pid).reduce((s, n) => s + num(n.amount), 0); }
  function schNodesOf(pid) { return db.scheduleNodes.filter(n => n.pid === pid); }
  function receiptsOf(pid) { return db.receipts.filter(r => r.pid === pid).sort((a, b) => (a.date < b.date ? 1 : -1)); }
  function allocsOfReceipt(rid) { return db.allocations.filter(a => a.rid === rid); }
  function allocSum(rid) { return allocsOfReceipt(rid).reduce((s, a) => s + num(a.amount), 0); }
  function receivedSum(pid) { return receiptsOf(pid).reduce((s, r) => s + num(r.amount), 0); }
  function allocatedSum(pid) { return receiptsOf(pid).reduce((s, r) => s + allocSum(r.id), 0); }
  function paidSum(pid) { return payNodesOf(pid).reduce((s, n) => s + (n.actualPayAmount === '' ? 0 : num(n.actualPayAmount)), 0); }
  function invoicedSum(pid) { return payNodesOf(pid).reduce((s, n) => s + (n.invoiceAmount === '' ? 0 : num(n.invoiceAmount)), 0); }
  function isPayOverdue(n) { return n.status === '未请' && n.planDate && n.planDate < today(); }
  function schStatus(n) {
    if (n.actualDate) return '已完成';
    if (!n.planDate) return '未排期';
    if (n.planDate < today()) return '已延期';
    return '进行中';
  }
  function allocState(r) {
    const a = allocSum(r.id), t = num(r.amount);
    if (a <= 0.5) return '未分配';
    if (a >= t - 0.5) return '已分配';
    return '部分分配';
  }
  function summarize(ps) {
    const t = { contract: 0, received: 0, allocated: 0 };
    ps.forEach(p => { t.contract += contractTotal(p.id); t.received += receivedSum(p.id); t.allocated += allocatedSum(p.id); });
    return t;
  }
  function nextNo(prefix, exist) {
    const y = new Date().getFullYear(); let max = 0;
    exist.forEach(no => {
      const m = String(no).match(new RegExp('^' + prefix + '-' + y + '-(\\d+)$'));
      if (m) max = Math.max(max, Number(m[1]));
    });
    return prefix + '-' + y + '-' + ('000' + (max + 1)).slice(-3);
  }

  /* ============================ 权限 ============================ */
  const MODULES = {
    '院长': ['dashboard', 'projects', 'contracts', 'payments', 'receipts', 'schedule', 'reviews', 'todos', 'settings'],
    '项目经理': ['dashboard', 'projects', 'contracts', 'payments', 'receipts', 'schedule', 'reviews', 'todos', 'settings'],
    '商务部主管': ['dashboard', 'projects', 'contracts', 'payments', 'receipts', 'schedule', 'reviews', 'todos'],
    '商务专员': ['dashboard', 'projects', 'contracts', 'payments', 'schedule', 'reviews', 'todos'],
    '设计总监': ['dashboard', 'projects', 'contracts', 'payments', 'receipts', 'schedule', 'reviews', 'todos'],
    '主管': ['dashboard', 'projects', 'new-project', 'contracts', 'payments', 'receipts', 'schedule', 'reviews', 'todos'],
    '副主管': ['dashboard', 'projects', 'new-project', 'contracts', 'payments', 'receipts', 'schedule', 'reviews', 'todos'],
    '施工图部': ['dashboard', 'projects', 'schedule', 'todos']
  };
  function canSee(key, u) { u = u || user; return (MODULES[u.role] || []).indexOf(key) >= 0; }

  function visibleProjects(u) {
    u = u || user; const pid = u.personId, m = person(pid);
    return db.projects.filter(p => {
      if (u.role === '商务专员') return p.bd === pid;
      if (u.role === '设计总监') return p.dept === m.dept;
      if (u.role === '主管' || u.role === '副主管') return p.zg === pid || p.fzg === pid;
      return true;
    });
  }
  function isOwn(p, u) { u = u || user; return !!p && (p.zg === u.personId || p.fzg === u.personId); }
  function canEditContract(p) { return !!p && (user.role === '商务部主管' || (user.role === '商务专员' && p.bd === user.personId)); }
  function canEditPayment(p) { return (user.role === '主管' || user.role === '副主管') && isOwn(p); }
  function canEditReceipt(p) { return canEditPayment(p); }
  function canAllocate(p) { return !!p && user.role === '设计总监' && p.dept === me.dept; }
  function canEditSch(p, n) {
    if (n && n.type === '施工图') return user.role === '施工图部';
    return (user.role === '主管' || user.role === '副主管') && isOwn(p);
  }
  function canEditReview(p) { return (user.role === '主管' || user.role === '副主管') && isOwn(p); }

  /* ============================ 待办 ============================ */
  function todosFor(u) {
    u = u || user; const res = [], td = today(), m = person(u.personId), role = u.role;
    function add(level, tag, title, sub, link) { res.push({ level, tag, title, sub, link }); }
    const ps = visibleProjects(u);
    ps.forEach(p => {
      db.paymentNodes.forEach(n => {
        if (n.pid !== p.id || n.status !== '未请' || !n.planDate) return;
        const d = diffDays(td, n.planDate);
        const mine = (role === '主管' || role === '副主管') && isOwn(p, u);
        const sup = role === '项目经理' || role === '院长';
        if (d < 0 && (mine || sup)) {
          add('red', '请款逾期', p.name + ' · ' + n.name + ' 已逾期 ' + (-d) + ' 天', '计划请款 ' + n.planDate + ' · ' + money(n.amount), 'project/' + p.id + '/payments');
        } else if (d >= 0 && d <= db.settings.payRemindDays && (mine || role === '项目经理')) {
          add('amber', '请款将到期', p.name + ' · ' + n.name + ' 还有 ' + d + ' 天到期', '计划请款 ' + n.planDate + ' · ' + money(n.amount), 'project/' + p.id + '/payments');
        }
      });
      db.scheduleNodes.forEach(s => {
        if (s.pid !== p.id || schStatus(s) !== '已延期') return;
        const mine = s.type === '施工图' ? role === '施工图部' : ((role === '主管' || role === '副主管') && isOwn(p, u));
        if (!(mine || role === '项目经理' || role === '院长')) return;
        const days = diffDays(s.planDate, td);
        add('red', '排期延期', p.name + ' · ' + s.name + ' 已延期 ' + days + ' 天', '计划完成 ' + s.planDate + ' · 负责 ' + s.owner, 'project/' + p.id + '/schedule');
      });
      if ((role === '主管' || role === '副主管') && isOwn(p, u)) {
        const tot = contractTotal(p.id), pl = plannedPay(p.id);
        if (tot > 0 && pl > tot + 0.5) add('amber', '请款超合同', p.name + ' 已计划请款超出合同总额 ' + money(pl - tot), '合同总额 ' + money(tot) + ' · 已计划 ' + money(pl), 'project/' + p.id + '/payments');
      }
    });
    if (role === '设计总监' || role === '项目经理' || role === '院长') {
      db.receipts.forEach(r => {
        const p = project(r.pid); if (!p) return;
        if (role === '设计总监' && p.dept !== m.dept) return;
        const un = num(r.amount) - allocSum(r.id), age = diffDays(r.date, td);
        if (un > 0.5 && age > db.settings.allocRemindDays) {
          add('blue', '产值待分配', p.name + ' · 回款 ' + r.no + ' 尚未分完', '到账 ' + r.date + ' · 已过 ' + age + ' 天 · 未分配 ' + money(un), 'project/' + p.id + '/receipts');
        }
      });
    }
    const ord = { red: 0, amber: 1, blue: 2 };
    res.sort((a, b) => ord[a.level] - ord[b.level]);
    return res;
  }
  function todoHtml(t) {
    return `<div class="todo-row"><span class="tag t-${t.level}">${esc(t.tag)}</span><div class="todo-main"><b>${esc(t.title)}</b><small>${esc(t.sub)}</small></div><a class="btn btn-line btn-sm" href="#/${t.link}">去处理</a></div>`;
  }

  function logAct(text, pid) {
    if (!me) return;
    db.activities.unshift({ t: nowStamp(), who: me.name, role: user.role, text: text, pid: pid || '' });
    if (db.activities.length > 80) db.activities.pop();
  }

  /* ============================ 图标 ============================ */
  const ICON = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/></svg>',
    folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 12h6M9 16h6"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg>',
    yuan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4l6 8 6-8"/><path d="M12 12v8"/><path d="M7 13h10M7 17h10"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9z"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>'
  };

  /* ============================ Toast / Modal ============================ */
  function toast(msg, type) {
    const t = document.createElement('div');
    t.className = 'toast' + (type ? ' ' + type : '');
    t.textContent = msg;
    $('#toast-root').appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .25s'; setTimeout(() => t.remove(), 260); }, 2400);
  }
  function closeModal() { $('#modal-root').innerHTML = ''; }
  function openModal(cfg) {
    const root = $('#modal-root');
    root.innerHTML = `<div class="modal-mask"><div class="modal ${cfg.wide ? 'wide' : ''}">
      <div class="modal-head"><h3>${esc(cfg.title)}</h3><button class="modal-x" data-act="close-modal">×</button></div>
      <div class="modal-body">${cfg.body}</div>
      <div class="modal-foot"><button class="btn btn-line" data-act="close-modal">取消</button><button class="btn btn-primary" id="modalOk">${esc(cfg.okText || '保存')}</button></div>
    </div></div>`;
    const mask = root.querySelector('.modal-mask');
    mask.addEventListener('click', e => { if (e.target === mask) closeModal(); });
    if (cfg.onMount) cfg.onMount(root);
    root.querySelector('#modalOk').addEventListener('click', () => {
      if (!cfg.onSubmit) { closeModal(); return; }
      if (cfg.onSubmit(root) === false) return;
      closeModal();
    });
  }

  /* ============================ 表单/展示小工具 ============================ */
  function fld(label, control, hint) {
    return `<label class="fld"><span class="fld-label">${label}</span>${control}${hint ? `<em class="fld-hint">${hint}</em>` : ''}</label>`;
  }
  function opts(list, selected) {
    return list.map(o => `<option value="${esc(o.v)}"${String(o.v) === String(selected == null ? '' : selected) ? ' selected' : ''}>${esc(o.l)}</option>`).join('');
  }
  function selectHtml(id, list, selected) {
    return `<select id="${id}">${opts(list.map(o => typeof o === 'string' ? { v: o, l: o } : o), selected)}</select>`;
  }
  function stCls(t) {
    switch (t) {
      case '已回款': case '已完成': case '通过': case '已完结': case '执行中': case '已分配': return 'green';
      case '已请': case '已开票': case '进行中': case '方案设计': case '施工图设计': return 'blue';
      case '需修改': case '未请': case '前期': case '后期服务': case '部分分配': case '未分配': case '未排期': return 'amber';
      case '未通过': case '已延期': case '暂停': return 'red';
      case '方案': case '施工图': case '评审': case '交付': return 'grey';
      default: return 'grey';
    }
  }
  function badge(t) { return `<span class="badge b-${stCls(t)}">${esc(t)}</span>`; }
  function statCard(label, val, sub, color, icon) {
    return `<div class="card stat"><div class="stat-ico si-${color}">${ICON[icon]}</div><div><div class="stat-label">${esc(label)}</div><div class="stat-val">${esc(val)}</div><div class="stat-sub">${esc(sub)}</div></div></div>`;
  }
  function kv(k, v) { return `<div class="kv-item"><span>${esc(k)}</span><div>${v}</div></div>`; }

  /* ============================ 图表 ============================ */
  function donutSVG(items) {
    const total = items.reduce((s, i) => s + i.value, 0) || 1;
    const R = 52, C = 2 * Math.PI * R; let off = 0;
    const segs = items.map(i => {
      const len = C * i.value / total;
      const s = `<circle r="${R}" cx="70" cy="70" fill="none" stroke="${i.color}" stroke-width="22" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 70 70)"/>`;
      off += len; return s;
    }).join('');
    const tot = items.reduce((s, i) => s + i.value, 0);
    return `<svg viewBox="0 0 140 140" class="donut"><circle r="${R}" cx="70" cy="70" fill="none" stroke="#eef2f8" stroke-width="22"/>${segs}<text x="70" y="67" text-anchor="middle" class="donut-num">${tot}</text><text x="70" y="84" text-anchor="middle" class="donut-cap">项目总数</text></svg>`;
  }
  function niceMax(v) {
    if (v <= 0) return 10;
    const p = Math.pow(10, Math.floor(Math.log(v) / Math.LN10));
    const n = v / p;
    const m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
    return m * p;
  }
  function fmtAxis(v) { return String(Math.round(v * 10) / 10); }
  function barChart(groups, opt) {
    opt = opt || {};
    const W = 460, H = 210, L = 44, R = 12, T = 16, B = 30;
    let maxV = 0;
    groups.forEach(g => { maxV = Math.max(maxV, g.a || 0, g.b || 0); });
    maxV = niceMax(maxV);
    const ph = H - T - B, pw = W - L - R, n = Math.max(1, groups.length), step = pw / n;
    let gs = '';
    for (let k = 0; k <= 4; k++) {
      const y = T + ph - ph * k / 4;
      gs += `<line x1="${L}" y1="${y}" x2="${W - R}" y2="${y}" stroke="#e8edf5" stroke-width="1"/>`;
      gs += `<text x="${L - 8}" y="${y + 3.5}" text-anchor="end" class="ax">${fmtAxis(maxV * k / 4)}</text>`;
    }
    let bars = '';
    groups.forEach((g, i) => {
      const cx = L + step * i + step / 2;
      if (opt.two) {
        const bw = Math.min(18, step * 0.26);
        const ha = ph * (g.a || 0) / maxV, hb = ph * (g.b || 0) / maxV;
        bars += `<rect x="${cx - bw - 3}" y="${T + ph - ha}" width="${bw}" height="${Math.max(0, ha)}" rx="2" fill="#2f6be0"/>`;
        bars += `<rect x="${cx + 3}" y="${T + ph - hb}" width="${bw}" height="${Math.max(0, hb)}" rx="2" fill="#5fcfc0"/>`;
      } else {
        const bw = Math.min(26, step * 0.36);
        const h1 = ph * (g.a || 0) / maxV;
        bars += `<rect x="${cx - bw / 2}" y="${T + ph - h1}" width="${bw}" height="${Math.max(0, h1)}" rx="2" fill="#2f6be0"/>`;
        bars += `<text x="${cx}" y="${T + ph - h1 - 5}" text-anchor="middle" class="ax">${g.a || 0}</text>`;
      }
      bars += `<text x="${cx}" y="${H - 10}" text-anchor="middle" class="ax">${esc(g.label)}</text>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" class="barchart">${gs}${bars}</svg>`;
  }

  /* ============================ 登录 ============================ */
  const DEMO_ACCOUNTS = [
    { acc: 'yuanzhang', name: '张国华', role: '院长' },
    { acc: 'pm01', name: '周敏', role: '项目经理' },
    { acc: 'sw01', name: '陈涛', role: '商务部主管' },
    { acc: 'sw02', name: '林珊', role: '商务专员' },
    { acc: 'ds01', name: '郑国栋', role: '设计总监' },
    { acc: 'zg01', name: '李成', role: '主管' },
    { acc: 'fg01', name: '王磊', role: '副主管' },
    { acc: 'sgt01', name: '孙强', role: '施工图部' }
  ];
  const LOGIN_ILLUS = `<svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="20" y="168" width="280" height="6" rx="3" fill="rgba(255,255,255,.32)"/>
    <rect x="78" y="38" width="164" height="106" rx="8" fill="rgba(255,255,255,.93)"/>
    <rect x="88" y="48" width="144" height="86" rx="4" fill="#dfe9ff"/>
    <rect x="99" y="58" width="58" height="8" rx="4" fill="#3b6fe6"/>
    <rect x="99" y="74" width="122" height="5" rx="2.5" fill="#a9c4f7"/>
    <rect x="99" y="86" width="94" height="5" rx="2.5" fill="#a9c4f7"/>
    <rect x="99" y="102" width="22" height="22" rx="3" fill="#7ea6f2"/>
    <rect x="127" y="96" width="22" height="28" rx="3" fill="#3b6fe6"/>
    <rect x="155" y="90" width="22" height="34" rx="3" fill="#7ea6f2"/>
    <rect x="142" y="144" width="36" height="10" rx="3" fill="rgba(255,255,255,.82)"/>
    <rect x="118" y="154" width="84" height="8" rx="4" fill="rgba(255,255,255,.86)"/>
    <rect x="22" y="110" width="80" height="54" rx="6" fill="rgba(255,255,255,.93)"/>
    <rect x="30" y="118" width="64" height="38" rx="3" fill="#dfe9ff"/>
    <rect x="36" y="126" width="30" height="5" rx="2.5" fill="#3b6fe6"/>
    <rect x="36" y="137" width="46" height="4" rx="2" fill="#a9c4f7"/>
    <rect x="36" y="146" width="36" height="4" rx="2" fill="#a9c4f7"/>
    <rect x="14" y="164" width="96" height="7" rx="3.5" fill="rgba(255,255,255,.86)"/>
    <rect x="246" y="96" width="44" height="76" rx="8" fill="rgba(255,255,255,.93)"/>
    <rect x="251" y="104" width="34" height="56" rx="3" fill="#dfe9ff"/>
    <circle cx="268" cy="167" r="3" fill="#3b6fe6"/>
    <rect x="256" y="112" width="24" height="5" rx="2.5" fill="#3b6fe6"/>
    <rect x="256" y="122" width="18" height="4" rx="2" fill="#a9c4f7"/>
    <rect x="196" y="130" width="42" height="38" rx="6" fill="rgba(255,255,255,.78)"/>
    <rect x="204" y="150" width="6" height="12" rx="2" fill="#3b6fe6"/>
    <rect x="214" y="144" width="6" height="18" rx="2" fill="#7ea6f2"/>
    <rect x="224" y="138" width="6" height="24" rx="2" fill="#3b6fe6"/>
  </svg>`;

  function renderLogin() {
    let rem = {};
    try { rem = JSON.parse(localStorage.getItem(LS_REM) || '{}'); } catch (e) {}
    const chips = DEMO_ACCOUNTS.map(a => `<span class="chip" data-act="fill-demo" data-acc="${esc(a.acc)}" title="账号 ${esc(a.acc)}">${esc(a.role)} · ${esc(a.name)}</span>`).join('');
    $('#app').innerHTML = `<div class="login-page">
      <svg class="login-sky" viewBox="0 0 1440 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <g fill="rgba(255,255,255,.07)">
          <rect x="30" y="190" width="160" height="410"/><rect x="205" y="280" width="110" height="320"/>
          <rect x="330" y="350" width="86" height="250"/><rect x="1110" y="160" width="140" height="440"/>
          <rect x="1265" y="250" width="130" height="350"/><rect x="1020" y="360" width="76" height="240"/>
        </g>
        <g fill="rgba(255,255,255,.10)">
          <rect x="52" y="214" width="112" height="360"/><rect x="1140" y="185" width="84" height="390"/>
          <rect x="1290" y="270" width="88" height="300"/>
        </g>
      </svg>
      <div class="login-wrap">
        <div class="login-card">
          <div class="login-left">
            <div class="ll-brand">智营云</div>
            <div class="ll-sub">设计院项目经营管理系统</div>
            <div class="ll-slogan">让经营看得清，让产值算得准</div>
            <div class="ll-illus">${LOGIN_ILLUS}</div>
            <div class="ll-tags">合同 · 请款 · 回款 · 产值 · 排期 · 评审</div>
          </div>
          <div class="login-right">
            <h2>欢迎登录</h2>
            <div class="lr-line"></div>
            <div class="lg-field"><span class="lg-ico">${ICON.user}</span><input id="loginAcc" placeholder="请输入账号" value="${esc(rem.account || '')}" autocomplete="username"></div>
            <div class="lg-field"><span class="lg-ico">${ICON.lock}</span><input id="loginPwd" type="password" placeholder="请输入密码" value="${esc(rem.password || '')}" autocomplete="current-password"></div>
            <div class="lg-row"><label class="chk"><input type="checkbox" id="loginRem" ${rem.account ? 'checked' : ''}> 记住密码</label><a class="lg-forgot" data-act="forgot">忘记密码？</a></div>
            <div class="lg-err" id="loginErr"></div>
            <button class="btn btn-primary btn-block btn-lg" data-act="do-login">登 录</button>
            <div class="demo-box">
              <div class="demo-cap">演示账号（点击自动填充，密码均为 123456）</div>
              <div class="demo-chips">${chips}</div>
            </div>
          </div>
        </div>
        <div class="login-copy">Copyright © 2026 智营云 · 设计院项目经营管理系统</div>
      </div>
    </div>`;
    const pwd = $('#loginPwd');
    if (pwd) pwd.addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
    const acc = $('#loginAcc');
    if (acc) acc.addEventListener('keydown', e => { if (e.key === 'Enter' && pwd) pwd.focus(); });
  }

  function doLogin() {
    const acc = ($('#loginAcc').value || '').trim(), pwd = ($('#loginPwd').value || '').trim();
    const err = $('#loginErr');
    if (!acc || !pwd) { err.textContent = '请输入账号和密码'; return; }
    const u = db.users.filter(x => x.account === acc)[0];
    if (!u || u.password !== pwd) { err.textContent = '账号或密码不正确'; return; }
    user = { account: u.account, role: u.role, personId: u.personId };
    me = person(u.personId);
    try { sessionStorage.setItem(SS_USER, JSON.stringify(user)); } catch (e) {}
    try {
      if ($('#loginRem').checked) localStorage.setItem(LS_REM, JSON.stringify({ account: acc, password: pwd }));
      else localStorage.removeItem(LS_REM);
    } catch (e) {}
    nav('dashboard');
  }
  function doLogout() {
    user = null; me = null;
    try { sessionStorage.removeItem(SS_USER); } catch (e) {}
    location.hash = '#/login';
    render();
  }

  /* ============================ 路由与外壳 ============================ */
  function parseHash() { return (location.hash || '').replace(/^#\/?/, '').split('/').filter(Boolean); }
  function nav(p) {
    const h = '#/' + p;
    if (location.hash === h) render(); else location.hash = h;
  }

  const MENU = [
    { key: 'dashboard', label: '首页', icon: 'home' },
    { group: '项目管理', items: [{ key: 'projects', label: '项目列表', icon: 'folder' }, { key: 'new-project', label: '新建项目', icon: 'plus' }] },
    { group: '合同与资金', items: [{ key: 'contracts', label: '合同台账', icon: 'file' }, { key: 'payments', label: '请款计划', icon: 'list' }, { key: 'receipts', label: '回款与产值', icon: 'yuan' }] },
    { group: '计划与评审', items: [{ key: 'schedule', label: '排期计划', icon: 'calendar' }, { key: 'reviews', label: '评审记录', icon: 'check' }] },
    { key: 'todos', label: '待办提醒', icon: 'bell' },
    { group: '系统', items: [{ key: 'settings', label: '基础设置', icon: 'gear' }] }
  ];

  function menuItem(it, active, todoN) {
    return `<a class="menu-item${active === it.key ? ' on' : ''}" href="#/${it.key}" title="${esc(it.label)}">
      <span class="mi-ico">${ICON[it.icon]}</span><span class="mi-txt">${esc(it.label)}</span>
      ${it.key === 'todos' && todoN ? `<span class="mi-badge">${todoN}</span>` : ''}
    </a>`;
  }
  function buildMenu(active, todoN) {
    let h = '';
    MENU.forEach(m => {
      if (m.items) {
        const its = m.items.filter(it => canSee(it.key));
        if (!its.length) return;
        h += `<div class="menu-group">${esc(m.group)}</div>`;
        its.forEach(it => { h += menuItem(it, active, todoN); });
      } else if (canSee(m.key)) {
        h += menuItem(m, active, todoN);
      }
    });
    return h;
  }
  function shell(active, title, content) {
    const todoN = todosFor(user).length;
    const dm = dept(me.dept);
    const dname = dm ? dm.name : '';
    return `<div class="app${ui.narrow ? ' narrow' : ''}">
      <aside class="sidebar">
        <div class="brand"><span class="brand-mark">营</span><div class="brand-text"><b>智营云</b><small>设计院项目经营管理系统</small></div></div>
        <nav class="menu">${buildMenu(active, todoN)}</nav>
        <div class="side-foot">V1.0 · 演示环境</div>
      </aside>
      <div class="main">
        <header class="topbar">
          <button class="icon-btn" data-act="toggle-side" title="收起 / 展开菜单">${ICON.menu}</button>
          <div class="crumb">${esc(title)}</div>
          <div class="top-right">
            <a class="btn btn-soft" href="#/todos" title="待办提醒">${todoN ? todoN + ' 条待办' : '无待办'}</a>
            <button class="btn btn-soft" data-act="logout">退出</button>
            <div class="user-chip"><span class="avatar">${esc((me.name || '?').slice(0, 1))}</span><div class="uc-txt"><b>${esc(me.name)}</b><small>${esc(user.role)} · ${esc(dname)}</small></div></div>
          </div>
        </header>
        <main class="content">${content}</main>
      </div>
    </div>`;
  }

  function render() {
    const parts = parseHash();
    if (!user) { renderLogin(); return; }
    if (!parts.length || parts[0] === 'login') { nav('dashboard'); return; }
    const m = parts[0];
    if (m === 'project') {
      if (!canSee('projects')) { nav('dashboard'); return; }
      renderProject(parts[1], parts[2] || 'contract');
      return;
    }
    if (!canSee(m)) {
      const fb = user.role === '施工图部' ? 'schedule' : 'dashboard';
      if (m !== 'dashboard') { toast('当前角色无权访问该页面', 'warn'); nav(fb); return; }
    }
    let title = '', html = '';
    switch (m) {
      case 'dashboard': title = '首页'; html = pageDashboard(); break;
      case 'projects': title = '项目列表'; html = pageProjects(); break;
      case 'new-project': title = '新建项目'; html = pageNewProject(); break;
      case 'contracts': title = '合同台账'; html = pageContracts(); break;
      case 'payments': title = '请款计划'; html = pagePayments(); break;
      case 'receipts': title = '回款与产值'; html = pageReceipts(); break;
      case 'schedule': title = '排期计划'; html = pageSchedule(); break;
      case 'reviews': title = '评审记录'; html = pageReviews(); break;
      case 'todos': title = '待办提醒'; html = pageTodos(); break;
      case 'settings': title = '基础设置'; html = pageSettings(); break;
      default: nav('dashboard'); return;
    }
    $('#app').innerHTML = shell(m, title, html);
    if (m === 'new-project') bindNewProject();
  }

  /* ============================ 首页 ============================ */
  function dotColor(st) {
    switch (st) {
      case '方案设计': return '#2f6be0'; case '施工图设计': return '#38b2a3'; case '后期服务': return '#f0a83c';
      case '已完结': return '#8b98ab'; case '暂停': return '#c9d2de'; default: return '#8fb3f5';
    }
  }

  function pageDashboard() {
    const ps = visibleProjects(user);
    const canFin = canSee('receipts');
    const s = summarize(ps);
    const todoList = todosFor(user);
    const rate = s.contract ? Math.round(s.received / s.contract * 1000) / 10 : 0;
    const active = ps.filter(p => p.status !== '已完结' && p.status !== '暂停');

    let cards = '';
    if (canFin) {
      cards = statCard('合同总额', money(s.contract), `共 ${ps.length} 个项目`, 'blue', 'file')
        + statCard('累计回款', money(s.received), `回款率 ${rate}%`, 'green', 'yuan')
        + statCard('已分配产值', money(s.allocated), `未分配 ${money(Math.max(0, s.received - s.allocated))}`, 'violet', 'chart')
        + statCard('待办事项', `${todoList.length} 条`, '请款 · 排期 · 产值提醒', 'amber', 'bell');
    } else if (user.role === '施工图部') {
      let totalN = 0, delayN = 0;
      ps.forEach(p => schNodesOf(p.id).forEach(n => { if (n.type === '施工图') { totalN++; if (schStatus(n) === '已延期') delayN++; } }));
      cards = statCard('项目数', `${ps.length} 个`, '含施工图节点项目', 'blue', 'folder')
        + statCard('施工图节点', `${totalN} 个`, '提资 / 出图节点', 'violet', 'calendar')
        + statCard('延期节点', `${delayN} 个`, delayN ? '需尽快处理' : '暂无延期', delayN ? 'red' : 'green', 'bell')
        + statCard('待办事项', `${todoList.length} 条`, '排期提醒', 'amber', 'bell');
    } else {
      cards = statCard('经手项目', `${ps.length} 个`, '我录入合同的项目', 'blue', 'folder')
        + statCard('合同总额', money(s.contract), '含补充协议变更', 'green', 'file')
        + statCard('进行中项目', `${active.length} 个`, '前期 / 方案 / 施工图 / 后期', 'violet', 'chart')
        + statCard('待办事项', `${todoList.length} 条`, '请款 · 排期提醒', 'amber', 'bell');
    }

    const stOrder = ['前期', '方案设计', '施工图设计', '后期服务', '已完结', '暂停'];
    const stColor = { '前期': '#8fb3f5', '方案设计': '#2f6be0', '施工图设计': '#38b2a3', '后期服务': '#f0a83c', '已完结': '#8b98ab', '暂停': '#c9d2de' };
    const dItems = stOrder.map(st => ({ label: st, value: ps.filter(p => p.status === st).length, color: stColor[st] })).filter(i => i.value > 0);
    const donutCard = `<div class="card"><div class="card-head"><div class="card-title">项目状态分布</div></div>
      <div class="card-body"><div class="donut-wrap">${donutSVG(dItems)}
      <div class="legend">${dItems.map(i => `<div><i style="background:${i.color}"></i>${esc(i.label)}<b>${i.value}</b></div>`).join('') || '暂无项目'}</div>
      </div></div></div>`;

    let barCard;
    if (canFin) {
      const groups = ['d1', 'd2', 'd3'].map(did => {
        let ct = 0, rc = 0;
        ps.filter(p => p.dept === did).forEach(p => { ct += contractTotal(p.id); rc += receivedSum(p.id); });
        return { label: dept(did).name, a: Math.round(ct / 1000) / 10, b: Math.round(rc / 1000) / 10 };
      });
      barCard = `<div class="card"><div class="card-head"><div class="card-title">各部门合同额 / 回款额</div></div>
        <div class="card-body">${barChart(groups, { two: true })}
        <div class="chart-legend"><span><i style="background:#2f6be0"></i>合同额（万元）</span><span><i style="background:#5fcfc0"></i>已回款（万元）</span></div></div></div>`;
    } else {
      const groups = ['d1', 'd2', 'd3'].map(did => ({ label: dept(did).name, a: ps.filter(p => p.dept === did).length, b: 0 }));
      barCard = `<div class="card"><div class="card-head"><div class="card-title">各方案部门项目数</div></div>
        <div class="card-body">${barChart(groups, { two: false })}
        <div class="chart-legend"><span><i style="background:#2f6be0"></i>项目数（个）</span></div></div></div>`;
    }

    const projCards = active.slice(0, 6).map(p => {
      const tot = contractTotal(p.id), rc = receivedSum(p.id), rt = tot ? Math.round(rc / tot * 100) : 0;
      return `<a class="proj-card" href="#/project/${p.id}/contract">
        <div class="pc-top"><span class="pc-dot" style="background:${dotColor(p.status)}"></span><b>${esc(p.name)}</b></div>
        <div class="pc-sub">${esc(p.client)} · ${esc(p.type)} · ${esc(dept(p.dept).name)}</div>
        ${canFin ? `<div class="pc-row"><span>合同额</span><b>${money(tot)}</b></div>
          <div class="prog"><i style="width:${Math.min(100, rt)}%"></i></div>
          <div class="pc-foot"><span>回款率 ${rt}%</span><span class="link-blue">查看 →</span></div>`
        : `<div class="pc-foot" style="margin-top:8px"><span>${badge(p.status)}</span><span class="link-blue">查看 →</span></div>`}
      </a>`;
    }).join('') || '<div class="empty" style="grid-column:1/-1">暂无进行中的项目</div>';

    const todoRows = todoList.slice(0, 5).map(todoHtml).join('') || '<div class="empty">暂无待办，一切正常</div>';
    const actRows = db.activities.slice(0, 6).map(a => `<div class="act-row"><span class="act-av">${esc((a.who || '?').slice(0, 1))}</span><div class="act-txt"><b>${esc(a.who)}</b>（${esc(a.role)}）${esc(a.text)}<span class="act-time">${esc(a.t)}</span></div></div>`).join('') || '<div class="empty">暂无动态</div>';

    return `<div class="stats">${cards}</div>
      <div class="grid-2" style="margin-bottom:16px">${donutCard}${barCard}</div>
      <div class="card" style="margin-bottom:16px">
        <div class="card-head"><div class="card-title">进行中的项目</div><a class="link" href="#/projects">全部项目 →</a></div>
        <div class="card-body"><div class="proj-grid">${projCards}</div></div>
      </div>
      <div class="grid-2">
        <div class="card"><div class="card-head"><div class="card-title">待办提醒</div><a class="link" href="#/todos">全部待办 →</a></div><div class="card-body" style="padding-top:8px">${todoRows}</div></div>
        <div class="card"><div class="card-head"><div class="card-title">最新动态</div></div><div class="card-body" style="padding-top:8px">${actRows}</div></div>
      </div>`;
  }

  /* ============================ 项目列表 ============================ */
  function pageProjects() {
    const canFin = canSee('receipts');
    const showAmt = canSee('contracts');
    const dSel = fv('p_dept'), sSel = fv('p_status'), kw = (fv('p_kw') || '').trim();
    const list = visibleProjects(user).filter(p => {
      if (dSel && p.dept !== dSel) return false;
      if (sSel && p.status !== sSel) return false;
      if (kw && (p.name + p.client + p.code).indexOf(kw) < 0) return false;
      return true;
    });
    const rows = list.map(p => {
      const tot = contractTotal(p.id), rc = receivedSum(p.id), rate = tot ? Math.round(rc / tot * 100) : 0;
      return `<tr>
        <td class="mono">${esc(p.code)}</td>
        <td><a class="link" href="#/project/${p.id}/${user.role === '施工图部' ? 'schedule' : 'contract'}" style="font-weight:500">${esc(p.name)}</a><div class="td-sub">${esc(p.client)} · ${esc(p.type)}</div></td>
        <td>${esc(dept(p.dept).name)}</td>
        <td>${esc(person(p.zg).name)} / ${esc(person(p.fzg).name)}</td>
        ${showAmt ? `<td class="num">${money(tot)}</td>` : ''}
        ${showAmt && canFin ? `<td class="num">${rate}%</td>` : ''}
        <td>${badge(p.status)}</td>
        <td class="ops"><a class="link" href="#/project/${p.id}/${user.role === '施工图部' ? 'schedule' : 'contract'}">查看</a></td>
      </tr>`;
    }).join('');
    const cols = 6 + (showAmt ? 1 : 0) + (showAmt && canFin ? 1 : 0);
    const deptOpts = [{ v: '', l: '全部方案部门' }, { v: 'd1', l: '设计一部' }, { v: 'd2', l: '设计二部' }, { v: 'd3', l: '设计三部' }];
    const stOpts = ['', '前期', '方案设计', '施工图设计', '后期服务', '已完结', '暂停'].map(s => ({ v: s, l: s || '全部状态' }));
    return `<div class="card filter-bar">
        <select data-filter="p_dept">${opts(deptOpts, dSel)}</select>
        <select data-filter="p_status">${opts(stOpts, sSel)}</select>
        <input type="text" data-filter="p_kw" placeholder="项目名称 / 甲方 / 编号" value="${esc(kw)}">
        <button class="btn btn-primary" data-act="apply-filter">查询</button>
        <button class="btn btn-line" data-act="reset-filter">重置</button>
        <span class="spacer"></span><span class="fb-count">共 ${list.length} 个项目</span>
      </div>
      <div class="card"><div class="table-wrap"><table class="tbl">
        <thead><tr><th>项目编号</th><th>项目名称 / 甲方</th><th>方案部门</th><th>主管 / 副主管</th>${showAmt ? '<th class="num">合同总额</th>' : ''}${showAmt && canFin ? '<th class="num">回款率</th>' : ''}<th>状态</th><th>操作</th></tr></thead>
        <tbody>${rows || `<tr><td colspan="${cols}"><div class="empty">没有符合条件的项目</div></td></tr>`}</tbody>
      </table></div></div>`;
  }

  /* ============================ 项目详情 ============================ */
  const TABS = [['contract', '合同'], ['payments', '请款计划'], ['receipts', '回款与产值'], ['schedule', '排期计划'], ['reviews', '评审记录']];

  function renderProject(pid, tab) {
    const p = project(pid);
    if (!p) { nav('projects'); return; }
    const inScope = visibleProjects(user).some(x => x.id === p.id);
    if (!inScope) {
      $('#app').innerHTML = shell('projects', '项目详情', '<div class="card"><div class="empty">当前账号无权查看该项目</div></div>');
      return;
    }
    const canFin = canSee('receipts');
    const isSgt = user.role === '施工图部';
    if (isSgt) tab = 'schedule';
    else if (tab === 'receipts' && !canFin) tab = 'contract';
    const tot = contractTotal(p.id), rate = tot ? Math.round(receivedSum(p.id) / tot * 1000) / 10 : 0;
    const sumItems = [];
    if (!isSgt) {
      sumItems.push(['合同总额', money(tot)]);
      sumItems.push(['累计请款', money(paidSum(p.id))]);
      sumItems.push(['累计开票', money(invoicedSum(p.id))]);
      if (canFin) {
        sumItems.push(['累计回款', money(receivedSum(p.id))]);
        sumItems.push(['回款率', rate + '%']);
        sumItems.push(['已分配产值', money(allocatedSum(p.id))]);
        sumItems.push(['未分配回款', money(Math.max(0, receivedSum(p.id) - allocatedSum(p.id)))]);
      }
    }
    const sumHtml = sumItems.map(it => `<div class="ps-item"><span>${esc(it[0])}</span><b>${esc(it[1])}</b></div>`).join('');
    const tabLinks = TABS.filter(t => isSgt ? t[0] === 'schedule' : (t[0] !== 'receipts' || canFin)).map(t => `<a class="tab${t[0] === tab ? ' on' : ''}" href="#/project/${p.id}/${t[0]}">${t[1]}</a>`).join('');

    let body = '';
    if (isSgt) body = tabSchedule(p);
    else if (tab === 'contract') body = tabContract(p);
    else if (tab === 'payments') body = tabPayments(p);
    else if (tab === 'receipts') body = tabReceipts(p);
    else if (tab === 'schedule') body = tabSchedule(p);
    else body = tabReviews(p);

    const html = `<div class="pd-top"><a class="link" href="#/projects">← 项目列表</a></div>
      <div class="pd-title"><h1>${esc(p.name)} ${badge(p.status)}</h1></div>
      <div class="pd-meta">
        <span>编号 <b>${esc(p.code)}</b></span><span>甲方 <b>${esc(p.client)}</b></span><span>类型 <b>${esc(p.type)}</b></span>
        <span>方案部门 <b>${esc(dept(p.dept).name)}</b></span><span>设计总监 <b>${esc(person(p.ds).name)}</b></span>
        <span>主管 <b>${esc(person(p.zg).name)}</b></span><span>副主管 <b>${esc(person(p.fzg).name)}</b></span>
        <span>商务对接 <b>${esc(person(p.bd).name)}</b></span>
      </div>
      ${sumHtml ? `<div class="pd-sum">${sumHtml}</div>` : ''}
      <div class="tabs">${tabLinks}</div>
      ${body}`;
    $('#app').innerHTML = shell('projects', '项目详情', html);
  }

  function tabContract(p) {
    const c = contractOf(p.id), canEdit = canEditContract(p);
    const total = contractTotal(p.id), planned = plannedPay(p.id);
    let h = '';
    if (planned > total + 0.5) h += `<div class="banner danger">已计划请款 ${money(planned)} 超出合同总额 ${money(total)}，超出 <b>${money(planned - total)}</b>，请主管 / 副主管调整请款计划。</div>`;
    if (!c) {
      return h + `<div class="card"><div class="empty">尚未录入主合同${canEdit ? `<div style="margin-top:12px"><button class="btn btn-primary" data-act="edit-contract" data-pid="${p.id}">新增主合同</button></div>` : '<div style="margin-top:8px;font-size:12px">主合同由商务部录入后会自动同步到这里</div>'}</div></div>`;
    }
    const ams = amendmentsOf(c.id);
    const amSum = ams.reduce((s, a) => s + num(a.amount), 0);
    h += `<div class="card"><div class="card-head"><div class="card-title">主合同</div>${canEdit ? `<button class="btn btn-line btn-sm" data-act="edit-contract" data-pid="${p.id}">编辑合同</button>` : ''}</div>
      <div class="card-body"><div class="kv-grid">
        ${kv('合同编号', `<span class="mono">${esc(c.no)}</span>`)}
        ${kv('合同名称', esc(c.name))}
        ${kv('签订日期', esc(c.signDate))}
        ${kv('合同金额（含税）', `<b>${money(c.amount)}</b>`)}
        ${kv('税率', c.taxRate === '' || c.taxRate == null ? '—' : esc(c.taxRate) + '%')}
        ${kv('合同状态', badge(c.status))}
        ${kv('附件', c.attachment ? esc(c.attachment) : '—')}
        ${kv('录入人', esc(person(c.by).name))}
      </div></div></div>`;
    h += `<div class="card section-gap"><div class="card-head"><div class="card-title">补充协议（${ams.length}）</div>${canEdit ? `<button class="btn btn-primary btn-sm" data-act="add-amendment" data-pid="${p.id}">+ 新增补充协议</button>` : ''}</div>
      <div class="card-body flush">${ams.length ? `<div class="table-wrap"><table class="tbl">
        <thead><tr><th>变更编号</th><th>签订日期</th><th class="num">变更金额</th><th>变更原因</th><th>录入人</th></tr></thead>
        <tbody>${ams.map(a => `<tr><td class="mono">${esc(a.no)}</td><td>${esc(a.signDate)}</td><td class="num ${a.amount < 0 ? 'neg' : 'pos'}">${a.amount > 0 ? '+' : ''}${money(a.amount)}</td><td>${esc(a.reason)}</td><td>${esc(person(a.by).name)}</td></tr>`).join('')}</tbody>
      </table></div>` : '<div class="empty">暂无补充协议</div>'}</div></div>`;
    h += `<div class="banner info section-gap">原合同额 ${money(c.amount)} ${amSum >= 0 ? '+' : '−'} 累计变更 ${money(Math.abs(amSum))} = <b>合同总额 ${money(total)}</b>　|　补充协议由商务部录入，主管 / 副主管只读并据此调整请款计划。</div>`;
    return h;
  }

  function reviewOfNode(nid) { return db.reviews.filter(r => r.nid === nid)[0] || null; }

  function tabPayments(p) {
    const nodes = payNodesOf(p.id), canEdit = canEditPayment(p);
    const total = contractTotal(p.id), planned = plannedPay(p.id), rest = total - planned;
    let h = `<div class="mini-stats">
      <div class="ms"><span>合同总额</span><b>${money(total)}</b></div>
      <div class="ms"><span>已计划请款</span><b>${money(planned)}</b></div>
      <div class="ms ${rest < 0 ? 'red' : ''}"><span>未计划余额</span><b>${money(rest)}</b></div>
      <div class="ms"><span>节点数</span><b>${nodes.length} 期</b></div>
    </div>`;
    if (planned > total + 0.5) h += `<div class="banner danger">已计划请款超出合同总额 ${money(planned - total)}，请调整节点金额。</div>`;
    const rows = nodes.map(n => {
      const od = isPayOverdue(n);
      const odDays = od ? -diffDays(today(), n.planDate) : 0;
      const rv = reviewOfNode(n.id);
      const warn = rv && rv.result !== '通过' ? ` <span class="badge b-amber" title="${esc(rv.note)}">评审：${esc(rv.result)}</span>` : '';
      let ops = '';
      if (canEdit) {
        ops += `<button class="btn-link" data-act="edit-paynode" data-id="${n.id}">编辑</button>`;
        if (n.status === '未请') ops += ` <button class="btn-link" data-act="pay-paynode" data-id="${n.id}">登记请款</button>`;
        if (n.status === '已请') ops += ` <button class="btn-link" data-act="invoice-paynode" data-id="${n.id}">登记开票</button>`;
        if (n.status === '已请' || n.status === '已开票') ops += ` <button class="btn-link" data-act="add-receipt" data-pid="${p.id}" data-node="${n.id}">登记回款</button>`;
      } else {
        ops = '<span class="td-sub">只读</span>';
      }
      return `<tr class="${od ? 'row-danger' : ''}">
        <td><b style="font-weight:500">${esc(n.name)}</b></td>
        <td><span class="td-sub" style="margin-top:0">${esc(n.trigger || '—')}</span></td>
        <td class="num">${esc(n.ratio)}%</td>
        <td class="num">${money(n.amount)}</td>
        <td>${esc(n.planDate || '—')}${od ? `<div class="td-sub" style="color:#cf3f32">已逾期 ${odDays} 天</div>` : ''}</td>
        <td>${badge(n.status)}${warn}</td>
        <td>${n.actualPayDate ? `${esc(n.actualPayDate)}<div class="td-sub">${money(n.actualPayAmount)}</div>` : '—'}</td>
        <td>${n.invoiceDate ? `${esc(n.invoiceDate)}<div class="td-sub">${money(n.invoiceAmount)} · ${esc(n.invoiceNo || '—')}</div>` : '—'}</td>
        <td class="ops">${ops}</td>
      </tr>`;
    }).join('');
    h += `<div class="card"><div class="card-head"><div class="card-title">请款进度计划（仅向甲方请款）</div>${canEdit ? `<button class="btn btn-primary btn-sm" data-act="add-paynode" data-pid="${p.id}">+ 新增请款节点</button>` : ''}</div>
      <div class="card-body flush"><div class="table-wrap"><table class="tbl">
        <thead><tr><th>期次 / 节点</th><th>触发条件</th><th class="num">比例</th><th class="num">金额</th><th>计划请款</th><th>状态</th><th>实际请款</th><th>开票 / 发票</th><th>操作</th></tr></thead>
        <tbody>${rows || `<tr><td colspan="9"><div class="empty">尚未编制请款计划${canEdit ? '，点击右上角新增节点' : ''}</div></td></tr>`}</tbody>
      </table></div></div></div>`;
    return h;
  }

  function tabReceipts(p) {
    const canReg = canEditReceipt(p), canAlloc = canAllocate(p);
    const rs = receiptsOf(p.id);
    let unTotal = 0;
    rs.forEach(r => { unTotal += Math.max(0, num(r.amount) - allocSum(r.id)); });
    let h = `<div class="mini-stats">
      <div class="ms"><span>累计回款</span><b>${money(receivedSum(p.id))}</b></div>
      <div class="ms"><span>已分配产值</span><b>${money(allocatedSum(p.id))}</b></div>
      <div class="ms ${unTotal > 0 ? 'red' : ''}"><span>未分配回款</span><b>${money(unTotal)}</b></div>
    </div>`;
    const recRows = rs.map(r => {
      const un = num(r.amount) - allocSum(r.id), st = allocState(r);
      const node = db.paymentNodes.filter(n => n.id === r.nid)[0];
      let op = '<span class="td-sub">—</span>';
      if (canAlloc && un > 0.5) op = `<button class="btn btn-primary btn-sm" data-act="alloc-receipt" data-id="${r.id}">分配产值</button>`;
      else if (canAlloc) op = '<span class="td-sub">已分完</span>';
      return `<tr>
        <td class="mono">${esc(r.no)}</td>
        <td>${esc(r.date)}</td>
        <td class="num"><b>${money(r.amount)}</b></td>
        <td>${esc(r.method || '—')}</td>
        <td>${node ? esc(node.name) : '<span class="td-sub">未关联</span>'}</td>
        <td>${badge(st)}</td>
        <td class="num">${money(allocSum(r.id))}</td>
        <td class="num">${un > 0.5 ? money(un) : '—'}</td>
        <td>${esc(person(r.by).name)}</td>
        <td class="ops">${op}</td>
      </tr>`;
    }).join('');
    h += `<div class="card"><div class="card-head"><div class="card-title">回款记录（${rs.length} 笔）</div>${canReg ? `<button class="btn btn-primary btn-sm" data-act="add-receipt" data-pid="${p.id}">+ 登记回款</button>` : ''}</div>
      <div class="card-body flush"><div class="table-wrap"><table class="tbl">
        <thead><tr><th>回款编号</th><th>到账日期</th><th class="num">到账金额</th><th>到账方式</th><th>关联请款节点</th><th>分配状态</th><th class="num">已分配</th><th class="num">未分配</th><th>登记人</th><th>操作</th></tr></thead>
        <tbody>${recRows || '<tr><td colspan="10"><div class="empty">暂无回款记录</div></td></tr>'}</tbody>
      </table></div></div></div>`;

    const allocs = [];
    rs.forEach(r => allocsOfReceipt(r.id).forEach(a => allocs.push({ a, r })));
    const allocRows = allocs.map(x => `<tr>
      <td class="mono">${esc(x.a.id)}</td>
      <td class="mono">${esc(x.r.no)}</td>
      <td>${esc(person(x.a.to).name)} <span class="badge b-${person(x.a.to).role === '主管' ? 'blue' : 'violet'}">${esc(person(x.a.to).role)}</span></td>
      <td class="num">${money(x.a.amount)}</td>
      <td class="num">${(num(x.a.amount) / num(x.r.amount) * 100).toFixed(1)}%</td>
      <td>${esc(person(x.a.by).name)}</td>
      <td>${esc(x.a.date)}</td>
    </tr>`).join('');
    h += `<div class="card section-gap"><div class="card-head"><div class="card-title">产值分配明细（${allocs.length} 条）</div></div>
      <div class="card-body flush"><div class="table-wrap"><table class="tbl">
        <thead><tr><th>分配编号</th><th>回款编号</th><th>归属对象</th><th class="num">分配金额</th><th class="num">占回款比例</th><th>设计总监</th><th>分配日期</th></tr></thead>
        <tbody>${allocRows || '<tr><td colspan="7"><div class="empty">暂无产值分配</div></td></tr>'}</tbody>
      </table></div></div></div>`;
    return h;
  }

  function tabSchedule(p) {
    const items = schNodesOf(p.id);
    const canAdd = (user.role === '主管' || user.role === '副主管') && isOwn(p) || user.role === '施工图部';
    const rows = items.map(n => {
      const st = schStatus(n);
      const late = st === '已延期' ? diffDays(n.planDate, today()) : 0;
      let ops = '<span class="td-sub">只读</span>';
      if (canEditSch(p, n)) {
        ops = `<button class="btn-link" data-act="edit-schedule" data-id="${n.id}">编辑</button>` + (n.actualDate ? '' : ` <button class="btn-link" data-act="done-schedule" data-id="${n.id}">标记完成</button>`);
      }
      return `<tr class="${st === '已延期' ? 'row-danger' : ''}">
        <td><b style="font-weight:500">${esc(n.name)}</b></td>
        <td>${badge(n.type)}</td>
        <td>${esc(n.owner)}</td>
        <td>${esc(n.planDate || '—')}</td>
        <td>${esc(n.actualDate || '—')}</td>
        <td>${badge(st)}</td>
        <td class="num">${late ? `<span class="neg">${late} 天</span>` : '—'}</td>
        <td class="ops">${ops}</td>
      </tr>`;
    }).join('');
    return `<div class="card"><div class="card-head"><div class="card-title">排期计划</div>${canAdd ? `<button class="btn btn-primary btn-sm" data-act="add-schedule" data-pid="${p.id}">+ 新增节点</button>` : ''}</div>
      <div class="card-body flush"><div class="table-wrap"><table class="tbl">
        <thead><tr><th>节点</th><th>类型</th><th>负责</th><th>计划完成</th><th>实际完成</th><th>状态</th><th class="num">延期</th><th>操作</th></tr></thead>
        <tbody>${rows || `<tr><td colspan="8"><div class="empty">暂无排期节点</div></td></tr>`}</tbody>
      </table></div></div>
      <div class="banner info" style="margin:12px 16px 14px">方案类节点由主管 / 副主管维护，施工图节点（提资、出图）由施工图部维护；计划完成日已过且未完成 → 自动标「已延期」。</div>
    </div>`;
  }

  function tabReviews(p) {
    const canEdit = canEditReview(p);
    const list = db.reviews.filter(r => r.pid === p.id).sort((a, b) => (a.date < b.date ? 1 : -1));
    const rows = list.map(r => {
      const sn = db.scheduleNodes.filter(s => s.id === r.sid)[0];
      const pn = db.paymentNodes.filter(n => n.id === r.nid)[0];
      return `<tr>
        <td class="mono">${esc(r.no)}</td>
        <td>${esc(r.type)}</td>
        <td>${esc(r.date)}</td>
        <td>${badge(r.result)}</td>
        <td>${esc(r.note)}</td>
        <td>${sn ? esc(sn.name) : '—'}</td>
        <td>${pn ? esc(pn.name) : '—'}</td>
        <td>${esc(person(r.by).name)}</td>
        <td class="ops">${canEdit ? `<button class="btn-link" data-act="edit-review" data-id="${r.id}">编辑</button>` : '<span class="td-sub">只读</span>'}</td>
      </tr>`;
    }).join('');
    return `<div class="card"><div class="card-head"><div class="card-title">评审记录（轻量版）</div>${canEdit ? `<button class="btn btn-primary btn-sm" data-act="add-review" data-pid="${p.id}">+ 新增评审记录</button>` : ''}</div>
      <div class="card-body flush"><div class="table-wrap"><table class="tbl">
        <thead><tr><th>评审编号</th><th>评审类型</th><th>评审日期</th><th>结论</th><th>一句话说明</th><th>关联排期节点</th><th>关联请款节点</th><th>录入人</th><th>操作</th></tr></thead>
        <tbody>${rows || `<tr><td colspan="9"><div class="empty">暂无评审记录</div></td></tr>`}</tbody>
      </table></div></div>
      <div class="banner info" style="margin:12px 16px 14px">一期为轻量版：只记录评审时间、类型、结论与一句话说明；意见明细、整改回复、复审闭环留待二期。</div>
    </div>`;
  }

  /* ============================ 其它页面 ============================ */
  function pageContracts() {
    const ps = visibleProjects(user);
    const dSel = fv('c_dept'), kw = (fv('c_kw') || '').trim();
    const pids = ps.filter(p => (!dSel || p.dept === dSel) && (!kw || (p.name + p.client + p.code).indexOf(kw) >= 0)).map(p => p.id);
    const list = db.contracts.filter(c => pids.indexOf(c.pid) >= 0);
    const rows = list.map(c => {
      const p = project(c.pid);
      const am = amendmentsOf(c.id).reduce((s, a) => s + num(a.amount), 0);
      return `<tr>
        <td class="mono">${esc(c.no)}</td>
        <td><b style="font-weight:500">${esc(c.name)}</b><div class="td-sub">${esc(p ? p.name : '')}</div></td>
        <td>${esc(p ? p.client : '—')}</td>
        <td>${esc(c.signDate)}</td>
        <td class="num">${money(c.amount)}</td>
        <td class="num ${am < 0 ? 'neg' : ''}">${am ? (am > 0 ? '+' : '') + money(am) : '—'}</td>
        <td class="num"><b>${money(contractTotal(c.pid))}</b></td>
        <td>${badge(c.status)}</td>
        <td class="ops"><a class="link" href="#/project/${c.pid}/contract">查看</a></td>
      </tr>`;
    }).join('');
    return `<div class="card filter-bar">
        <select data-filter="c_dept">${opts([{ v: '', l: '全部方案部门' }, { v: 'd1', l: '设计一部' }, { v: 'd2', l: '设计二部' }, { v: 'd3', l: '设计三部' }], dSel)}</select>
        <input type="text" data-filter="c_kw" placeholder="项目 / 甲方 / 编号" value="${esc(kw)}">
        <button class="btn btn-primary" data-act="apply-filter">查询</button>
        <button class="btn btn-line" data-act="reset-filter">重置</button>
        <span class="spacer"></span><span class="fb-count">共 ${list.length} 份合同</span>
      </div>
      <div class="card"><div class="table-wrap"><table class="tbl">
        <thead><tr><th>合同编号</th><th>合同名称 / 项目</th><th>甲方</th><th>签订日期</th><th class="num">原合同额</th><th class="num">累计变更</th><th class="num">合同总额</th><th>状态</th><th>操作</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="9"><div class="empty">暂无合同</div></td></tr>'}</tbody>
      </table></div></div>`;
  }

  function pagePayments() {
    const ps = visibleProjects(user);
    const dSel = fv('pay_dept'), sSel = fv('pay_status'), oSel = fv('pay_over');
    const list = [];
    ps.forEach(p => {
      if (dSel && p.dept !== dSel) return;
      payNodesOf(p.id).forEach(n => {
        const od = isPayOverdue(n);
        if (sSel && n.status !== sSel) return;
        if (oSel === 'overdue' && !od) return;
        list.push({ p, n, od });
      });
    });
    list.sort((a, b) => {
      if (a.od !== b.od) return a.od ? -1 : 1;
      return (a.n.planDate || '9999') < (b.n.planDate || '9999') ? -1 : 1;
    });
    let planSum = 0, paid = 0, inv = 0, odSum = 0, odCnt = 0;
    list.forEach(x => {
      planSum += num(x.n.amount);
      paid += x.n.actualPayAmount === '' ? 0 : num(x.n.actualPayAmount);
      inv += x.n.invoiceAmount === '' ? 0 : num(x.n.invoiceAmount);
      if (x.od) { odCnt++; odSum += num(x.n.amount); }
    });
    const rows = list.map(x => {
      const p = x.p, n = x.n, od = x.od, odDays = od ? -diffDays(today(), n.planDate) : 0;
      return `<tr class="${od ? 'row-danger' : ''}">
        <td><a class="link" href="#/project/${p.id}/payments">${esc(p.name)}</a><div class="td-sub">${esc(p.code)} · ${esc(dept(p.dept).name)}</div></td>
        <td>${esc(n.name)}</td>
        <td>${esc(n.planDate || '—')}${od ? `<div class="td-sub" style="color:#cf3f32">已逾期 ${odDays} 天</div>` : ''}</td>
        <td class="num">${money(n.amount)}</td>
        <td>${badge(n.status)}</td>
        <td class="ops"><a class="link" href="#/project/${p.id}/payments">查看</a></td>
      </tr>`;
    }).join('');
    return `<div class="stats">
        ${statCard('计划请款总额', money(planSum), `共 ${list.length} 期节点`, 'blue', 'list')}
        ${statCard('已请金额', money(paid), '含已开票 / 已回款', 'green', 'yuan')}
        ${statCard('已开票金额', money(inv), '按开票金额合计', 'violet', 'file')}
        ${statCard('逾期节点', `${odCnt} 期`, `涉及金额 ${money(odSum)}`, odCnt ? 'red' : 'green', 'bell')}
      </div>
      <div class="card filter-bar">
        <select data-filter="pay_dept">${opts([{ v: '', l: '全部方案部门' }, { v: 'd1', l: '设计一部' }, { v: 'd2', l: '设计二部' }, { v: 'd3', l: '设计三部' }], dSel)}</select>
        <select data-filter="pay_status">${opts([{ v: '', l: '全部状态' }, { v: '未请', l: '未请' }, { v: '已请', l: '已请' }, { v: '已开票', l: '已开票' }, { v: '已回款', l: '已回款' }], sSel)}</select>
        <select data-filter="pay_over">${opts([{ v: '', l: '全部节点' }, { v: 'overdue', l: '仅看逾期' }], oSel)}</select>
        <button class="btn btn-primary" data-act="apply-filter">查询</button>
        <button class="btn btn-line" data-act="reset-filter">重置</button>
        <span class="spacer"></span><span class="fb-count">共 ${list.length} 期</span>
      </div>
      <div class="card"><div class="table-wrap"><table class="tbl">
        <thead><tr><th>项目</th><th>请款节点</th><th>计划请款</th><th class="num">金额</th><th>状态</th><th>操作</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="6"><div class="empty">没有符合条件的请款节点</div></td></tr>'}</tbody>
      </table></div></div>`;
  }

  function pageReceipts() {
    const ps = visibleProjects(user);
    const dSel = fv('r_dept'), sSel = fv('r_state');
    const list = [];
    ps.forEach(p => {
      if (dSel && p.dept !== dSel) return;
      receiptsOf(p.id).forEach(r => {
        const un = num(r.amount) - allocSum(r.id), st = allocState(r);
        if (sSel && st !== sSel) return;
        list.push({ p, r, un, st });
      });
    });
    let totalRc = 0, totalAl = 0;
    list.forEach(x => { totalRc += num(x.r.amount); totalAl += num(x.r.amount) - x.un; });
    const recRows = list.map(x => {
      const p = x.p, r = x.r;
      const canAlloc = canAllocate(p);
      let op = '<span class="td-sub">—</span>';
      if (canAlloc && x.un > 0.5) op = `<button class="btn btn-primary btn-sm" data-act="alloc-receipt" data-id="${r.id}">分配产值</button>`;
      else if (canAlloc) op = '<span class="td-sub">已分完</span>';
      return `<tr>
        <td class="mono">${esc(r.no)}</td>
        <td><a class="link" href="#/project/${p.id}/receipts">${esc(p.name)}</a><div class="td-sub">${esc(dept(p.dept).name)}</div></td>
        <td>${esc(r.date)}</td>
        <td class="num"><b>${money(r.amount)}</b></td>
        <td>${badge(x.st)}</td>
        <td class="num">${money(num(r.amount) - x.un)}</td>
        <td class="num">${x.un > 0.5 ? money(x.un) : '—'}</td>
        <td class="ops">${op}</td>
      </tr>`;
    }).join('');

    /* 产值排行（按个人） */
    const map = {};
    ps.forEach(p => {
      receiptsOf(p.id).forEach(r => {
        allocsOfReceipt(r.id).forEach(a => {
          if (!map[a.to]) map[a.to] = { total: 0, cnt: 0 };
          map[a.to].total += num(a.amount); map[a.to].cnt++;
        });
      });
    });
    const arr = Object.keys(map).map(k => {
      const pp = person(k);
      return { id: k, name: pp.name, role: pp.role, did: pp.dept, dname: dept(pp.dept).name, total: map[k].total, cnt: map[k].cnt };
    }).filter(x => !dSel || x.did === dSel).sort((a, b) => b.total - a.total);
    const sumAll = arr.reduce((s, x) => s + x.total, 0) || 1;
    const maxVal = arr.length ? arr[0].total : 1;
    const rankRows = arr.map((x, i) => `<tr>
      <td class="num" style="width:44px">${i + 1}</td>
      <td><b style="font-weight:500">${esc(x.name)}</b> <span class="badge b-${x.role === '主管' ? 'blue' : 'violet'}">${esc(x.role)}</span></td>
      <td>${esc(x.dname)}</td>
      <td class="num">${money(x.total)}</td>
      <td style="width:32%"><div class="prog" style="margin:0 0 2px"><i style="width:${Math.round(x.total / maxVal * 100)}%"></i></div></td>
      <td class="num">${(x.total / sumAll * 100).toFixed(1)}%</td>
      <td class="num">${x.cnt} 笔</td>
    </tr>`).join('');

    return `<div class="stats">
        ${statCard('累计回款', money(totalRc), `${list.length} 笔到账`, 'green', 'yuan')}
        ${statCard('已分配产值', money(totalAl), '已分到主管 / 副主管', 'violet', 'chart')}
        ${statCard('未分配回款', money(Math.max(0, totalRc - totalAl)), '待设计总监分配', (totalRc - totalAl) > 0.5 ? 'amber' : 'green', 'bell')}
        ${statCard('回款 / 产值人数', `${arr.length} 人`, '有产值记录的主管 / 副主管', 'blue', 'user')}
      </div>
      <div class="card filter-bar">
        <select data-filter="r_dept">${opts([{ v: '', l: '全部方案部门' }, { v: 'd1', l: '设计一部' }, { v: 'd2', l: '设计二部' }, { v: 'd3', l: '设计三部' }], dSel)}</select>
        <select data-filter="r_state">${opts([{ v: '', l: '全部分配状态' }, { v: '未分配', l: '未分配' }, { v: '部分分配', l: '部分分配' }, { v: '已分配', l: '已分配' }], sSel)}</select>
        <button class="btn btn-primary" data-act="apply-filter">查询</button>
        <button class="btn btn-line" data-act="reset-filter">重置</button>
        <span class="spacer"></span><span class="fb-count">共 ${list.length} 笔回款</span>
      </div>
      <div class="card" style="margin-bottom:16px"><div class="card-head"><div class="card-title">回款记录</div></div>
        <div class="card-body flush"><div class="table-wrap"><table class="tbl">
          <thead><tr><th>回款编号</th><th>项目</th><th>到账日期</th><th class="num">到账金额</th><th>分配状态</th><th class="num">已分配</th><th class="num">未分配</th><th>操作</th></tr></thead>
          <tbody>${recRows || '<tr><td colspan="8"><div class="empty">暂无回款记录</div></td></tr>'}</tbody>
        </table></div></div></div>
      <div class="card"><div class="card-head"><div class="card-title">产值统计（按主管 / 副主管）</div><span class="fb-count">合计 ${money(arr.reduce((s, x) => s + x.total, 0))}</span></div>
        <div class="card-body flush"><div class="table-wrap"><table class="tbl">
          <thead><tr><th class="num">排名</th><th>姓名 / 岗位</th><th>方案部门</th><th class="num">产值（已分配）</th><th>占比</th><th class="num">占比值</th><th class="num">分配笔数</th></tr></thead>
          <tbody>${rankRows || '<tr><td colspan="7"><div class="empty">暂无产值分配记录</div></td></tr>'}</tbody>
        </table></div></div></div>`;
  }

  function pageSchedule() {
    const ps = visibleProjects(user);
    const sSel = fv('sc_status'), dSel = fv('sc_dept');
    const list = [];
    ps.forEach(p => {
      if (dSel && p.dept !== dSel) return;
      schNodesOf(p.id).forEach(n => {
        const st = schStatus(n);
        if (sSel && st !== sSel) return;
        list.push({ p, n, st });
      });
    });
    list.sort((a, b) => {
      const rank = { '已延期': 0, '进行中': 1, '未排期': 2, '已完成': 3 };
      if (rank[a.st] !== rank[b.st]) return rank[a.st] - rank[b.st];
      return (a.n.planDate || '9999') < (b.n.planDate || '9999') ? -1 : 1;
    });
    const rows = list.map(x => {
      const late = x.st === '已延期' ? diffDays(x.n.planDate, today()) : 0;
      return `<tr class="${x.st === '已延期' ? 'row-danger' : ''}">
        <td><a class="link" href="#/project/${x.p.id}/schedule">${esc(x.p.name)}</a></td>
        <td>${esc(x.n.name)}</td>
        <td>${esc(x.n.type)}</td>
        <td>${esc(x.n.owner)}</td>
        <td>${esc(x.n.planDate || '—')}</td>
        <td>${esc(x.n.actualDate || '—')}</td>
        <td>${badge(x.st)}</td>
        <td class="num">${late ? `<span class="neg">${late} 天</span>` : '—'}</td>
        <td class="ops"><a class="link" href="#/project/${x.p.id}/schedule">查看</a></td>
      </tr>`;
    }).join('');
    return `<div class="card filter-bar">
        <select data-filter="sc_dept">${opts([{ v: '', l: '全部方案部门' }, { v: 'd1', l: '设计一部' }, { v: 'd2', l: '设计二部' }, { v: 'd3', l: '设计三部' }], dSel)}</select>
        <select data-filter="sc_status">${opts([{ v: '', l: '全部状态' }, { v: '已延期', l: '已延期' }, { v: '进行中', l: '进行中' }, { v: '未排期', l: '未排期' }, { v: '已完成', l: '已完成' }], sSel)}</select>
        <button class="btn btn-primary" data-act="apply-filter">查询</button>
        <button class="btn btn-line" data-act="reset-filter">重置</button>
        <span class="spacer"></span><span class="fb-count">共 ${list.length} 个节点</span>
      </div>
      <div class="card"><div class="table-wrap"><table class="tbl">
        <thead><tr><th>项目</th><th>节点</th><th>类型</th><th>负责</th><th>计划完成</th><th>实际完成</th><th>状态</th><th class="num">延期</th><th>操作</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="9"><div class="empty">没有符合条件的排期节点</div></td></tr>'}</tbody>
      </table></div></div>`;
  }

  function pageReviews() {
    const ps = visibleProjects(user);
    const tSel = fv('v_type'), rSel = fv('v_result');
    const pids = ps.map(p => p.id);
    const list = db.reviews.filter(r => pids.indexOf(r.pid) >= 0 && (!tSel || r.type === tSel) && (!rSel || r.result === rSel))
      .sort((a, b) => (a.date < b.date ? 1 : -1));
    const rows = list.map(r => {
      const p = project(r.pid);
      const sn = db.scheduleNodes.filter(s => s.id === r.sid)[0];
      const pn = db.paymentNodes.filter(n => n.id === r.nid)[0];
      return `<tr>
        <td><a class="link" href="#/project/${r.pid}/reviews">${esc(p ? p.name : '—')}</a></td>
        <td>${esc(r.type)}</td>
        <td>${esc(r.date)}</td>
        <td>${badge(r.result)}</td>
        <td>${esc(r.note)}</td>
        <td>${sn ? esc(sn.name) : '—'}${pn ? `<div class="td-sub">请款：${esc(pn.name)}</div>` : ''}</td>
        <td>${esc(person(r.by).name)}</td>
        <td class="ops"><a class="link" href="#/project/${r.pid}/reviews">查看</a></td>
      </tr>`;
    }).join('');
    return `<div class="card filter-bar">
        <select data-filter="v_type">${opts([{ v: '', l: '全部评审类型' }, { v: '内审', l: '内审' }, { v: '甲方评审', l: '甲方评审' }, { v: '施工图审查', l: '施工图审查' }], tSel)}</select>
        <select data-filter="v_result">${opts([{ v: '', l: '全部结论' }, { v: '通过', l: '通过' }, { v: '需修改', l: '需修改' }, { v: '未通过', l: '未通过' }], rSel)}</select>
        <button class="btn btn-primary" data-act="apply-filter">查询</button>
        <button class="btn btn-line" data-act="reset-filter">重置</button>
        <span class="spacer"></span><span class="fb-count">共 ${list.length} 条评审</span>
      </div>
      <div class="card"><div class="table-wrap"><table class="tbl">
        <thead><tr><th>项目</th><th>类型</th><th>评审日期</th><th>结论</th><th>一句话说明</th><th>关联节点</th><th>录入人</th><th>操作</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="8"><div class="empty">没有符合条件的评审记录</div></td></tr>'}</tbody>
      </table></div></div>`;
  }

  function pageTodos() {
    const list = todosFor(user);
    const cnt = { red: 0, amber: 0, blue: 0 };
    list.forEach(t => { cnt[t.level]++; });
    return `<div class="stats" style="grid-template-columns:repeat(3,1fr)">
        ${statCard('紧急待办', `${cnt.red} 条`, '逾期请款 / 排期延期', cnt.red ? 'red' : 'green', 'bell')}
        ${statCard('即将到期', `${cnt.amber} 条`, '请款将到期 / 请款超合同', cnt.amber ? 'amber' : 'green', 'calendar')}
        ${statCard('待分配产值', `${cnt.blue} 条`, '回款超期未分完', cnt.blue ? 'blue' : 'green', 'chart')}
      </div>
      <div class="card"><div class="card-head"><div class="card-title">全部待办（${list.length}）</div></div>
        <div class="card-body" style="padding-top:8px">${list.map(todoHtml).join('') || '<div class="empty">暂无待办，一切正常</div>'}</div></div>`;
  }

  function pageSettings() {
    const totalCount = db.depts.reduce((s, d) => s + (d.count || 0), 0);
    const deptRows = db.depts.map(d => `<tr>
        <td><b style="font-weight:500">${esc(d.name)}</b></td>
        <td class="num">${d.count}</td>
        <td>${esc(d.head || '—')}${d.headTitle ? ` <span class="td-sub">${esc(d.headTitle)}</span>` : ''}</td>
        <td>${esc(d.note || '')}</td>
      </tr>`).join('');
    const accRows = db.users.map(u => `<tr>
        <td class="mono">${esc(u.account)}</td>
        <td>${esc(person(u.personId).name)}</td>
        <td>${esc(u.role)}</td>
        <td>${esc(dept(person(u.personId).dept).name)}</td>
        <td>${u.account === (user.account || '') ? '<span class="badge b-blue">当前登录</span>' : '—'}</td>
      </tr>`).join('');
    return `<div class="card" style="margin-bottom:16px"><div class="card-head"><div class="card-title">组织与编制（全院 ${totalCount} 人）</div></div>
      <div class="card-body flush"><div class="table-wrap"><table class="tbl">
        <thead><tr><th>部门</th><th class="num">人数</th><th>负责人</th><th>岗位构成 / 说明</th></tr></thead>
        <tbody>${deptRows}</tbody>
      </table></div></div></div>
      <div class="card" style="margin-bottom:16px"><div class="card-head"><div class="card-title">系统账号一览（演示）</div><span class="fb-count">初始密码均为 123456</span></div>
        <div class="card-body flush"><div class="table-wrap"><table class="tbl">
          <thead><tr><th>账号</th><th>姓名</th><th>角色</th><th>所属部门</th><th>状态</th></tr></thead>
          <tbody>${accRows}</tbody>
        </table></div></div></div>
      <div class="card" style="margin-bottom:16px"><div class="card-head"><div class="card-title">提醒参数</div></div>
        <div class="card-body"><div class="form-grid" style="max-width:640px">
          ${fld('请款节点提前提醒（天）', `<input id="setPayRemind" type="number" min="1" max="60" value="${esc(db.settings.payRemindDays)}">`)}
          ${fld('回款未分配提醒（天）', `<input id="setAllocRemind" type="number" min="1" max="180" value="${esc(db.settings.allocRemindDays)}">`)}
        </div>
        <div class="form-actions" style="justify-content:flex-start; max-width:640px"><button class="btn btn-primary" data-act="save-settings">保存参数</button></div>
        <div class="modal-note" style="padding-top:12px">编号规则：XM 项目 / HT 合同 / BC 补充协议 / HK 回款 / FP 产值分配 / PS 评审，格式「前缀-年份-三位序号」，每年 1 月 1 日重置。</div>
        </div></div>
      <div class="card"><div class="card-head"><div class="card-title">演示数据</div></div>
        <div class="card-body"><div style="font-size:12.5px; color:#7b8a9e; line-height:1.8; margin-bottom:12px">当前数据保存在浏览器本地（localStorage），刷新不丢；重置会恢复初始 8 个项目 / 8 份合同 / 3 份补充协议 / 26 期请款节点 / 12 笔回款 / 13 条产值分配 / 9 条评审，并退出登录。</div>
        <button class="btn btn-danger" data-act="reset-db">重置演示数据</button></div></div>`;
  }

  /* ============================ 新建项目 ============================ */
  function defaultSchedule(pid) {
    const tpl = [['方案概念', '方案'], ['方案汇报 / 甲方确认', '方案'], ['方案评审', '评审'], ['施工图提资', '施工图'], ['施工图出图', '施工图'], ['交付', '交付']];
    return tpl.map((t, i) => ({ id: pid + '_s' + (i + 1), pid: pid, name: t[0], type: t[1], owner: t[1] === '施工图' ? '施工图部' : '方案组', planDate: '', actualDate: '' }));
  }
  function pageNewProject() {
    const myDept = me.dept;
    const deptsAvail = (user.role === '主管' || user.role === '副主管') ? [{ v: 'd1', l: '设计一部' }, { v: 'd2', l: '设计二部' }, { v: 'd3', l: '设计三部' }].filter(x => x.v === myDept) : [{ v: 'd1', l: '设计一部' }, { v: 'd2', l: '设计二部' }, { v: 'd3', l: '设计三部' }];
    const types = ['住宅景观', '示范区', '商业景观', '文旅景观', '城市更新', '其他'];
    const statuses = ['前期', '方案设计', '施工图设计', '后期服务'];
    return `<div class="card form-card">
      <div class="card-title">新建项目</div>
      <div class="np-grid">
        ${fld('项目名称 *', `<input id="npName" placeholder="请输入项目名称">`)}
        ${fld('甲方名称 *', `<input id="npClient" placeholder="请输入甲方 / 建设单位名称">`)}
        ${fld('项目类型', selectHtml('npType', types, '住宅景观'))}
        ${fld('所属方案部门 *', selectHtml('npDept', deptsAvail, myDept))}
        ${fld('主管 *', `<select id="npZg"></select>`)}
        ${fld('副主管 *', `<select id="npFg"></select>`)}
        ${fld('项目状态', selectHtml('npStatus', statuses, '前期'))}
        ${fld('项目备注', `<input id="npNote" placeholder="选填，一句话说明项目范围">`)}
      </div>
      <div class="np-actions"><a class="btn btn-line" href="#/projects">取消</a><button class="btn btn-primary" id="npSave">保存项目</button></div>
      <div class="np-note">保存后系统自动生成项目编号（XM-年份-序号）与 6 个默认排期节点；主合同请由商务部在项目详情「合同」页签录入。</div>
    </div>`;
  }
  function bindNewProject() {
    const dSel = $('#npDept'); if (!dSel) return;
    function fillPeople() {
      const did = dSel.value;
      const zgs = db.people.filter(p => p.dept === did && p.role === '主管');
      const fgs = db.people.filter(p => p.dept === did && p.role === '副主管');
      $('#npZg').innerHTML = zgs.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('') || '<option value="">（未配置主管）</option>';
      $('#npFg').innerHTML = fgs.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('') || '<option value="">（未配置副主管）</option>';
    }
    dSel.addEventListener('change', fillPeople);
    fillPeople();
    $('#npSave').addEventListener('click', saveNewProject);
  }
  function saveNewProject() {
    const name = ($('#npName').value || '').trim(), client = ($('#npClient').value || '').trim();
    if (!name || !client) { toast('请填写项目名称与甲方名称', 'warn'); return; }
    if (!canSee('new-project')) { toast('当前角色无权新建项目', 'warn'); return; }
    const code = nextNo('XM', db.projects.map(p => p.code));
    const id = 'prj' + Date.now();
    const p = {
      id: id, code: code, name: name, client: client, type: $('#npType').value, dept: $('#npDept').value,
      ds: person(db.people.filter(x => x.dept === $('#npDept').value && x.role === '设计总监')[0].id).id,
      zg: $('#npZg').value, fzg: $('#npFg').value, bd: 'p_sw2', status: $('#npStatus').value, createdAt: today()
    };
    db.projects.push(p);
    defaultSchedule(id).forEach(n => db.scheduleNodes.push(n));
    logAct(`新建项目 ${code}`, id);
    saveDB();
    toast('项目已创建，已生成 6 个默认排期节点', 'ok');
    nav('project/' + id + '/contract');
  }

  /* ============================ 弹窗：合同 ============================ */
  function openContractModal(p) {
    const exist = contractOf(p.id), isNew = !exist;
    const c = exist || { no: nextNo('HT', db.contracts.map(x => x.no)), name: p.name + '设计合同', signDate: today(), amount: '', taxRate: 6, status: '执行中', attachment: '' };
    openModal({
      title: isNew ? '新增主合同' : '编辑主合同',
      body: `<div class="form-grid one">
        ${fld('合同编号', `<input id="mcNo" value="${esc(c.no)}" ${isNew ? '' : 'disabled'}>`)}
        ${fld('合同名称', `<input id="mcName" value="${esc(c.name)}">`)}
        ${fld('签订日期', `<input id="mcDate" type="date" value="${esc(c.signDate)}">`)}
        ${fld('合同金额（含税，元）*', `<input id="mcAmount" type="number" min="0" step="100" value="${esc(c.amount)}" placeholder="含税全额">`)}
        ${fld('税率（%）选填', `<input id="mcTax" type="number" min="0" step="0.5" value="${c.taxRate === '' || c.taxRate == null ? '' : esc(c.taxRate)}">`)}
        ${fld('合同状态', selectHtml('mcStatus', ['执行中', '已完成', '已终止'], c.status))}
      </div><div class="modal-note">合同金额按含税全额记录；补充协议变更后合同总额自动重算。</div>`,
      onSubmit(root) {
        const name = $('#mcName', root).value.trim(), date = $('#mcDate', root).value, amt = Number($('#mcAmount', root).value);
        if (!name || !date || !(amt > 0)) { toast('请完整填写合同名称、签订日期与金额（须大于 0）', 'warn'); return false; }
        const taxV = $('#mcTax', root).value;
        if (isNew) {
          db.contracts.push({ id: 'c_' + Date.now(), pid: p.id, no: $('#mcNo', root).value.trim(), name: name, signDate: date, amount: amt, taxRate: taxV === '' ? '' : Number(taxV), status: $('#mcStatus', root).value, attachment: '', by: user.personId });
          logAct(`录入主合同 ${$('#mcNo', root).value.trim()}（${money(amt)}）`, p.id);
          toast('主合同已保存');
        } else {
          exist.name = name; exist.signDate = date; exist.amount = amt; exist.taxRate = taxV === '' ? '' : Number(taxV); exist.status = $('#mcStatus', root).value;
          logAct(`修改主合同 ${exist.no}（金额 ${money(amt)}）`, p.id);
          toast('主合同已更新');
        }
        saveDB(); render();
      }
    });
  }

  function openAmendmentModal(p) {
    const c = contractOf(p.id);
    if (!c) { toast('请先录入主合同', 'warn'); return; }
    const no = nextNo('BC', db.amendments.map(a => a.no));
    openModal({
      title: '新增补充协议',
      body: `<div class="form-grid one">
        ${fld('关联合同', `<input value="${esc(c.no + ' · ' + c.name)}" disabled>`)}
        ${fld('变更编号', `<input value="${esc(no)}" disabled>`)}
        ${fld('签订日期 *', `<input id="amDate" type="date" value="${today()}">`)}
        ${fld('变更金额（± 元）*', `<input id="amAmount" type="number" step="100" placeholder="增加填正数，减少填负数">`, '如 100000 表示增项，-50000 表示减项（含税全额）')}
        ${fld('变更原因 *', `<input id="amReason" maxlength="60" placeholder="一句话说明，如：增加入口水景专项设计">`)}
      </div><div class="modal-note">保存后合同总额自动重算；若请款计划合计超出新合同总额，系统会标红提示主管 / 副主管调整。</div>`,
      onSubmit(root) {
        const amt = Number($('#amAmount', root).value), reason = $('#amReason', root).value.trim(), date = $('#amDate', root).value;
        if (!date || !amt || !reason) { toast('请填写签订日期、变更金额（不能为 0）与变更原因', 'warn'); return false; }
        if (contractTotal(p.id) + amt <= 0) { toast('变更后合同总额必须大于 0，请检查变更金额', 'warn'); return false; }
        db.amendments.push({ id: 'a_' + Date.now(), pid: p.id, cid: c.id, no: no, signDate: date, amount: amt, reason: reason, by: user.personId });
        logAct(`录入补充协议 ${no}（${amt > 0 ? '+' : ''}${money(amt)}）`, p.id);
        saveDB(); render(); toast('补充协议已录入，合同总额已重算');
      }
    });
  }

  /* ============================ 弹窗：请款 ============================ */
  function openPayNodeModal(p, node) {
    const isNew = !node;
    if (!contractOf(p.id)) { toast('请先由商务部录入主合同，再编制请款计划', 'warn'); return; }
    node = node || { name: '', trigger: '', ratio: '', amount: '', planDate: '', status: '未请', actualPayDate: '', actualPayAmount: '', invoiceDate: '', invoiceAmount: '', invoiceNo: '' };
    const total = contractTotal(p.id);
    openModal({
      title: isNew ? '新增请款节点' : '编辑请款节点',
      body: `<div class="form-grid">
        ${fld('节点名称 *', `<input id="pnName" value="${esc(node.name)}" placeholder="如：第1期 方案确认">`)}
        ${fld('触发条件', `<input id="pnTrigger" value="${esc(node.trigger)}" placeholder="如：方案汇报通过 / 合同第 3.2 条">`)}
        ${fld('请款比例（%）', `<input id="pnRatio" type="number" step="0.01" min="0" value="${esc(node.ratio)}">`, '只填一个，另一个自动算')}
        ${fld('请款金额（元）', `<input id="pnAmount" type="number" step="100" min="0" value="${esc(node.amount)}">`, '只填一个，另一个自动算')}
        ${fld('计划请款日期 *', `<input id="pnPlan" type="date" value="${esc(node.planDate)}">`)}
      </div><div class="modal-note">合同总额 ${money(total)} · 各节点请款金额合计不得超出合同总额。</div>`,
      onMount(root) {
        const r = $('#pnRatio', root), a = $('#pnAmount', root);
        r.addEventListener('input', () => { if (r.value !== '' && total > 0) a.value = Math.round(total * Number(r.value) / 100); });
        a.addEventListener('input', () => { if (a.value !== '' && total > 0) r.value = (Number(a.value) / total * 100).toFixed(2); });
      },
      onSubmit(root) {
        const name = $('#pnName', root).value.trim(), plan = $('#pnPlan', root).value;
        const amt = Number($('#pnAmount', root).value), ratio = Number($('#pnRatio', root).value);
        if (!name || !plan || !(amt > 0)) { toast('请填写节点名称、请款金额与计划请款日期', 'warn'); return false; }
        let sum = 0;
        payNodesOf(p.id).forEach(n => { if (!node.id || n.id !== node.id) sum += num(n.amount); });
        if (total > 0 && sum + amt > total + 0.5) { toast(`节点合计将超出合同总额 ${money(sum + amt - total)}，无法保存`, 'warn'); return false; }
        const finalRatio = ratio > 0 ? ratio : (total > 0 ? Math.round(amt / total * 10000) / 100 : 0);
        if (isNew) {
          db.paymentNodes.push({ id: p.id + '_n' + Date.now(), pid: p.id, name: name, trigger: $('#pnTrigger', root).value.trim(), ratio: finalRatio, amount: amt, planDate: plan, status: '未请', actualPayDate: '', actualPayAmount: '', invoiceDate: '', invoiceAmount: '', invoiceNo: '' });
          logAct(`新增请款节点「${name}」${money(amt)}`, p.id);
          toast('请款节点已新增');
        } else {
          node.name = name; node.trigger = $('#pnTrigger', root).value.trim(); node.ratio = finalRatio; node.amount = amt; node.planDate = plan;
          logAct(`调整请款节点「${name}」${money(amt)}`, p.id);
          toast('请款节点已更新');
        }
        saveDB(); render();
      }
    });
  }

  function findPayNode(id) { return db.paymentNodes.filter(n => n.id === id)[0] || null; }

  function openPayRecordModal(n) {
    const p = project(n.pid) || { name: '' };
    openModal({
      title: '登记请款 · ' + n.name,
      okText: '确认请款',
      body: `<div class="modal-note">${esc(p.name)} · 合同比例 ${esc(n.ratio)}% · 应请 ${money(n.amount)}</div>
        <div class="form-grid">
          ${fld('实际请款日期 *', `<input id="prDate" type="date" value="${today()}">`)}
          ${fld('实际请款金额（元）*', `<input id="prAmt" type="number" step="100" value="${n.amount}">`)}
        </div>`,
      onSubmit(root) {
        const d = $('#prDate', root).value, amt = Number($('#prAmt', root).value);
        if (!d || !(amt > 0)) { toast('请填写实际请款日期与金额', 'warn'); return false; }
        n.actualPayDate = d; n.actualPayAmount = amt; n.status = '已请';
        logAct(`登记请款：${n.name} ${money(amt)}`, n.pid);
        saveDB(); render(); toast('已登记请款');
      }
    });
  }

  function openInvoiceModal(n) {
    openModal({
      title: '登记开票 · ' + n.name,
      okText: '确认开票',
      body: `<div class="form-grid">
          ${fld('开票日期 *', `<input id="ivDate" type="date" value="${today()}">`)}
          ${fld('开票金额（元）*', `<input id="ivAmt" type="number" step="100" value="${n.actualPayAmount === '' ? n.amount : n.actualPayAmount}">`)}
          ${fld('发票号 *', `<input id="ivNo" value="${esc(n.invoiceNo)}" placeholder="如 02710088">`)}
        </div>`,
      onSubmit(root) {
        const d = $('#ivDate', root).value, amt = Number($('#ivAmt', root).value), no = $('#ivNo', root).value.trim();
        if (!d || !(amt > 0) || !no) { toast('请填写开票日期、开票金额与发票号', 'warn'); return false; }
        if (n.status === '未请') { n.actualPayDate = d; n.actualPayAmount = amt; }
        n.invoiceDate = d; n.invoiceAmount = amt; n.invoiceNo = no; n.status = '已开票';
        logAct(`登记开票：${n.name} ${money(amt)}（发票 ${no}）`, n.pid);
        saveDB(); render(); toast('已登记开票');
      }
    });
  }

  /* ============================ 弹窗：回款 / 产值 ============================ */
  function findReceipt(id) { return db.receipts.filter(r => r.id === id)[0] || null; }

  function openReceiptModal(p, node) {
    if (!contractOf(p.id)) { toast('主合同尚未录入，暂不能登记回款', 'warn'); return; }
    const nodes = payNodesOf(p.id);
    let defAmt = '';
    if (node) {
      const paid = node.actualPayAmount === '' ? num(node.amount) : num(node.actualPayAmount);
      const got = db.receipts.filter(r => r.nid === node.id).reduce((s, r) => s + num(r.amount), 0);
      defAmt = Math.max(0, paid - got) || num(node.amount);
    }
    const nodeOpts = [{ v: '', l: '不关联请款节点' }].concat(nodes.map(n => ({ v: n.id, l: n.name + '（' + money(n.amount) + ' · ' + n.status + '）' })));
    openModal({
      title: '登记回款',
      body: `<div class="form-grid">
        ${fld('关联项目', `<input value="${esc(p.name)}" disabled>`)}
        ${fld('关联请款节点', selectHtml('rcNode', nodeOpts, node ? node.id : ''))}
        ${fld('到账日期 *', `<input id="rcDate" type="date" value="${today()}">`)}
        ${fld('到账金额（元）*', `<input id="rcAmt" type="number" step="100" value="${defAmt || ''}">`, '按到账全额记录（含税）')}
        ${fld('到账方式', selectHtml('rcMethod', ['银行转账', '承兑', '其他'], '银行转账'))}
        ${fld('发票号', `<input id="rcInv" value="${esc(node ? node.invoiceNo : '')}" placeholder="选填">`)}
        ${fld('备注', `<input id="rcMemo" placeholder="选填">`)}
      </div><div class="modal-note">保存后自动计入项目累计回款与回款率，并进入设计总监产值分配待办。</div>`,
      onSubmit(root) {
        const d = $('#rcDate', root).value, amt = Number($('#rcAmt', root).value), nid = $('#rcNode', root).value;
        if (!d || !(amt > 0)) { toast('请填写到账日期与到账金额（须大于 0）', 'warn'); return false; }
        const no = nextNo('HK', db.receipts.map(r => r.no));
        db.receipts.push({ id: 'r_' + Date.now(), no: no, pid: p.id, nid: nid, date: d, amount: amt, method: $('#rcMethod', root).value, invoiceNo: $('#rcInv', root).value.trim(), remark: $('#rcMemo', root).value.trim(), by: user.personId });
        if (nid) {
          const nd = findPayNode(nid);
          if (nd) {
            const sum = db.receipts.filter(r => r.nid === nid).reduce((s, r) => s + num(r.amount), 0);
            if (nd.status === '未请') { nd.actualPayDate = d; nd.actualPayAmount = sum; nd.status = '已请'; }
            if (sum >= num(nd.actualPayAmount === '' ? nd.amount : nd.actualPayAmount) - 0.5) nd.status = '已回款';
          }
        }
        logAct(`登记回款 ${no}（${money(amt)}）`, p.id);
        saveDB(); render(); toast('回款已登记，已通知设计总监分配产值');
      }
    });
  }

  function openAllocModal(r) {
    const p = project(r.pid); if (!p) return;
    const un = num(r.amount) - allocSum(r.id);
    const toOpts = [{ v: p.zg, l: person(p.zg).name + '（主管）' }, { v: p.fzg, l: person(p.fzg).name + '（副主管）' }];
    openModal({
      title: '分配产值',
      body: `<div class="modal-note">回款 ${esc(r.no)} · 到账 ${esc(r.date)} · ${money(r.amount)} · 已分配 ${money(allocSum(r.id))} · <b>未分配 ${money(un)}</b></div>
        <div class="form-grid">
          ${fld('归属对象 *', selectHtml('alTo', toOpts, p.zg))}
          ${fld('分配日期', `<input id="alDate" type="date" value="${today()}">`)}
          ${fld('分配金额（元）*', `<input id="alAmt" type="number" step="100" value="${Math.round(un)}">`, '不得超过未分配余额')}
          ${fld('分配比例（%）', `<input id="alRatio" type="number" step="0.01" value="${(un / num(r.amount) * 100).toFixed(2)}">`, '只填一个，另一个自动算')}
        </div>
        <div class="modal-note">${esc(p.name)} · 产值按回款到账全额核算，由设计总监逐笔分配；可拆给主管 / 副主管两人，可暂未分完。</div>`,
      onMount(root) {
        const a = $('#alAmt', root), ra = $('#alRatio', root), total = num(r.amount);
        a.addEventListener('input', () => { if (a.value !== '' && total > 0) ra.value = (Number(a.value) / total * 100).toFixed(2); });
        ra.addEventListener('input', () => { if (ra.value !== '' && total > 0) a.value = Math.round(total * Number(ra.value) / 100); });
      },
      onSubmit(root) {
        const to = $('#alTo', root).value, amt = Number($('#alAmt', root).value), d = $('#alDate', root).value || today();
        const cur = num(r.amount) - allocSum(r.id);
        if (!to || !(amt > 0)) { toast('请选择归属对象并填写分配金额', 'warn'); return false; }
        if (amt > cur + 0.5) { toast('分配金额不能超过未分配余额 ' + money(cur), 'warn'); return false; }
        const no = nextNo('FP', db.allocations.map(a => a.id));
        db.allocations.push({ id: no, rid: r.id, pid: r.pid, to: to, amount: amt, date: d, by: user.personId });
        logAct(`分配产值：${r.no} → ${person(to).name} ${money(amt)}`, r.pid);
        saveDB(); render(); toast('产值分配已保存');
      }
    });
  }

  /* ============================ 弹窗：排期 ============================ */
  function findSchNode(id) { return db.scheduleNodes.filter(n => n.id === id)[0] || null; }

  function openScheduleModal(p, node) {
    const isNew = !node;
    if (!node) node = { name: '', type: user.role === '施工图部' ? '施工图' : '方案', planDate: '', actualDate: '' };
    const typeOpts = user.role === '施工图部' ? ['施工图'] : ['方案', '评审', '交付'];
    openModal({
      title: isNew ? '新增排期节点' : '编辑排期节点',
      body: `<div class="form-grid">
        ${fld('节点名称 *', `<input id="scName" value="${esc(node.name)}" placeholder="如：方案评审 / 施工图出图">`)}
        ${fld('节点类型', isNew ? selectHtml('scType', typeOpts, node.type) : `<input value="${esc(node.type)}" disabled>`)}
        ${fld('计划完成日期 *', `<input id="scPlan" type="date" value="${esc(node.planDate || '')}">`)}
        ${fld('实际完成日期', `<input id="scActual" type="date" value="${esc(node.actualDate || '')}">`)}
      </div><div class="modal-note">${user.role === '施工图部' ? '施工图节点（提资 / 出图）由施工图部维护。' : '方案类节点由主管 / 副主管维护；施工图节点由施工图部维护。'}</div>`,
      onSubmit(root) {
        const name = $('#scName', root).value.trim(), plan = $('#scPlan', root).value, act = $('#scActual', root).value;
        if (!name || !plan) { toast('请填写节点名称与计划完成日期', 'warn'); return false; }
        if (act && act < plan) { toast('实际完成日期不能早于计划完成日期', 'warn'); return false; }
        if (isNew) {
          const type = $('#scType', root).value;
          db.scheduleNodes.push({ id: p.id + '_s' + Date.now(), pid: p.id, name: name, type: type, owner: type === '施工图' ? '施工图部' : '方案组', planDate: plan, actualDate: act });
          logAct(`新增排期节点「${name}」`, p.id);
          toast('排期节点已新增');
        } else {
          node.name = name; node.planDate = plan; node.actualDate = act;
          logAct(`更新排期节点「${name}」`, p.id);
          toast('排期节点已更新');
        }
        saveDB(); render();
      }
    });
  }
  function doneSchedule(n) {
    n.actualDate = today();
    logAct(`完成排期节点「${n.name}」`, n.pid);
    saveDB(); render(); toast('已标记完成');
  }

  /* ============================ 弹窗：评审 ============================ */
  function findReview(id) { return db.reviews.filter(r => r.id === id)[0] || null; }
  function openReviewModal(p, rv) {
    const isNew = !rv;
    rv = rv || { type: '内审', date: today(), result: '通过', note: '', sid: '', nid: '' };
    const schOpts = [{ v: '', l: '不关联' }].concat(schNodesOf(p.id).map(s => ({ v: s.id, l: s.name })));
    const payOpts = [{ v: '', l: '不关联' }].concat(payNodesOf(p.id).map(n => ({ v: n.id, l: n.name })));
    openModal({
      title: isNew ? '新增评审记录' : '编辑评审记录',
      wide: true,
      body: `<div class="form-grid">
        ${fld('评审类型 *', selectHtml('rvType', ['内审', '甲方评审', '施工图审查'], rv.type))}
        ${fld('评审日期 *', `<input id="rvDate" type="date" value="${esc(rv.date)}">`)}
        ${fld('评审结论 *', selectHtml('rvResult', ['通过', '需修改', '未通过'], rv.result))}
        ${fld('关联排期节点', selectHtml('rvSid', schOpts, rv.sid || ''))}
        ${fld('关联请款节点', selectHtml('rvNid', payOpts, rv.nid || ''))}
        <label class="fld span2"><span class="fld-label">一句话说明 *（≤ 100 字）</span><textarea id="rvNote" maxlength="100" placeholder="如：消防车道转弯半径与总图不符，需复核调整后复审">${esc(rv.note)}</textarea></label>
      </div><div class="modal-note">一期为轻量版：只记时间、类型、结论与一句话说明；不阻塞请款，关联请款节点时会在节点上提示评审结论。</div>`,
      onSubmit(root) {
        const date = $('#rvDate', root).value, note = $('#rvNote', root).value.trim();
        if (!date || !note) { toast('请填写评审日期与一句话说明', 'warn'); return false; }
        const data = { type: $('#rvType', root).value, date: date, result: $('#rvResult', root).value, note: note, sid: $('#rvSid', root).value, nid: $('#rvNid', root).value };
        if (isNew) {
          db.reviews.push(Object.assign({ id: 'rv_' + Date.now(), no: nextNo('PS', db.reviews.map(r => r.no)), pid: p.id, by: user.personId }, data));
          logAct(`录入评审：${data.type}「${data.result}」`, p.id);
          toast('评审记录已保存');
        } else {
          Object.assign(rv, data);
          logAct(`更新评审记录 ${rv.no}「${data.result}」`, p.id);
          toast('评审记录已更新');
        }
        saveDB(); render();
      }
    });
  }

  function openResetModal() {
    openModal({
      title: '重置演示数据',
      okText: '确认重置',
      body: `<div style="font-size:13px; line-height:1.8; color:#3a4a60; padding-bottom:8px">将把系统内所有数据恢复为初始演示数据（项目、合同、补充协议、请款、回款、产值、排期、评审），<b>当前录入的修改会全部丢失</b>，并退出登录。</div>`,
      onSubmit() {
        db = window.seedDB(); saveDB();
        user = null; me = null;
        try { sessionStorage.removeItem(SS_USER); } catch (e) {}
        closeModal();
        location.hash = '#/login';
        render();
        toast('演示数据已重置');
      }
    });
  }

  /* ============================ 事件 ============================ */
  function applyFilters() {
    $$('[data-filter]').forEach(el => { ui.filters[el.dataset.filter] = el.value; });
    render();
  }

  function handleAction(act, el) {
    const pid = el.dataset.pid, id = el.dataset.id;
    switch (act) {
      case 'do-login': doLogin(); break;
      case 'fill-demo': {
        const a = $('#loginAcc'), p = $('#loginPwd');
        if (a) { a.value = el.dataset.acc; a.focus(); }
        if (p) { p.value = '123456'; }
        const err = $('#loginErr'); if (err) err.textContent = '';
        break;
      }
      case 'forgot': toast('请联系系统管理员重置密码'); break;
      case 'logout': doLogout(); break;
      case 'toggle-side': ui.narrow = !ui.narrow; render(); break;
      case 'apply-filter': applyFilters(); break;
      case 'reset-filter': ui.filters = {}; render(); break;
      case 'close-modal': closeModal(); break;
      case 'edit-contract': { const p = project(pid); if (p) openContractModal(p); break; }
      case 'add-amendment': { const p = project(pid); if (p) openAmendmentModal(p); break; }
      case 'add-paynode': { const p = project(pid); if (p) openPayNodeModal(p, null); break; }
      case 'edit-paynode': { const n = findPayNode(id); if (n) { const p = project(n.pid); if (p) openPayNodeModal(p, n); } break; }
      case 'pay-paynode': { const n = findPayNode(id); if (n) openPayRecordModal(n); break; }
      case 'invoice-paynode': { const n = findPayNode(id); if (n) openInvoiceModal(n); break; }
      case 'add-receipt': { const p = project(pid); if (p) { const nid = el.dataset.node; openReceiptModal(p, nid ? findPayNode(nid) : null); } break; }
      case 'alloc-receipt': { const r = findReceipt(id); if (r) openAllocModal(r); break; }
      case 'add-schedule': { const p = project(pid); if (p) openScheduleModal(p, null); break; }
      case 'edit-schedule': { const n = findSchNode(id); if (n) { const p = project(n.pid); if (p) openScheduleModal(p, n); } break; }
      case 'done-schedule': { const n = findSchNode(id); if (n) doneSchedule(n); break; }
      case 'add-review': { const p = project(pid); if (p) openReviewModal(p, null); break; }
      case 'edit-review': { const r = findReview(id); if (r) { const p = project(r.pid); if (p) openReviewModal(p, r); } break; }
      case 'reset-db': openResetModal(); break;
      case 'save-settings': {
        const pay = Number($('#setPayRemind').value), al = Number($('#setAllocRemind').value);
        if (!(pay > 0) || !(al > 0)) { toast('请填写有效的提醒天数', 'warn'); break; }
        db.settings.payRemindDays = pay; db.settings.allocRemindDays = al;
        saveDB(); render(); toast('提醒参数已保存'); break;
      }
      default: break;
    }
  }

  document.addEventListener('click', e => {
    const el = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    handleAction(el.dataset.act, el);
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t && t.matches && t.matches('select[data-filter]')) applyFilters();
  });

  window.addEventListener('hashchange', render);

  /* ============================ 启动 ============================ */
  function init() {
    db = loadDB();
    try {
      const s = sessionStorage.getItem(SS_USER);
      if (s) {
        const o = JSON.parse(s);
        const u = db.users.filter(x => x.account === o.account)[0];
        if (u) { user = { account: u.account, role: u.role, personId: u.personId }; me = person(u.personId); }
      }
    } catch (e) {}
    if (!location.hash) location.hash = '#/login';
    render();
  }
  init();
})();
