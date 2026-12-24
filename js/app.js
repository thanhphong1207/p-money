'use strict';
/* ---------- điều hướng & hiển thị ---------- */
const cur = () => S.stack[S.stack.length - 1];
let lastKey = '';
function render(keepScroll) {
  const { v, p } = cur();
  if (v !== 'txns') S.bulk = null;
  const key = v + JSON.stringify(p);
  const y = keepScroll || key === lastKey ? window.scrollY : 0;
  let out;
  try { out = V[v](p || {}); }
  catch (e) { console.error(e); out = { top: topSm('Lỗi'), html: empty('⚠️', 'Có lỗi: ' + esc(e.message)), tab: false }; }
  const root = S.stack[0].v;
  $('#app').innerHTML = (out.top || '') + `<main class="${out.tab === false ? 'nt' : ''}">${out.html}</main>` + (out.tab === false ? '' : tabbar(root));
  window.scrollTo(0, y);
  lastKey = key;
}
function go(v, p = {}) { S.stack.push({ v, p }); history.pushState({ n: S.stack.length }, ''); render(); }
function replaceView(v, p = {}) { S.stack[S.stack.length - 1] = { v, p }; render(); }
/* Ngăn xếp màn hình do app tự quản lý; history chỉ để bắt thao tác vuốt/nút Back của trình duyệt */
let ignorePop = 0;
function back() { if (S.stack.length > 1) { S.stack.pop(); render(true); ignorePop++; history.back(); } else tab('home'); }
function tab(v) { S.stack = [{ v, p: {} }]; render(); }
window.addEventListener('popstate', () => { if (ignorePop) { ignorePop--; return; } if (S.stack.length > 1) { S.stack.pop(); closeSheet(); render(true); } });
function backTo(v) { let k = 0; while (S.stack.length > 1 && cur().v !== v) { S.stack.pop(); k++; } render(true); if (k) { ignorePop++; history.go(-k); } }

/* ---------- thông báo & bảng chọn ---------- */
let toastT, undoFn;
function toast(msg, undo) {
  $$('.toast').forEach(x => x.remove());
  clearTimeout(toastT); undoFn = undo;
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span>${msg}</span>${undo ? '<button data-a="undo">Hoàn tác</button>' : ''}`;
  document.body.appendChild(el);
  toastT = setTimeout(() => el.remove(), undo ? 5000 : 2600);
}
let sheetCb = null, sheetRaf = 0;
function openSheet(html, cb) {
  sheetCb = cb || null;
  const ov = $('#ov');
  ov.innerHTML = `<div class="sheet"><div class="grab"></div>${html}</div>`;
  cancelAnimationFrame(sheetRaf);
  sheetRaf = requestAnimationFrame(() => ov.classList.add('on'));
}
function closeSheet() { cancelAnimationFrame(sheetRaf); $('#ov').classList.remove('on'); sheetCb = null; }
function pickCat(type, cb, cur) {
  const cs = usageOrder(type);
  openSheet(`<h3>Chọn ${type === 'exp' ? 'danh mục' : 'nguồn thu'}</h3><div class="catg">${cs.map(c => `<button class="cat ${cur === c.id ? 'on' : ''}" data-a="sheetPick" data-v="${c.id}"><div>${c.icon}</div>${esc(c.name)}</button>`).join('')}</div>`, cb);
}
function commit(msg, undo) { snapNW(); save(); render(true); if (msg) toast(msg, undo); }

/* ---------- tạo form ---------- */
function newTxForm(extra = {}) {
  return { mode: 'add', type: 'exp', amt: 0, cat: '', wallet: D.settings.lastWallet || 'cash', to: 'bank', date: today(), note: '', plan: '', person: '', rep: 'none', ...extra };
}
function openTx(id) {
  const t = D.txns.find(x => x.id === id); if (!t) return;
  const sm = t.cat === 'c_an' ? splitMeal(t.note) : { meal: '', note: t.note || '' };
  S.F = { mode: 'edit', id, type: t.type, amt: t.amt, cat: t.cat, wallet: t.wallet, to: t.to || (t.wallet === 'cash' ? 'bank' : 'cash'), date: t.date, note: sm.note, meal: sm.meal, plan: t.plan || '', person: t.person || '', link: t.link };
  go('add');
}
function addTxRecord(r) {
  const t = { id: uid(), ts: Date.now(), type: r.type, amt: r.amt, cat: r.type === 'tr' ? '' : r.cat, wallet: r.wallet, to: r.type === 'tr' ? r.to : '', date: r.date, note: (r.note || '').trim(), plan: r.type === 'exp' ? (r.plan || '') : '', person: r.type === 'tr' ? '' : (r.person || '').trim() };
  if (r.fixed) t.fixed = r.fixed;
  if (r.debt) t.debt = r.debt;
  D.txns.push(t); learnTx(t); D.settings.lastWallet = t.wallet;
  return t;
}
/* ① ghép bữa ăn vào ghi chú */
const fullNote = F => [F.type === 'exp' && F.cat === 'c_an' ? F.meal : '', (F.note || '').trim()].filter(Boolean).join(' · ');
/* ⑧ cảnh báo bấm trùng: cùng số tiền, danh mục, ghi chú trong 2 phút */
function isDup(r) { const n = (r.note || '').trim(), now = Date.now(); const dt = r.date || today(); return D.txns.some(t => t.date === dt && t.type === r.type && t.amt === r.amt && (t.cat || '') === (r.type === 'tr' ? '' : r.cat || '') && (t.note || '') === n && now - (t.ts || 0) < 120000); }
function dupGuard(rs, fn) {
  const r = rs.find(isDup); if (!r) return fn();
  S.dupFn = fn;
  openSheet(`<div class="center" style="font-size:44px">🤔</div><h3>Có phải bấm nhầm 2 lần?</h3><div class="center mut" style="margin-bottom:12px">Vừa ghi <b>${r.type === 'tr' ? '⇄ Chuyển ví' : catOf(r.cat).icon + ' ' + esc((r.note || '').trim() || catOf(r.cat).name)} ${money(r.amt)}</b> chưa tới 2 phút trước.</div><button class="btn" data-a="dupNo">✓ Không ghi nữa</button><button class="btn ghost" data-a="dupYes">Vẫn ghi thêm khoản thứ 2</button>`);
}
/* ⑦ bấm giữ giao dịch */
function txMenu(id) {
  const t = D.txns.find(x => x.id === id); if (!t) return;
  const c = t.type === 'tr' ? { icon: '⇄', name: 'Chuyển ví' } : catOf(t.cat);
  openSheet(`<h3>${c.icon} ${esc(t.note || c.name)} · ${money(t.amt)}</h3><div class="center xs mut" style="margin-bottom:10px">${dayLabel(t.date)} · ${walOf(t.wallet).name}</div>
   <div class="card list menu">${t.link ? '' : `<button class="tx" data-a="repeatTx" data-id="${id}"><div class="em" style="background:var(--inc-soft)">🔁</div><div class="t"><b>Ghi lại khoản này hôm nay</b><small>Cùng số tiền, danh mục, ví</small></div></button>`}
   <button class="tx" data-a="lpEdit" data-id="${id}"><div class="em" style="background:#e6f1f9">✎</div><div class="t"><b>Sửa</b></div></button>
   ${t.link ? '' : `<button class="tx" data-a="bulkStart" data-id="${id}"><div class="em" style="background:#e8f1e3">☑️</div><div class="t"><b>Chọn nhiều</b><small>Đổi danh mục, dự định, ví hoặc xoá cùng lúc</small></div></button>
   <button class="tx" data-a="trashOne" data-id="${id}"><div class="em" style="background:var(--exp-soft)">🗑</div><div class="t"><b class="exp">Xoá</b><small>Vào thùng rác ${TRASH_DAYS} ngày</small></div></button>`}</div>`);
}
/* ⑯ sửa hàng loạt: lưu bản cũ để hoàn tác */
function bulkApply(fn, msg) {
  const sel = D.txns.filter(t => S.bulk.ids.includes(t.id) && !t.link), old = sel.map(t => JSON.stringify(t));
  let n = 0; for (const t of sel) if (fn(t) !== false) n++;
  closeSheet();
  if (!n) return toast('Không có khoản nào đổi được');
  commit(msg(n), () => { for (const s of old) { const o = JSON.parse(s), i = D.txns.findIndex(t => t.id === o.id); if (i >= 0) D.txns[i] = o; } commit(); });
}
function budgetWarn(t) {
  if (t.type !== 'exp' || ymOf(t.date) !== curYM()) return '';
  const bi = budgetInfo(curYM());
  const cb = budgetFor(curYM()).cats[t.cat];
  if (cb) { const sp = bi.byC[t.cat] || 0, p = pct(sp, cb); if (p >= 100) return ` · ⚠️ ${catOf(t.cat).name} đã vượt ngân sách`; if (p >= 80) return ` · ${catOf(t.cat).name} đã dùng ${pct0(p)}`; }
  if (t.plan) { const pl = planOf(t.plan); if (pl && planBudget(pl)) { const p = pct(sum(planTx(pl, curYM()), x => x.amt), planBudget(pl)); if (p >= 80) return ` · ${pl.icon} ${pct0(p)} ngân sách`; } }
  if (bi.total && bi.pct >= 80) return ` · Ngân sách tháng ${pct0(bi.pct)}`;
  return '';
}

/* ---------- giao dịch đầu tư ---------- */
function removeLinked(id) { D.txns = D.txns.filter(t => t.link !== id); }
function saveTrade(kind, x) {
  const arr = D[kind].trades;
  const i = arr.findIndex(y => y.id === x.id);
  if (i >= 0) arr[i] = x; else arr.push(x);
  removeLinked(x.id);
  if (kind === 'stocks') {
    const fees = (x.fee || 0) + (x.tax || 0);
    if (fees > 0 && x.wallet) D.txns.push({ id: uid(), ts: Date.now(), type: 'exp', amt: fees, cat: 'c_phidt', wallet: x.wallet, date: x.date, note: (x.side === 'buy' ? 'Phí mua ' : 'Phí, thuế bán ') + x.sym, link: x.id, plan: '', person: '' });
    if (x.side === 'divc' && x.wallet) D.txns.push({ id: uid(), ts: Date.now(), type: 'inc', amt: x.amt, cat: 'c_dautu', wallet: x.wallet, date: x.date, note: 'Cổ tức ' + x.sym, link: x.id, plan: '', person: '' });
  }
  if (x.price && (x.side === 'buy' || x.side === 'sell')) {
    const lp = lastPrice(kind, kind === 'stocks' ? x.sym : x.kind);
    if (!lp || x.date >= lp.date) setPrice(kind, kind === 'stocks' ? x.sym : x.kind, x.price, x.date);
  }
}
function openTrade(kind, id) {
  const x = D[kind].trades.find(y => y.id === id); if (!x) return;
  if (kind === 'stocks') S.F = { kind, id, side: x.side, sym: x.sym, date: x.date, qty: x.qty || 0, price: x.price || 0, wallet: x.wallet || 'bank', fee: x.fee || 0, tax: x.tax || 0, feeEdit: true, taxEdit: true, amt: x.amt || 0, origQty: x.side === 'sell' ? x.qty : 0, init: x.init };
  else S.F = { kind, id, side: x.side, kind2: x.kind, kind: x.kind, unit: x.unit || 'chi', qty: x.qtyRaw || x.qty, price: x.priceRaw || x.price, date: x.date, wallet: x.wallet || 'bank', init: x.init };
  S.F._k = kind;
  go(kind === 'stocks' ? 'stockForm' : 'goldForm');
}

/* ---------- xuất / nhập ---------- */
async function shareFile(name, text, type) {
  const blob = text instanceof Blob ? text : new Blob([text], { type });
  try {
    const file = new File([blob], name, { type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return true; }
  } catch (e) { if (e && e.name === 'AbortError') return false; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  return true;
}
const csvCell = v => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

/* ---------- HÀNH ĐỘNG ---------- */
const A = {
  go: d => { const p = {}; if (d.id) p.id = d.id; if (d.ym) p.ym = d.ym; if (d.v === 'plan') S.pm = curYM(); if (d.v === 'budget') S.bm = curYM(); if (d.v === 'prices') initPrices(); if (d.v === 'summary' && d.ym) { D.settings.summarySeen = d.ym; save(); } go(d.v, p); },
  back, tab: d => tab(d.v),
  undo: () => { if (undoFn) { undoFn(); undoFn = null; $$('.toast').forEach(x => x.remove()); } },
  add: d => { const x = {}; if (d.rep) x.rep = d.rep; if (d.date) x.date = d.date; S.F = newTxForm(x); go('add'); },
  addPlanTx: d => { const pl = planOf(d.id); S.F = newTxForm({ plan: d.id, cat: pl?.cat || 'c_thethao' }); go('add'); },
  oneTap: d => {
    const x = oneTapList()[+d.i]; if (!x) return;
    dupGuard([x], () => {
    const t = addTxRecord({ ...x, date: today() });
    commit(`✓ Đã ghi ${catOf(x.cat).icon} ${esc(tplLabel(x))} ${short(x.amt)} · ${walOf(t.wallet).name}${budgetWarn(t)}`, () => { D.txns = D.txns.filter(y => y.id !== t.id); commit(); });
    });
  },
  /* ③ ghi thu 1 chạm · ⑩ lương về rồi */
  incTap: d => {
    const amt = +d.amt, L = lastSalary();
    if (d.cat !== 'c_luong' || !amt) { S.F = newTxForm({ type: 'inc', cat: d.cat, wallet: d.cat === 'c_luong' && L ? L.wallet : 'bank' }); go('add'); return; }
    A.salaryNow();
  },
  salaryNow: () => {
    const L = lastSalary(); if (!L) return;
    const r = { type: 'inc', amt: L.amt, cat: 'c_luong', wallet: L.wallet, date: today(), note: L.note || '' };
    dupGuard([r], () => { const t = addTxRecord(r); commit(`💼 Đã ghi lương ${short(t.amt)} · ${walOf(t.wallet).name}`, () => { D.txns = D.txns.filter(y => y.id !== t.id); commit(); }); });
  },
  dupNo: () => { S.dupFn = null; closeSheet(); if (['add', 'quick'].includes(cur().v)) back(); toast('Đã bỏ qua, không ghi trùng'); },
  dupYes: () => { const f = S.dupFn; S.dupFn = null; closeSheet(); f && f(); },
  /* ⑦ bấm giữ */
  txMenu: d => txMenu(d.id),
  lpEdit: d => { closeSheet(); openTx(d.id); },
  repeatTx: d => {
    const t = D.txns.find(x => x.id === d.id); if (!t) return; closeSheet();
    const r = { ...t, date: today(), fixed: '', debt: '' };
    dupGuard([r], () => { const n = addTxRecord(r); commit(`🔁 Đã ghi lại ${t.type === 'tr' ? '⇄' : catOf(t.cat).icon} ${esc(t.note || catOf(t.cat).name)} ${short(t.amt)} hôm nay${budgetWarn(n)}`, () => { D.txns = D.txns.filter(y => y.id !== n.id); commit(); }); });
  },
  trashOne: d => { closeSheet(); const m = trashTx([d.id]); if (!m.length) return; commit('🗑 Đã chuyển vào thùng rác', () => { restoreTx([d.id]); commit(); }); },
  /* ⑯ chọn nhiều */
  bulkStart: d => { closeSheet(); const t = D.txns.find(x => x.id === d.id); S.bulk = { ids: d.id ? [d.id] : [] }; if (t) S.m = ymOf(t.date); if (cur().v !== 'txns') tab('txns'); else render(true); },
  bulkEnd: () => { S.bulk = null; render(true); },
  bulkTog: d => { const a = S.bulk.ids, i = a.indexOf(d.id); if (i >= 0) a.splice(i, 1); else a.push(d.id); render(true); },
  bulkAll: () => { const v = S.txVisible || []; S.bulk.ids = S.bulk.ids.length >= v.length ? [] : v.slice(); render(true); },
  bulkSame: () => { const a = S.bulk.ids, last = D.txns.find(t => t.id === a[a.length - 1]); if (!last) return; const [x, y] = monthRange(S.m); for (const t of txIn(x, y)) if (!t.link && t.type === last.type && t.cat === last.cat && (t.note || '') === (last.note || '') && !a.includes(t.id)) a.push(t.id); render(true); },
  bulkCat: () => {
    if (!S.bulk.ids.length) return toast('Chọn ít nhất 1 khoản');
    const sel = D.txns.filter(t => S.bulk.ids.includes(t.id)), ty = sel.some(t => t.type === 'exp') ? 'exp' : 'inc';
    pickCat(ty, v => bulkApply(t => { if (t.type !== ty) return false; t.cat = v; }, n => `🗂 Đã đổi ${n} khoản sang ${catOf(v).icon} ${esc(catOf(v).name)}`));
  },
  bulkPlan: () => {
    if (!S.bulk.ids.length) return toast('Chọn ít nhất 1 khoản');
    const pl = D.plans.filter(planActive);
    openSheet(`<h3>🎯 Gắn vào dự định</h3><div class="chips" style="justify-content:center"><button class="chip" data-a="bulkPlanSet" data-v="">Không có</button>${pl.map(p => `<button class="chip" data-a="bulkPlanSet" data-v="${p.id}">${p.icon} ${esc(p.name)}</button>`).join('')}</div><div class="xs mut center" style="margin-top:8px">Chỉ áp dụng cho khoản chi</div>`);
  },
  bulkPlanSet: d => bulkApply(t => { if (t.type !== 'exp') return false; t.plan = d.v; }, n => d.v ? `🎯 Đã gắn ${n} khoản vào ${esc(planOf(d.v).name)}` : `Đã bỏ dự định ở ${n} khoản`),
  bulkWal: () => {
    if (!S.bulk.ids.length) return toast('Chọn ít nhất 1 khoản');
    openSheet(`<h3>💳 Đổi ví</h3><div class="wbtn">${D.wallets.map(w => `<button data-a="bulkWalSet" data-v="${w.id}">${w.icon} ${w.name}</button>`).join('')}</div>`);
  },
  bulkWalSet: d => bulkApply(t => { if (t.type === 'tr' && t.to === d.v) return false; t.wallet = d.v; }, n => `💳 Đã đổi ${n} khoản sang ${walOf(d.v).name}`),
  bulkDel: () => {
    const ids = S.bulk.ids.slice(); if (!ids.length) return toast('Chọn ít nhất 1 khoản');
    const m = trashTx(ids); S.bulk.ids = [];
    commit(`🗑 Đã chuyển ${m.length} khoản vào thùng rác`, () => { restoreTx(m.map(t => t.id)); commit(); });
  },
  /* ⑭ thùng rác */
  trashRestore: d => { restoreTx([d.id]); commit('↺ Đã lấy lại'); },
  trashRestoreAll: () => { const n = restoreTx(D.trash.map(x => x.t.id)); commit('↺ Đã lấy lại ' + n + ' khoản'); },
  trashEmpty: () => { if (!confirm(`Xoá hẳn ${D.trash.length} khoản trong thùng rác?\nKhông thể lấy lại.`)) return; D.trash = []; commit('Đã dọn thùng rác'); },
  editTx: d => openTx(d.id),
  editTrade: d => openTrade(d.kind, d.id),
  shiftM: d => { const m = addMonths(S.m, +d.k); if (m <= curYM()) { S.m = m; render(); } },
  txType: d => { S.txF.type = d.v; render(true); },
  txCat: () => { if (S.txF.cat) { S.txF.cat = ''; render(true); return; } pickCat(S.txF.type === 'inc' ? 'inc' : 'exp', v => { S.txF.cat = v; render(true); }); },
  txWal: () => { const o = ['', 'cash', 'bank']; S.txF.wallet = o[(o.indexOf(S.txF.wallet) + 1) % 3]; render(true); },
  stPer: d => { S.st.per = d.v; S.st.ref = today(); render(); },
  stShift: d => { const r = shiftRef(S.st.per, S.st.ref, +d.k); if (periodRange(S.st.per, r)[0] <= today()) { S.st.ref = r; render(true); } },
  stType: d => { S.st.type = d.v; render(true); },
  search: d => { S.sr = { q: d.q || '', per: d.a2 ? 'custom' : 'month', a: d.a2, b: d.b2 }; go('search'); setTimeout(() => { if (!d.q) $('#srq')?.focus(); }, 60); },
  srPer: d => { S.sr.per = d.v; render(true); },
  srAmtClr: () => { S.sr.min = S.sr.max = 0; render(true); },
  goDebts: d => { S.debtTab = d.v; go('debts'); },
  walTx: d => { S.txF = { type: 'all', q: '', cat: '', wallet: d.id }; S.m = curYM(); tab('txns'); },
  wTransfer: () => { S.F = newTxForm({ type: 'tr', wallet: 'bank', to: 'cash' }); go('add'); },
  /* bàn phím số */
  kp: d => { const f = d.f; let s = String(S.F[f] || ''); if (d.k === '⌫') s = s.slice(0, -1); else if (s.length < 12) s = (s === '0' ? '' : s) + d.k; S.F[f] = Number(s) || 0; render(true); },
  kpAdd: d => { S.F[d.f] = (S.F[d.f] || 0) + Number(d.v); render(true); },
  kpClr: d => { S.F[d.f] = 0; render(true); },
  /* trường chung */
  fType: d => { const F = S.F; if (F.type === d.v) return; F.type = d.v; F.cat = ''; F.note = ''; F.allCats = false; if (d.v === 'tr' && F.wallet === F.to) F.to = F.wallet === 'cash' ? 'bank' : 'cash'; render(true); },
  fSet: d => { S.F[d.f] = d.v; if (d.f === 'wallet' && S.F.type === 'tr' && S.F.to === d.v) S.F.to = d.v === 'cash' ? 'bank' : 'cash'; if (d.f === 'to' && S.F.wallet === d.v) S.F.wallet = d.v === 'cash' ? 'bank' : 'cash'; if (d.f === 'person') S.F.personEdit = false; render(true); },
  fSetN: d => { S.F[d.f] = Number(d.v); render(true); },
  fTog: d => { S.F[d.f] = S.F[d.f] === d.v ? '' : d.v; S.F.noteEdit = false; render(true); },
  fEdit: d => { S.F[d.f] = !S.F[d.f]; render(true); setTimeout(() => { const i = $$('main input.txtin'); i.length && i[i.length - 1].focus(); }, 50); },
  fCat: d => { S.F.cat = d.v; S.F.note = ''; render(true); },
  fAll: () => { S.F.allCats = true; render(true); },
  /* mẫu */
  useTpl: d => {
    const F = S.F, tp = D.tpl.filter(x => x.type === F.type).concat(F.type === 'exp' ? suggestTpl(4) : []), x = tp[+d.i]; if (!x) return;
    Object.assign(F, { amt: x.amt, cat: x.cat, wallet: x.wallet || F.wallet, note: x.note || '', plan: x.plan || '', person: x.person || '' });
    render(true); toast('Đã điền sẵn · bấm Lưu');
  },
  saveTpl: () => {
    const F = S.F; if (!F.amt || !F.cat) return toast('Chọn số tiền và danh mục trước');
    D.tpl.push({ id: uid(), type: F.type, amt: F.amt, cat: F.cat, wallet: F.wallet, note: F.note, plan: F.plan, person: F.person, pin: D.tpl.filter(x => x.pin).length < 4 && F.type === 'exp' });
    save(); render(true); toast('☆ Đã lưu mẫu ' + esc(F.note || catOf(F.cat).name));
  },
  saveTx: () => {
    const F = S.F;
    if (!F.amt) return toast('Nhập số tiền');
    if (F.type !== 'tr' && !F.cat) return toast('Chọn ' + (F.type === 'exp' ? 'danh mục' : 'nguồn thu'));
    if (F.type === 'tr' && F.wallet === F.to) return toast('Chọn 2 ví khác nhau');
    let t;
    if (F.mode === 'edit') {
      t = D.txns.find(x => x.id === F.id);
      Object.assign(t, { type: F.type, amt: F.amt, cat: F.type === 'tr' ? '' : F.cat, wallet: F.wallet, to: F.type === 'tr' ? F.to : '', date: F.date, note: fullNote(F), plan: F.type === 'exp' ? F.plan : '', person: F.type === 'tr' ? '' : (F.person || '').trim() });
      learnTx(t);
    } else if (F.rep !== 'none') {
      const r = { id: uid(), type: F.type, amt: F.amt, cat: F.cat, wallet: F.wallet, to: F.to, note: fullNote(F), plan: F.plan, person: F.person, freq: F.rep, next: F.date, day: +F.date.slice(8), active: true };
      D.recur.push(r); const n = processRecur();
      back(); commit(`🔁 Đã tạo khoản ${F.rep === 'w' ? 'hàng tuần' : 'hàng tháng'}${n ? ' · ghi ' + n + ' lần' : ' · bắt đầu ' + dm(F.date)}`);
      return;
    } else {
      const r = { ...F, note: fullNote(F) };
      return dupGuard([r], () => { const t2 = addTxRecord(r); back(); commit('✓ Đã lưu' + budgetWarn(t2)); });
    }
    const msg = '✓ Đã sửa' + budgetWarn(t);
    back(); commit(msg);
  },
  delTx: () => {
    const F = S.F, t = D.txns.find(x => x.id === F.id); if (!t) return;
    trashTx([F.id]);
    back(); commit('🗑 Đã chuyển vào thùng rác', () => { restoreTx([F.id]); commit(); });
  },
  /* nhập nhanh */
  qCat: d => { const r = S.Q[+d.i]; pickCat(r.type, v => { r.cat = v; r.changed = true; render(true); }, r.cat); },
  qWal: d => { const r = S.Q[+d.i]; r.wallet = r.wallet === 'cash' ? 'bank' : 'cash'; render(true); },
  qType: d => { const r = S.Q[+d.i]; r.type = r.type === 'exp' ? 'inc' : 'exp'; r.cat = guessCat(normWords(r.note), r.type) || (r.type === 'inc' ? 'c_khacthu' : 'c_khac'); render(true); },
  qDel: d => { S.Q.splice(+d.i, 1); render(true); },
  qSave: () => dupGuard(S.Q, () => {
    const ids = S.Q.map(r => addTxRecord(r).id);
    const last = D.txns.find(t => t.id === ids[ids.length - 1]);
    back(); commit(`✓ Đã lưu ${ids.length} khoản${last ? budgetWarn(last) : ''}`, () => { D.txns = D.txns.filter(t => !ids.includes(t.id)); commit(); });
  }),
  /* dự định */
  planNew: () => { S.F = { name: '', icon: '🏓', kind: 'monthly', budget: 0, start: today(), end: '', cat: 'c_thethao' }; go('planForm'); },
  planEdit: d => { const p = planOf(d.id); S.F = { ...p, budget: planBudget(p) }; go('planForm'); },
  planSave: () => {
    const F = S.F; if (!F.name.trim()) return toast('Nhập tên dự định');
    const old = planOf(F.id);
    const rec = { id: F.id || uid(), name: F.name.trim(), icon: F.icon, kind: F.kind, budget: F.budget || 0, start: F.kind === 'once' ? F.start : '', end: F.kind === 'once' ? F.end : '', cat: F.cat || '', archived: !!F.archived, budgets: { ...((old && old.budgets) || {}) } };
    if (rec.kind === 'monthly' && (!old || F.budget !== planBudget(old))) rec.budgets[curYM()] = F.budget || 0;
    const i = D.plans.findIndex(p => p.id === rec.id); if (i >= 0) D.plans[i] = rec; else D.plans.push(rec);
    back(); commit('✓ Đã lưu dự định ' + esc(rec.name));
  },
  planArch: () => { const p = planOf(S.F.id); p.archived = !p.archived; S.F.archived = p.archived; save(); back(); toast(p.archived ? '✓ Đã đánh dấu xong' : '↺ Đã mở lại'); },
  planDel: () => { if (!confirm('Xoá dự định này? Các giao dịch vẫn được giữ.')) return; const id = S.F.id; D.plans = D.plans.filter(p => p.id !== id); D.txns.forEach(t => { if (t.plan === id) t.plan = ''; }); save(); if (S.stack.some(s => s.v === 'plans')) backTo('plans'); else back(); toast('🗑 Đã xoá dự định'); },
  shiftPM: d => { const m = addMonths(S.pm, +d.k); if (m <= addMonths(curYM(), 12)) { S.pm = m; render(true); } },
  planView: d => { S.planView = d.v; render(true); },
  /* ngân sách */
  budQuick: d => { const v = Number(d.v), k = d.k || 'total', B = budgetEdit(S.bm || curYM()); if (k === 'total') B.total = v; else if (v) B.cats[k] = v; else delete B.cats[k]; commit(v ? '✓ Ngân sách ' + (k === 'total' ? 'tháng' : catOf(k).name) + ' ' + short(v) : '✓ Đã bỏ ngân sách ' + catOf(k).name); },
  budOpen: d => { S.budOpen = S.budOpen === d.k ? null : d.k; render(true); },
  budShift: d => { S.bm = addMonths(S.bm || curYM(), +d.k); S.budOpen = null; render(true); },
  budReset: () => { const ym = S.bm || curYM(); if (!confirm('Bỏ ngân sách đặt riêng của ' + mLabel(ym) + '? Tháng này sẽ dùng lại ngân sách của tháng trước.')) return; delete D.budgets[ym]; commit('↺ ' + mLabel(ym) + ' dùng lại ngân sách tháng trước'); },
  planBudEdit: d => {
    const p = planOf(d.id), ym = S.pm, cur = planBudget(p, ym); S.pbud = { id: p.id, ym };
    openSheet(`<h3>${p.icon} Ngân sách ${esc(p.name)} · ${mLabel(ym)}</h3><input class="txtin c" id="pbX" inputmode="numeric" data-num value="${fmtInputNum(cur)}" style="font-size:24px"><div class="chips" style="justify-content:center;margin-top:8px">${[1e5, 2e5, 5e5, 1e6].map(x => `<button class="chip" data-a="pbChip" data-v="${x}">${short(x)}</button>`).join('')}</div><div class="xs mut center" style="margin-top:8px">Các tháng sau chưa đặt riêng sẽ dùng theo số này</div><button class="btn" data-a="pbSave">💾 Lưu</button>`);
  },
  pbChip: d => { $('#pbX').value = money(d.v); },
  pbSave: () => { const p = planOf(S.pbud.id); p.budgets = p.budgets || {}; p.budgets[S.pbud.ym] = numVal($('#pbX')); closeSheet(); commit('✓ Ngân sách ' + esc(p.name) + ' ' + mLabel(S.pbud.ym) + ': ' + short(p.budgets[S.pbud.ym])); },
  saveNow: d => { save(); toast(d.msg || '✓ Đã lưu'); if (d.back) back(); else render(true); },
  recTog: d => { const r = D.recur.find(x => x.id === d.id); r.active = !r.active; if (r.active) processRecur(); commit(r.active ? '▶ Đang chạy' : '⏸ Đã dừng'); },
  recDel: d => { if (!confirm('Xoá khoản định kỳ này? Các giao dịch đã ghi vẫn được giữ.')) return; D.recur = D.recur.filter(x => x.id !== d.id); commit('🗑 Đã xoá'); },
  /* mục tiêu */
  goalNew: () => { S.F = { name: '', icon: '🚗', target: 0, saved: 0, deadline: '' }; go('goalForm'); },
  goalOpen: d => {
    const g = D.goals.find(x => x.id === d.id);
    openSheet(`<h3>${g.icon} ${esc(g.name)}</h3><div class="center mid">${short(g.saved)} / ${short(g.target)}</div><div class="lbl">Góp thêm</div><div class="chips">${[5e5, 1e6, 2e6, 5e6, 1e7].map(x => `<button class="chip" data-a="goalAdd" data-id="${g.id}" data-v="${x}">+${short(x)}</button>`).join('')}</div><div class="lbl">Số khác</div><input class="txtin c" inputmode="numeric" data-num id="goalX" placeholder="0"><button class="btn green" data-a="goalAddX" data-id="${g.id}">Góp</button><button class="btn ghost sm" data-a="goalEdit" data-id="${g.id}">✎ Sửa mục tiêu</button>`);
  },
  goalAdd: d => { const g = D.goals.find(x => x.id === d.id); g.saved += Number(d.v); closeSheet(); commit(`🐷 ${esc(g.name)}: ${pct0(pct(g.saved, g.target))}`); },
  goalAddX: d => { const v = numVal($('#goalX')); if (!v) return; A.goalAdd({ id: d.id, v }); },
  goalEdit: d => { closeSheet(); S.F = { ...D.goals.find(x => x.id === d.id) }; go('goalForm'); },
  goalSave: () => { const F = S.F; if (!F.name.trim() || !F.target) return toast('Nhập tên và số tiền cần'); const rec = { id: F.id || uid(), name: F.name.trim(), icon: F.icon, target: F.target, saved: F.saved || 0, deadline: F.deadline || '' }; const i = D.goals.findIndex(g => g.id === rec.id); if (i >= 0) D.goals[i] = rec; else D.goals.push(rec); back(); commit('✓ Đã lưu mục tiêu'); },
  goalDel: () => { if (!confirm('Xoá mục tiêu này?')) return; D.goals = D.goals.filter(g => g.id !== S.F.id); back(); commit('🗑 Đã xoá'); },
  /* vay nợ */
  debtTab: d => { S.debtTab = d.v; render(); },
  debtNew: () => { S.F = { kind: S.debtTab, mode: 'once', person: '', amt: 0, monthly: 0, months: 6, prePaid: 0, recv: true, wallet: 'cash', date: today(), due: '', note: '' }; go('debtForm'); },
  debtEdit: d => { const x = D.debts.find(y => y.id === d.id); S.F = { mode: 'once', monthly: 0, months: 6, prePaid: 0, ...x, recv: !!x.wallet, wallet: x.wallet || 'cash' }; go('debtForm'); },
  dfKind: d => { S.F.kind = d.v; if (d.v === 'lend') S.F.mode = 'once'; render(true); },
  dfMode: d => { S.F.mode = d.v; S.F.recv = d.v !== 'inst'; render(true); },
  dfMonths: d => { S.F.months = +d.v; S.F.monthsEdit = false; render(true); },
  dfPre: d => { S.F.prePaid = clamp((S.F.prePaid || 0) + (+d.k), 0, S.F.months || 0); render(true); },
  dfRecv: d => { S.F.recv = !!d.v; render(true); },
  debtSave: () => {
    const F = S.F, inst = F.kind === 'borrow' && F.mode === 'inst';
    if (!(F.person || '').trim()) return toast(inst ? 'Nhập nợ ai / mua gì' : 'Nhập người');
    if (!F.amt) return toast('Nhập ' + (inst ? 'tổng nợ' : 'số tiền'));
    if (inst && !F.monthly) return toast('Nhập số tiền góp mỗi tháng');
    if (inst && !F.months) return toast('Chọn số tháng góp');
    const old = D.debts.find(x => x.id === F.id);
    const rec = { id: F.id || uid(), kind: F.kind, mode: inst ? 'inst' : 'once', person: F.person.trim(), amt: F.amt, wallet: F.recv ? F.wallet : '', date: F.date, due: inst ? '' : (F.due || ''), note: (F.note || '').trim(), pays: old ? old.pays : [], init: old ? old.init : false };
    if (inst) Object.assign(rec, { monthly: F.monthly, months: F.months, prePaid: clamp(F.prePaid || 0, 0, F.months), settled: old ? old.settled || '' : '' });
    if (old) Object.assign(old, rec); else D.debts.push(rec);
    D.learn.persons[rec.person] = (D.learn.persons[rec.person] || 0) + 1;
    S.debtTab = rec.kind; back(); commit(inst ? '💳 Đã lưu · ' + short(rec.monthly) + '/kỳ vào chi phí cố định' : '✓ Đã lưu');
  },
  debtSettle: d => { const x = D.debts.find(y => y.id === d.id); if (!confirm(`Đánh dấu "${x.person}" đã tất toán?\nKhoản góp sẽ biến khỏi chi phí cố định. Tiền trong ví không bị trừ — nếu bạn trả nốt một khoản, hãy "Ghi góp" trước.`)) return; x.settled = today(); commit('🏁 Đã tất toán ' + esc(x.person)); },
  debtUnsettle: d => { const x = D.debts.find(y => y.id === d.id); x.settled = ''; commit('↺ Đã mở lại'); },
  debtDel: d => { if (!confirm('Xoá khoản nợ này?')) return; D.debts = D.debts.filter(x => x.id !== d.id); snapNW(); save(); back(); toast('🗑 Đã xoá'); },
  payNew: d => {
    const x = D.debts.find(y => y.id === d.id), l = debtLeft(x);
    S.pay = { id: d.id, wallet: x.wallet || 'cash' };
    openSheet(`<h3>Ghi lần trả · ${esc(x.person)}</h3><div class="center mut sm">Còn ${vnd(l)}</div><div class="lbl">Số tiền</div><div class="chips"><button class="chip" data-a="payAmt" data-v="${l}">Trả hết ${short(l)}</button><button class="chip" data-a="payAmt" data-v="${Math.round(l / 2)}">Một nửa ${short(l / 2)}</button></div><input class="txtin c" style="margin-top:8px" inputmode="numeric" data-num id="payX" placeholder="Số khác"><div class="lbl">Tiền ${x.kind === 'lend' ? 'về' : 'trả từ'} ví</div><div class="wbtn three" id="payW">${D.wallets.map(w => `<button class="${S.pay.wallet === w.id ? 'on' : ''}" data-a="payWal" data-v="${w.id}">${w.icon} ${w.name}</button>`).join('')}<button class="${!S.pay.wallet ? 'on' : ''}" data-a="payWal" data-v="">Không qua ví</button></div><button class="btn green" data-a="paySave">✓ Lưu</button>`);
  },
  payAmt: d => { $('#payX').value = money(d.v); },
  payWal: d => { S.pay.wallet = d.v; $$('#payW button').forEach(b => b.classList.toggle('on', b.dataset.v === d.v)); },
  paySave: () => { const v = numVal($('#payX')); if (!v) return toast('Chọn số tiền'); const x = D.debts.find(y => y.id === S.pay.id); x.pays = x.pays || []; x.pays.push({ date: today(), amt: Math.min(v, debtLeft(x)), wallet: S.pay.wallet }); closeSheet(); commit(debtLeft(x) ? '✓ Đã ghi · còn ' + short(debtLeft(x)) : '🎉 Đã trả xong'); },
  payDel: d => { const x = D.debts.find(y => y.id === d.id); x.pays.splice(+d.i, 1); commit('🗑 Đã xoá lần trả'); },
  /* danh mục */
  catTab: d => { S.catTab = d.v; render(); },
  catEdit: d => { S.F = { ...catOf(d.id) }; go('catForm'); },
  catNew: () => { S.F = { name: '', icon: S.catTab === 'inc' ? '💰' : '📦', color: COLORS[0], type: S.catTab, hidden: false }; go('catForm'); },
  catSave: () => { const F = S.F; if (!F.name.trim()) return toast('Nhập tên'); if (F.id) Object.assign(D.cats.find(c => c.id === F.id), { name: F.name.trim(), icon: F.icon, color: F.color, hidden: F.hidden }); else D.cats.push({ id: 'c_' + uid(), name: F.name.trim(), icon: F.icon, color: F.color, type: F.type, hidden: false }); back(); commit('✓ Đã lưu'); },
  catHide: () => { const c = D.cats.find(x => x.id === S.F.id); c.hidden = !c.hidden; back(); commit(c.hidden ? '🙈 Đã ẩn' : '👁 Đã hiện'); },
  catDel: () => { if (!confirm('Xoá danh mục này?')) return; D.cats = D.cats.filter(c => c.id !== S.F.id); back(); commit('🗑 Đã xoá'); },
  /* mẫu */
  tplPin: d => { const x = D.tpl.find(y => y.id === d.id); if (!x.pin && D.tpl.filter(y => y.pin).length >= 4) return toast('Tối đa 4 nút 1 chạm · bỏ ghim nút khác trước'); x.pin = !x.pin; commit(x.pin ? '★ Đã ghim lên Tổng quan' : 'Đã bỏ ghim'); },
  tplDel: d => { D.tpl = D.tpl.filter(y => y.id !== d.id); commit('🗑 Đã xoá mẫu'); },
  tplAddSug: d => { const x = suggestTpl(6)[+d.i]; if (!x) return; const pin = D.tpl.filter(y => y.pin).length < 4; D.tpl.push({ id: uid(), type: 'exp', amt: x.amt, cat: x.cat, wallet: x.wallet, note: x.note, plan: x.plan, person: x.person, pin }); commit(pin ? '★ Đã ghim' : '☆ Đã thêm mẫu (đủ 4 nút ghim)'); },
  /* cổ phiếu */
  stockNew: d => { const held = Object.values(positions('stocks')).filter(p => p.qty > 0).map(p => p.key); S.F = { _k: 'stocks', side: 'buy', sym: d.sym || held[0] || '', symEdit: !held.length, date: today(), qty: 0, price: 0, wallet: 'bank', fee: 0, tax: 0, amt: 0 }; if (S.F.sym) { const lp = lastPrice('stocks', S.F.sym); if (lp) S.F.price = lp.price; } go('stockForm'); },
  sfSide: d => { const F = S.F; if (d.v === 'div') F.side = 'divc'; else F.side = d.v; F.feeEdit = F.taxEdit = false; render(true); },
  sfSym: d => { S.F.sym = d.v; S.F.symEdit = false; const lp = lastPrice('stocks', d.v); if (lp) S.F.price = lp.price; render(true); },
  sfAll: () => { const p = positions('stocks')[S.F.sym]; if (p) S.F.qty = p.qty + (S.F.origQty || 0); render(true); },
  step: d => { const F = S.F, k = +d.k; if (d.f === 'price' && S.F._k === 'stocks') { const st = priceStep(F.price || 0); F.price = Math.max(0, (F.price || 0) + k * st); } else F[d.f] = Math.max(0, (F[d.f] || 0) + k); render(true); },
  stepD: d => { const F = S.F; F[d.f] = Math.max(0, Math.round(((F[d.f] || 0) + (+d.k) * (F.unit === 'gram' ? 1 : 0.5)) * 100) / 100); render(true); },
  sfSave: () => {
    const F = S.F, side = F.side, sym = (F.sym || '').trim().toUpperCase();
    if (!sym) return toast('Chọn hoặc nhập mã');
    if (side === 'divc') { if (!F.amt) return toast('Nhập số tiền cổ tức'); }
    else { if (!F.qty) return toast('Nhập số lượng'); if ((side === 'buy' || side === 'sell') && !F.price) return toast('Nhập giá'); }
    if (side === 'sell') { const p = positions('stocks')[sym]; const have = (p ? p.qty : 0) + (F.origQty || 0); if (F.qty > have) return toast('Bạn chỉ đang giữ ' + money(have) + ' cp ' + sym); }
    sfCalc();
    const x = { id: F.id || uid(), ts: Date.now(), sym, side, date: F.date, qty: side === 'divc' ? 0 : F.qty, price: side === 'buy' || side === 'sell' ? F.price : 0, fee: side === 'buy' || side === 'sell' ? F._fee : 0, tax: side === 'sell' ? F._tax : 0, wallet: side === 'divs' ? '' : (F.init ? '' : F.wallet), amt: side === 'divc' ? F.amt : 0, init: !!F.init };
    saveTrade('stocks', x);
    back(); commit({ buy: '📈 Đã mua ', sell: '📉 Đã bán ', divc: '🎁 Cổ tức ', divs: '🎁 Cổ tức CP ' }[side] + sym);
  },
  tradeDel: () => { if (!confirm('Xoá giao dịch này?')) return; const k = S.F._k; D[k].trades = D[k].trades.filter(x => x.id !== S.F.id); removeLinked(S.F.id); back(); commit('🗑 Đã xoá'); },
  /* vàng */
  goldNew: () => { const k = D.gold.kinds[0]; const lp = lastPrice('gold', k); S.F = { _k: 'gold', side: 'buy', kind: k, unit: 'chi', qty: 1, price: lp ? lp.price : 0, date: today(), wallet: 'bank' }; go('goldForm'); },
  gfKind: d => { S.F.kind = d.v; S.F.kindEdit = false; const lp = lastPrice('gold', d.v); if (lp) S.F.price = Math.round(lp.price * UNIT[S.F.unit].f); render(true); },
  gfUnit: d => { const F = S.F, old = UNIT[F.unit].f, nu = UNIT[d.v].f; if (F.price) F.price = Math.round(F.price / old * nu); F.unit = d.v; render(true); },
  gfSave: () => {
    const F = S.F, kind = (F.kind || '').trim(), u = UNIT[F.unit];
    if (!kind) return toast('Chọn loại vàng'); if (!F.qty || !F.price) return toast('Nhập số lượng và giá');
    const qChi = F.qty * u.f;
    if (F.side === 'sell') { const p = positions('gold')[kind]; const own = F.id ? D.gold.trades.find(x => x.id === F.id) : null; const have = (p ? p.qty : 0) + (own && own.side === 'sell' ? own.qty : 0); if (qChi > have + 1e-9) return toast('Bạn chỉ đang giữ ' + trimNum(have) + ' chỉ ' + kind); }
    if (!D.gold.kinds.includes(kind)) D.gold.kinds.push(kind);
    saveTrade('gold', { id: F.id || uid(), ts: Date.now(), kind, side: F.side, date: F.date, qty: qChi, price: F.price / u.f, unit: F.unit, qtyRaw: F.qty, priceRaw: F.price, wallet: F.init ? '' : F.wallet, init: !!F.init });
    back(); commit((F.side === 'buy' ? '🪙 Đã mua ' : '🪙 Đã bán ') + trimNum(F.qty) + ' ' + u.n + ' ' + esc(kind));
  },
  /* giá */
  prStep: d => { const [k, key] = d.id.split(/:(.+)/); const F = S.F; const v = F.p[d.id] || 0; const st = k === 'stocks' ? priceStep(v) : 10000; F.p[d.id] = Math.max(0, v + (+d.k) * st); const inp = $(`input[data-id="${CSS.escape(d.id)}"]`); if (inp) inp.value = money(F.p[d.id]); },
  prSave: () => { let n = 0; for (const [id, v] of Object.entries(S.F.p)) { if (!v) continue; const [k, key] = id.split(/:(.+)/); setPrice(k, key, v, today()); n++; } back(); commit('✓ Đã cập nhật ' + n + ' giá'); },
  /* lịch, tổng kết */
  calShift: d => { if (d.ym > curYM()) return; S.calSel = null; replaceView('cal', { ym: d.ym }); },
  calSel: d => { S.calSel = d.d; render(true); },
  sumDetail: d => { S.st = { per: 'month', ref: d.ym + '-01', type: 'exp' }; tab('stats'); },
  sumClose: () => { back(); },
  verOk: () => closeSheet(),
  verBackup: async () => { const raw = localStorage.getItem(KEY + '_truoc_cap_nhat'); if (!raw) return A.exportJSON(); const ok = await shareFile('pmoney-truoc-cap-nhat-' + today() + '.json', raw, 'application/json'); if (ok) { D.settings.lastBackup = today(); save(); closeSheet(); toast('💾 Đã tạo file sao lưu'); } },
  sumGoal: d => { const g = D.goals.find(x => x.id === d.id); if (!g) return; g.saved += +d.v; (D.settings.goalAsk = D.settings.goalAsk || {})[d.ym] = 'done'; commit(`🐷 Đã góp ${short(+d.v)} vào ${esc(g.name)} · ${pct0(pct(g.saved, g.target))}`, () => { g.saved -= +d.v; delete D.settings.goalAsk[d.ym]; commit(); }); },
  sumGoalLater: d => { (D.settings.goalAsk = D.settings.goalAsk || {})[d.ym] = 'later'; commit(); },
  sumImg: d => {
    const cv = summaryImage(d.ym, d.y), name = 'P-MONEY-tong-ket-' + (d.y || d.ym) + '.png';
    toast('📷 Đang tạo ảnh…');
    cv.toBlob(async b => { if (!b) return toast('⚠️ Không tạo được ảnh'); const ok = await shareFile(name, b, 'image/png'); if (ok) toast('✓ Đã tạo ảnh · chọn "Lưu hình ảnh" để cất vào Ảnh'); }, 'image/png');
  },
  /* cài đặt */
  setupAgain: () => { S.setupStep = 1; S.F = {}; go('setup'); },
  wipe: () => { if (!confirm('Xoá TOÀN BỘ dữ liệu? Không thể khôi phục nếu chưa sao lưu.')) return; if (!confirm('Chắc chắn xoá hết?')) return; D = defaults(); save(); S.setupStep = 0; S.F = {}; S.stack = [{ v: 'setup', p: {} }]; render(); },
  exportJSON: async () => {
    const name = 'pmoney-' + today() + '.json';
    const ok = await shareFile(name, JSON.stringify(D), 'application/json');
    if (ok) { D.settings.lastBackup = today(); save(); render(true); toast('💾 Đã tạo file sao lưu'); }
  },
  exportCSV: async d => {
    let rows, name;
    if (d.k === 'tx') {
      rows = [['Ngày', 'Loại', 'Danh mục', 'Số tiền', 'Ví', 'Sang ví', 'Ghi chú', 'Người', 'Dự định']].concat(sortTx(D.txns).map(t => [t.date, { exp: 'Chi', inc: 'Thu', tr: 'Chuyển ví' }[t.type], t.type === 'tr' ? '' : catOf(t.cat).name, t.amt, walOf(t.wallet).name, t.type === 'tr' ? walOf(t.to).name : '', t.note, t.person, t.plan ? planOf(t.plan)?.name : '']));
      name = 'pmoney-giao-dich-' + today() + '.csv';
    } else {
      rows = [['Ngày', 'Loại tài sản', 'Mã/Loại', 'Giao dịch', 'Số lượng', 'Giá', 'Phí', 'Thuế', 'Tiền cổ tức', 'Ví']];
      for (const x of D.stocks.trades) rows.push([x.date, 'Cổ phiếu', x.sym, x.side, x.qty, x.price, x.fee || 0, x.tax || 0, x.amt || 0, x.wallet ? walOf(x.wallet).name : '']);
      for (const x of D.gold.trades) rows.push([x.date, 'Vàng (chỉ)', x.kind, x.side, x.qty, Math.round(x.price), 0, 0, 0, x.wallet ? walOf(x.wallet).name : '']);
      name = 'pmoney-dau-tu-' + today() + '.csv';
    }
    await shareFile(name, '﻿' + rows.map(r => r.map(csvCell).join(',')).join('\n'), 'text/csv');
  },
};
/* chi phí cố định */
Object.assign(A, {
  fixNew: d => { const p = d.p != null && d.p !== '' ? FIX_PRESET[+d.p] : null; S.F = { name: p ? p[0] : '', icon: p ? p[1] : '🧾', cat: p ? p[2] : 'c_khac', mode: p ? p[3] : 'fixed', amt: 0, wallet: 'bank' }; go('fixedForm'); },
  fixEdit: d => { S.F = { ...D.fixed.find(f => f.id === d.id) }; go('fixedForm'); },
  fixSave: () => {
    const F = S.F; if (!F.name.trim()) return toast('Nhập tên khoản'); if (!F.amt) return toast('Nhập số tiền mỗi kỳ');
    const rec = { id: F.id || uid(), name: F.name.trim(), icon: F.icon, cat: F.cat, mode: F.mode, amt: F.amt, wallet: F.wallet };
    const i = D.fixed.findIndex(f => f.id === rec.id); if (i >= 0) D.fixed[i] = rec; else D.fixed.push(rec);
    back(); commit('✓ Đã lưu ' + esc(rec.name));
  },
  fixDel: () => { if (!confirm('Xoá khoản cố định này? Các giao dịch đã ghi vẫn được giữ.')) return; const id = S.F.id; D.fixed = D.fixed.filter(f => f.id !== id); D.txns.forEach(t => { if (t.fixed === id) delete t.fixed; }); back(); commit('🗑 Đã xoá'); },
  fixPay: d => {
    let f = D.fixed.find(x => x.id === d.id), debt = null;
    if (!f && String(d.id).startsWith('debt:')) { debt = D.debts.find(x => x.id === d.id.slice(5)); if (!debt) return; f = { id: d.id, name: 'Góp ' + debt.person, icon: '💳', cat: 'c_tragop', mode: 'fixed', amt: debt.monthly }; }
    if (!f) return;
    const est = debt ? Math.min(debt.monthly, debtLeft(debt)) : f.mode === 'var' ? (lastFixedAmt(f) || f.amt) : f.amt;
    S.pay = { fid: f.id, debt: debt && debt.id, wallet: debt ? (debt.payWallet || 'bank') : (f.wallet || D.settings.lastWallet || 'bank') };
    openSheet(`<h3>${f.icon} Ghi trả ${esc(f.name)}</h3><input class="txtin c" id="fxAmt" inputmode="numeric" data-num value="${fmtInputNum(est)}" style="font-size:26px">
     ${f.mode === 'var' ? `<div class="chips" style="justify-content:center;margin-top:8px">${[-50000, -10000, 10000, 50000].map(v => `<button class="chip" data-a="fxAdj" data-v="${v}">${v > 0 ? '+' : '−'}${short(Math.abs(v))}</button>`).join('')}</div><div class="xs mut center" style="margin-top:6px">Lần trước ${short(est)} · sửa nếu kỳ này khác</div>` : ''}
     <div class="lbl">💳 Trả bằng</div><div class="wbtn" id="payW">${D.wallets.map(w => `<button class="${S.pay.wallet === w.id ? 'on' : ''}" data-a="payWal" data-v="${w.id}">${w.icon} ${w.name}</button>`).join('')}</div>
     ${debt ? `<div class="xs mut center" style="margin-top:8px">Kỳ ${Math.min(instCount(debt) + 1, debt.months)}/${debt.months} · còn nợ ${short(debtLeft(debt))}</div>` : ''}
     <button class="btn" data-a="fixPaySave">✓ ${debt ? 'Ghi góp' : 'Ghi trả'} hôm nay</button>`);
  },
  fxAdj: d => { const el = $('#fxAmt'); el.value = money(Math.max(0, numVal(el) + Number(d.v))); },
  fixPaySave: () => {
    const v = numVal($('#fxAmt')); if (!v) return toast('Nhập số tiền');
    let t;
    if (S.pay.debt) {
      const debt = D.debts.find(x => x.id === S.pay.debt);
      t = addTxRecord({ type: 'exp', amt: v, cat: 'c_tragop', wallet: S.pay.wallet, date: today(), note: 'Góp ' + debt.person });
      t.debt = debt.id; debt.payWallet = S.pay.wallet;
      closeSheet();
      const k = instCount(debt);
      commit(`💳 Đã góp ${esc(debt.person)} ${short(v)} · kỳ ${Math.min(k, debt.months)}/${debt.months} · tiền hiện có −${short(v)}${debtDone(debt) ? ' · 🎉 đã góp xong' : ''}`, () => { D.txns = D.txns.filter(x => x.id !== t.id); commit(); });
      return;
    }
    const f = D.fixed.find(x => x.id === S.pay.fid);
    t = addTxRecord({ type: 'exp', amt: v, cat: f.cat, wallet: S.pay.wallet, date: today(), note: f.name, fixed: f.id });
    closeSheet();
    const fs = fixedStatus();
    commit(`✓ Đã trả ${esc(f.name)} ${short(v)} · tiền hiện có −${short(v)}${fs.due ? ' · còn ' + short(fs.due) : ' · đã trả hết 🎉'}`, () => { D.txns = D.txns.filter(x => x.id !== t.id); commit(); });
  },
});
/* ⚖️ điều chỉnh số dư: ghi thu/chi "Khác" cho khớp tiền thật */
function adjPreview() {
  return D.wallets.map(w => { const cur = walletBal(w.id), v = S.adj[w.id], d = v - cur; return `<div class="row xs" style="padding:3px 0"><span>${w.icon} ${w.name}</span><span class="${d > 0 ? 'inc' : d < 0 ? 'exp' : 'mut'} b">${d ? (d > 0 ? 'ghi thu +' : 'ghi chi −') + money(Math.abs(d)) + ' (Khác)' : 'không đổi'}</span></div>`; }).join('');
}
Object.assign(A, {
  adjOpen: () => {
    S.adj = {}; D.wallets.forEach(w => S.adj[w.id] = Math.round(walletBal(w.id)));
    openSheet(`<h3>⚖️ Điều chỉnh số dư</h3><div class="xs mut center" style="margin-bottom:6px">Nhập số tiền <b>thật</b> bạn đang có. Phần chênh lệch sẽ được ghi là khoản thu hoặc chi "Khác".</div>
     ${D.wallets.map(w => `<div class="lbl">${w.icon} ${w.name} <span>· app đang ghi ${money(walletBal(w.id))}</span></div><input class="txtin c" inputmode="numeric" data-num data-in="adjIn" data-id="${w.id}" value="${fmtInputNum(S.adj[w.id])}">`).join('')}
     <div class="card" style="margin-top:12px" id="adjres">${adjPreview()}</div><button class="btn" data-a="adjSave">✓ Lưu điều chỉnh</button>`);
  },
  adjSave: () => {
    const ids = [];
    for (const w of D.wallets) {
      const d = Math.round((S.adj[w.id] || 0) - walletBal(w.id)); if (!d) continue;
      const t = addTxRecord({ type: d > 0 ? 'inc' : 'exp', amt: Math.abs(d), cat: d > 0 ? 'c_khacthu' : 'c_khac', wallet: w.id, date: today(), note: 'Điều chỉnh số dư' });
      t.adj = true; ids.push(t.id);
    }
    closeSheet();
    if (!ids.length) return toast('Số dư đã khớp, không cần điều chỉnh');
    commit('⚖️ Đã điều chỉnh số dư', () => { D.txns = D.txns.filter(t => !ids.includes(t.id)); commit(); });
  },
});
function initPrices() {
  const p = {};
  for (const k of ['stocks', 'gold']) for (const x of Object.values(positions(k))) if (x.qty > 0) { const lp = lastPrice(k, x.key); p[k + ':' + x.key] = lp ? lp.price : Math.round(x.avg); }
  S.F = { p };
}
/* thiết lập ban đầu */
Object.assign(A, {
  setupNext: () => { S.setupStep++; S.F = {}; render(); },
  setupSkip: () => { S.setupStep++; S.F = {}; render(); },
  setupBack: () => { if (S.setupStep > 0) { S.setupStep--; S.F = {}; render(); } else back(); },
  setupDone: () => { D.setup = true; snapNW(); save(); S.stack = [{ v: 'home', p: {} }]; render(); toast('🎉 Sẵn sàng! Bấm + để ghi khoản đầu tiên'); },
  setupAddStock: () => { const F = S.F, sym = (F.sym || '').trim().toUpperCase(); if (!sym || !F.qty || !F.price) return toast('Nhập đủ mã, số lượng, giá vốn'); saveTrade('stocks', { id: uid(), ts: Date.now(), sym, side: 'buy', date: today(), qty: F.qty, price: F.price, fee: 0, tax: 0, wallet: '', amt: 0, init: true }); S.F = {}; save(); render(true); toast('✓ Đã thêm ' + sym); },
  setupAddGold: () => { const F = S.F, kind = F.kind || D.gold.kinds[0]; if (!F.qty || !F.price) return toast('Nhập số chỉ và giá vốn'); saveTrade('gold', { id: uid(), ts: Date.now(), kind, side: 'buy', date: today(), qty: F.qty, price: F.price, unit: 'chi', qtyRaw: F.qty, priceRaw: F.price, wallet: '', init: true }); S.F = {}; save(); render(true); toast('✓ Đã thêm ' + esc(kind)); },
  setupAddDebt: () => { const F = S.F; if (!(F.person || '').trim() || !F.amt) return toast('Nhập người và số tiền'); D.debts.push({ id: uid(), kind: F.kind || 'lend', person: F.person.trim(), amt: F.amt, wallet: '', date: today(), due: '', note: '', pays: [], init: true }); D.learn.persons[F.person.trim()] = 1; S.F = {}; save(); render(true); },
  setupDelTrade: d => { D[d.k].trades = D[d.k].trades.filter(x => x.id !== d.id); save(); render(true); },
  setupDelDebt: d => { D.debts = D.debts.filter(x => x.id !== d.id); save(); render(true); },
});

/* ---------- xử lý input ---------- */
const IN = {
  txq: el => { S.txF.q = el.value; $('#txl').innerHTML = txListHTML(); },
  fText: el => { S.F[el.dataset.f] = el.value; },
  fNum: el => { S.F[el.dataset.f] = numVal(el); liveUpdate(); },
  fDec: el => { S.F[el.dataset.f] = parseFloat(el.value.replace(',', '.')) || 0; liveUpdate(); },
  sfSymIn: el => { S.F.sym = el.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); },
  sfFee: el => { S.F[el.dataset.f] = numVal(el); S.F[el.dataset.f + 'Edit'] = true; const t = $('#sftot'); if (t) t.innerHTML = sfTotHTML(); },
  prIn: el => { S.F.p[el.dataset.id] = numVal(el); },
  /* các ô này lưu ngay khi gõ (Safari trên iPhone không báo "change" khi app tự thêm dấu chấm) */
  budIn: el => { const k = el.dataset.k, v = numVal(el), B = budgetEdit(S.bm || curYM()); if (k === 'total') B.total = v; else if (v) B.cats[k] = v; else delete B.cats[k]; save(); const n = $('#budnote'); if (n) n.innerHTML = '✓ Đã đặt riêng cho ' + mLabel(S.bm || curYM()); },
  walIn: el => { D.wallets.find(w => w.id === el.dataset.id).init = numVal(el); save(); const c = $('#wcur-' + el.dataset.id); if (c) c.textContent = 'Tiền hiện có: ' + vnd(walletBal(el.dataset.id)); const s = $('#wsum'); if (s) s.textContent = 'Tổng: ' + vnd(sum(D.wallets, w => +w.init || 0)); },
  pctIn: el => { const v = parseFloat(el.value.replace(',', '.')); D.settings[el.dataset.k] = isNaN(v) ? 0 : clamp(v, 0, 10); save(); },
  adjIn: el => { S.adj[el.dataset.id] = numVal(el); const r = $('#adjres'); if (r) r.innerHTML = adjPreview(); },
  dfMonthsIn: el => { S.F.months = clamp(parseInt(el.value) || 0, 0, 120); const p = $('#dfprev'); if (p) p.innerHTML = dfPreview(); },
  dfPreIn: el => { S.F.prePaid = clamp(parseInt(el.value) || 0, 0, S.F.months || 0); const p = $('#dfprev'); if (p) p.innerHTML = dfPreview(); },
};
function liveUpdate() {
  const v = cur().v;
  if (v === 'stockForm') { const a = $('#sffee'), b = $('#sftot'); if (a && b) { const f = document.activeElement; if (!a.contains(f)) a.innerHTML = sfFeeHTML(); b.innerHTML = sfTotHTML(); } }
  if (v === 'goldForm') { const g = $('#gftot'); if (g) g.innerHTML = gfTotHTML(); }
  if (v === 'debtForm') { const p = $('#dfprev'); if (p) p.innerHTML = dfPreview(); }
}
const CHG = {
  fDate: el => { if (el.value) { S.F[el.dataset.f] = el.value; render(true); } },

  importJSON: el => {
    const f = el.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const d = JSON.parse(rd.result);
        if (!d || !Array.isArray(d.txns) || !Array.isArray(d.cats)) throw new Error('File không đúng định dạng P MONEY');
        if (!confirm(`Khôi phục ${d.txns.length} giao dịch từ file?\nDữ liệu hiện tại sẽ bị thay thế.`)) return;
        localStorage.setItem(KEY, JSON.stringify(d)); D = load(); D.setup = true; snapNW(); save();
        S.stack = [{ v: 'home', p: {} }]; render(); toast('✓ Đã khôi phục dữ liệu');
      } catch (e) { toast('⚠️ ' + esc(e.message)); }
    };
    rd.readAsText(f);
  },
};

/* ---------- gắn sự kiện ---------- */
/* ⑦ bấm giữ ~0,5 giây trên một giao dịch */
let lpT = 0, lpXY = null, lpFired = 0;
document.addEventListener('pointerdown', e => {
  const el = e.target.closest('.tx[data-a="editTx"]'); if (!el || S.bulk) return;
  lpXY = [e.clientX, e.clientY]; clearTimeout(lpT);
  lpT = setTimeout(() => { lpFired = Date.now(); if (navigator.vibrate) navigator.vibrate(15); txMenu(el.dataset.id); }, 500);
});
document.addEventListener('pointermove', e => { if (lpXY && Math.hypot(e.clientX - lpXY[0], e.clientY - lpXY[1]) > 10) { clearTimeout(lpT); lpXY = null; } });
['pointerup', 'pointercancel', 'scroll'].forEach(n => document.addEventListener(n, () => { clearTimeout(lpT); lpXY = null; }, true));
document.addEventListener('contextmenu', e => { if (e.target.closest('.tx[data-a="editTx"]')) e.preventDefault(); });
document.addEventListener('click', e => {
  if (lpFired && Date.now() - lpFired < 700) { lpFired = 0; e.preventDefault(); e.stopPropagation(); return; }
  const el = e.target.closest('[data-a]');
  if (!el) { if (e.target.id === 'ov') closeSheet(); return; }
  const a = el.dataset.a;
  if (a === 'sheetPick') { const cb = sheetCb; closeSheet(); cb && cb(el.dataset.v); return; }
  const fn = A[a]; if (!fn) return;
  e.preventDefault();
  fn(el.dataset, el, e);
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.matches('[data-num]')) { const p = el.selectionStart, L = el.value.length; const v = numVal(el); el.value = v ? money(v) : ''; try { const np = Math.max(0, p + el.value.length - L); el.setSelectionRange(np, np); } catch (x) { } }
  const k = el.dataset.in; if (k && IN[k]) IN[k](el);
});
document.addEventListener('change', e => { const k = e.target.dataset.chg; if (k && CHG[k]) CHG[k](e.target); });
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target.dataset.sub;
  if (f === 'quick') {
    const inp = $('#qin'), txt = inp.value.trim();
    if (!txt) { inp.focus(); toast('🎤 Bấm micro trên bàn phím iPhone rồi nói'); return; }
    const sq = parseSearchQuery(txt);
    /* có từ chỉ thời gian mà không còn số tiền ("pickleball tuần này", "cà phê 3 tháng") thì là tra cứu */
    const amtF = sq.min || sq.max;
    const items = (sq.per || amtF) && !/\d/.test(sq.q) ? [] : parseText(txt);
    if (items.length) { S.Q = items; S.qText = txt; go('quick'); }
    else { S.sr = { q: amtF ? sq.q : sq.q || txt, per: sq.per || 'month', min: sq.min, max: sq.max }; go('search'); }
  }
  if (f === 'srch') { const sq = parseSearchQuery($('#srq').value.trim()); S.sr.q = sq.q; if (sq.per) S.sr.per = sq.per; if (sq.min || sq.max) { S.sr.min = sq.min; S.sr.max = sq.max; } render(true); $('#srq').blur(); }
});

/* ---------- khởi động ---------- */
function init() {
  D = load();
  const n = processRecur();
  snapNW(); save();
  if (!D.setup) { S.stack = [{ v: 'setup', p: {} }]; render(); return; }
  history.replaceState({ n: 1 }, '');
  render();
  if (n) toast(`🔁 Đã tự ghi ${n} khoản định kỳ`);
  const prev = addMonths(curYM(), -1);
  if (D.settings.lastSummary !== prev && D.txns.some(t => ymOf(t.date) === prev)) {
    D.settings.lastSummary = prev; D.settings.summarySeen = prev; save();
    setTimeout(() => go('summary', { ym: prev }), 300);
  }
  const py = String(+today().slice(0, 4) - 1);
  if (today().slice(5, 7) === '01' && D.settings.lastYearSum !== py && D.txns.some(t => t.date.startsWith(py))) {
    D.settings.lastYearSum = py; save();
    setTimeout(() => go('yearSum', { id: py }), 450);
  }
  if (D.settings.newVersionFrom) { delete D.settings.newVersionFrom; save(); setTimeout(newVersionSheet, 600); }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
}
/* ⑮ có bản mới: app đã tự giữ 1 bản sao dữ liệu trước khi cập nhật */
function newVersionSheet() {
  const old = localStorage.getItem(KEY + '_truoc_cap_nhat');
  openSheet(`<div class="center" style="font-size:44px">✨</div><h3>P MONEY có bản mới ${APP_VERSION}</h3><div class="sec" style="margin-top:4px">Có gì mới</div><div class="card list">${WHATS_NEW.map(x => `<div class="tx" style="padding:8px 4px"><span class="inc b">✓</span><div class="t"><b style="font-weight:600">${esc(x)}</b></div></div>`).join('')}</div>
   <div class="alert g"><span class="ai">🛟</span><span><b>Dữ liệu của bạn vẫn còn nguyên</b>App đã tự giữ 1 bản sao trước khi cập nhật. Muốn chắc hơn, lưu thêm 1 file sao lưu.</span></div>
   ${old ? `<button class="btn ghost" data-a="verBackup">💾 Lưu file sao lưu bản trước cập nhật</button>` : `<button class="btn ghost" data-a="exportJSON">💾 Lưu file sao lưu</button>`}<button class="btn" data-a="verOk">✓ Dùng bản mới luôn</button>`);
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && D) { const n = processRecur(); if (n) { save(); render(true); toast(`🔁 Đã tự ghi ${n} khoản định kỳ`); } }
});
init();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => { });
