'use strict';
/* ---------- ② THÊM / SỬA GIAO DỊCH ---------- */
const UNIT = { chi: { n: 'chỉ', f: 1 }, luong: { n: 'lượng', f: 10 }, gram: { n: 'gram', f: 1 / 3.75 } };
function amtWidget(field, cls) {
  const v = S.F[field] || 0;
  return `<div class="amtbox ${cls}">${v ? money(v) + ' ₫' : '<span class="ph">0 ₫</span>'}</div>
  <div class="chips" style="justify-content:center">${[1e4, 2e4, 5e4, 1e5, 5e5, 1e6].map(x => `<button class="chip" data-a="kpAdd" data-f="${field}" data-v="${x}">+${short(x)}</button>`).join('')}<button class="chip" data-a="kpClr" data-f="${field}">↺</button></div>
  <div class="keypad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', '⌫'].map(k => `<button data-a="kp" data-f="${field}" data-k="${k}">${k}</button>`).join('')}</div>`;
}
function dateChips(field, act = 'fSet') {
  const v = S.F[field], t = today();
  const opts = [[t, 'Hôm nay'], [addDays(t, -1), 'Hôm qua'], [addDays(t, -2), 'Hôm kia']];
  const known = opts.some(o => o[0] === v);
  return `<div class="chips">${opts.map(([d, l]) => `<button class="chip ${v === d ? 'on' : ''}" data-a="${act}" data-f="${field}" data-v="${d}">${l}</button>`).join('')}<label class="chip ${known ? '' : 'on'}" style="position:relative">📅 ${known ? 'Chọn ngày' : dmy(v)}<input type="date" value="${v}" data-chg="fDate" data-f="${field}" style="position:absolute;inset:0;opacity:0"></label></div>`;
}
function usageOrder(type) {
  const from = addDays(today(), -120), c = {};
  for (const t of D.txns) if (t.type === type && t.date >= from) c[t.cat] = (c[t.cat] || 0) + 1;
  return catsOf(type).sort((a, b) => (c[b.id] || 0) - (c[a.id] || 0));
}
V.add = () => {
  const F = S.F;
  if (F.link) {
    return { top: topSm('Chi tiết'), html: `<div class="card">${txRow(D.txns.find(t => t.id === F.id))}</div>${empty('🔗', 'Khoản này được tạo tự động từ giao dịch đầu tư.<br>Sửa hoặc xoá ở mục Cổ phiếu / Vàng.')}<button class="btn ghost" data-a="go" data-v="stocks">Mở Cổ phiếu</button>`, tab: false };
  }
  const ty = F.type, cls = ty === 'exp' ? 'e' : ty === 'inc' ? 'i' : 't';
  let h = `<div class="seg ${ty}">${[['exp', 'Chi'], ['inc', 'Thu'], ['tr', 'Chuyển ví']].map(([v, l]) => `<button class="${ty === v ? 'on' : ''}" data-a="fType" data-v="${v}">${l}</button>`).join('')}</div>`;
  if (ty !== 'tr' && F.mode === 'add') {
    const tp = D.tpl.filter(x => x.type === ty).concat(ty === 'exp' ? suggestTpl(4) : []);
    h += `<div class="lbl">⚡ Mẫu nhanh <span>· bấm là điền sẵn</span></div><div class="tpl">${tp.map((x, i) => `<button class="${x.sug ? 'ghost' : ''}" data-a="useTpl" data-i="${i}"><div class="e">${catOf(x.cat).icon}</div><b>${esc(tplLabel(x))}</b>${short(x.amt)}</button>`).join('')}<button class="ghost" data-a="saveTpl"><div class="e">☆</div><b>Lưu mẫu</b>này</button></div>`;
  }
  h += amtWidget('amt', cls);
  if (ty === 'tr') {
    h += `<div class="lbl">💳 Từ ví</div><div class="wbtn">${D.wallets.map(w => `<button class="${F.wallet === w.id ? 'on' : ''}" data-a="fSet" data-f="wallet" data-v="${w.id}">${w.icon} ${w.name}</button>`).join('')}</div>`;
    h += `<div class="lbl">➡️ Sang ví</div><div class="wbtn">${D.wallets.map(w => `<button class="${F.to === w.id ? 'on' : ''}" data-a="fSet" data-f="to" data-v="${w.id}">${w.icon} ${w.name}</button>`).join('')}</div>`;
    h += `<div class="lbl">📅 Ngày</div>${dateChips('date')}`;
    h += `<div class="lbl">📝 Ghi chú</div><div class="chips">${chips([{ v: '', l: 'Không' }, { v: 'Rút tiền ATM', l: 'Rút ATM' }, { v: 'Nạp tiền', l: 'Nạp tiền' }], 'fSet', F.note, 'v').replace(/data-a="fSet"/g, 'data-a="fSet" data-f="note"')}</div>`;
  } else {
    const cs = usageOrder(ty), show = F.allCats ? cs : cs.slice(0, 7);
    if (!F.allCats && F.cat && !show.some(c => c.id === F.cat)) show[6] = catOf(F.cat);
    h += `<div class="lbl">🗂 ${ty === 'exp' ? 'Danh mục' : 'Nguồn thu'}</div><div class="catg">${show.map(c => `<button class="cat ${F.cat === c.id ? 'on' : ''}" data-a="fCat" data-v="${c.id}"><div>${c.icon}</div>${esc(c.name)}</button>`).join('')}${!F.allCats && cs.length > 7 ? `<button class="cat" data-a="fAll"><div>⋯</div>Tất cả</button>` : ''}</div>`;
    h += `<div class="lbl">💳 ${ty === 'exp' ? 'Trả bằng' : 'Vào ví'}</div><div class="wbtn">${D.wallets.map(w => `<button class="${F.wallet === w.id ? 'on' : ''}" data-a="fSet" data-f="wallet" data-v="${w.id}">${w.icon} ${w.name}</button>`).join('')}</div>`;
    h += `<div class="lbl">📅 Ngày</div>${dateChips('date')}`;
    if (ty === 'exp' && F.cat === 'c_an') h += `<div class="lbl">🍽 Bữa</div><div class="chips">${MEALS.map(([m, e]) => `<button class="chip ${F.meal === m ? 'on' : ''}" data-a="fTog" data-f="meal" data-v="${m}">${e} ${m}</button>`).join('')}</div>`;
    const notes = topKeys(D.learn.notes[F.cat], 7);
    if (F.note && !notes.includes(F.note)) notes.unshift(F.note);
    h += `<div class="lbl">📝 ${ty === 'exp' ? 'Ghi chú' : 'Lý do'} <span>${F.cat ? '(gợi ý cho ' + esc(catOf(F.cat).name) + ')' : ''}</span></div><div class="chips">${notes.map(n => `<button class="chip ${F.note === n ? 'on' : ''}" data-a="fTog" data-f="note" data-v="${esc(n)}">${esc(n)}</button>`).join('')}<button class="chip ghost" data-a="fEdit" data-f="noteEdit">✎ ${notes.length ? 'Khác' : 'Ghi chú'}</button></div>`;
    if (F.noteEdit) h += `<input class="txtin" style="margin-top:8px" id="fnote" placeholder="Gõ ghi chú…" value="${esc(F.note)}" data-in="fText" data-f="note" maxlength="60">`;
    if (ty === 'exp') {
      const pl = D.plans.filter(planActive);
      if (pl.length || F.plan) h += `<div class="lbl">🎯 Dự định</div><div class="chips"><button class="chip ${!F.plan ? 'on' : ''}" data-a="fSet" data-f="plan" data-v="">Không</button>${pl.map(p => `<button class="chip ${F.plan === p.id ? 'on' : ''}" data-a="fSet" data-f="plan" data-v="${p.id}">${p.icon} ${esc(p.name)}</button>`).join('')}</div>`;
    }
    const ps = topKeys(D.learn.persons, 6);
    if (F.person && !ps.includes(F.person)) ps.unshift(F.person);
    h += `<div class="lbl">👤 ${ty === 'exp' ? 'Người nhận' : 'Người chuyển'}</div><div class="chips"><button class="chip ${!F.person ? 'on' : ''}" data-a="fSet" data-f="person" data-v="">Không</button>${ps.map(n => `<button class="chip ${F.person === n ? 'on' : ''}" data-a="fSet" data-f="person" data-v="${esc(n)}">${esc(n)}</button>`).join('')}<button class="chip ghost" data-a="fEdit" data-f="personEdit">＋</button></div>`;
    if (F.personEdit) h += `<input class="txtin" style="margin-top:8px" placeholder="VD: anh A, mẹ, Cty X…" value="${esc(F.person)}" data-in="fText" data-f="person" maxlength="30">`;
  }
  if (F.mode === 'add') h += `<div class="lbl">🔁 Lặp lại</div><div class="chips">${chips([{ v: 'none', l: 'Không' }, { v: 'w', l: 'Hàng tuần' }, { v: 'm', l: 'Hàng tháng' }], 'fSet', F.rep).replace(/data-a="fSet"/g, 'data-a="fSet" data-f="rep"')}</div>`;
  const sign = ty === 'exp' ? '−' : ty === 'inc' ? '+' : '';
  h += `<button class="btn ${ty === 'inc' ? 'green' : ''}" data-a="saveTx">Lưu${F.amt ? ' · ' + sign + money(F.amt) + ' ₫' : ''}</button>`;
  if (F.mode === 'edit') h += `<button class="btn danger sm" data-a="delTx">🗑 Xoá giao dịch</button>`;
  return { top: topSm(F.mode === 'edit' ? 'Sửa giao dịch' : 'Thêm giao dịch', { left: 'Huỷ', right: { a: 'saveTx', label: 'Lưu' } }), html: h, tab: false };
};

/* ---------- ③ NÓI / GÕ NHANH ---------- */
V.quick = () => {
  const Q = S.Q;
  let h = `<div class="card" style="border:1.5px solid var(--accent)"><div class="sm">"${esc(S.qText)}"</div><div class="xs mut" style="margin-top:6px">Đã nhận diện ${Q.length} khoản · bấm biểu tượng để đổi danh mục</div></div>`;
  if (!Q.length) h += empty('🤔', 'Không thấy số tiền trong câu.<br>Thử lại kiểu: "phở 45k", "nhận 1 triệu hoa hồng ck"');
  else h += `<div class="sec">Kiểm tra trước khi lưu</div><div class="card list">${Q.map((r, i) => { const c = catOf(r.cat); return `<div class="tx"><button data-a="qCat" data-i="${i}">${emBox(c)}</button><div class="t"><b>${esc(c.name)} <span class="acc xs">đổi</span></b><small>${[r.note && esc(r.note), r.person && '👤 ' + esc(r.person), r.plan && planOf(r.plan) && planOf(r.plan).icon + ' ' + esc(planOf(r.plan).name)].filter(Boolean).join(' · ')}</small><div class="chips" style="margin-top:5px;gap:5px"><button class="chip" style="padding:3px 9px;font-size:12px" data-a="qWal" data-i="${i}">${walOf(r.wallet).icon} ${walOf(r.wallet).name}</button><button class="chip" style="padding:3px 9px;font-size:12px" data-a="qType" data-i="${i}">${r.type === 'exp' ? 'Chi' : 'Thu'}</button><span class="chip" style="padding:3px 9px;font-size:12px">${dayLabel(r.date)}</span></div></div><div style="text-align:right">${amtPill(r)}<button class="del" data-a="qDel" data-i="${i}">✕</button></div></div>`; }).join('')}</div>
   <button class="btn" data-a="qSave">Lưu cả ${Q.length} khoản · ${short(sum(Q, r => r.amt))}</button>`;
  h += `<div class="sec">💬 Mẹo: bạn có thể nói</div><div class="card hint">
   <div class="hrow"><div class="hl">💰 Tiền</div><div class="chips"><span class="chip">45k</span><span class="chip">1tr2</span><span class="chip">2 củ</span><span class="chip">500 nghìn</span></div></div>
   <div class="hrow"><div class="hl">📅 Ngày</div><div class="chips"><span class="chip">hôm qua</span><span class="chip">thứ 2</span><span class="chip">15/12</span></div></div>
   <div class="hrow"><div class="hl">💳 Ví</div><div class="chips"><span class="chip">ck → 🏦</span><span class="chip">tiền mặt → 💵</span></div></div>
   <div class="hrow"><div class="hl">➕ Thu</div><div class="chips"><span class="chip">nhận lương</span><span class="chip">hoa hồng</span></div></div>
   <div class="hrow"><div class="hl">👤 Người</div><div class="chips"><span class="chip">anh A</span><span class="chip">gửi mẹ</span></div></div></div>`;
  return { top: topSm('Nhập nhanh'), html: h, tab: false };
};

/* ---------- ⑮⑯ TRA CỨU ---------- */
const SR_PER = [['today', 'Hôm nay'], ['yesterday', 'Hôm qua'], ['week', 'Tuần này'], ['lastweek', 'Tuần trước'], ['month', 'Tháng này'], ['lastmonth', 'Tháng trước'], ['3m', '3 tháng'], ['year', 'Năm nay'], ['lastyear', 'Năm ngoái'], ['all', 'Tất cả']];
function srRange(per) {
  const t = today(), ws = weekStart(t), y = +t.slice(0, 4);
  if (per === 'today') return [t, t];
  if (per === 'yesterday') return [addDays(t, -1), addDays(t, -1)];
  if (per === 'week') return [ws, t];
  if (per === 'lastweek') return [addDays(ws, -7), addDays(ws, -1)];
  if (per === 'month') return [curYM() + '-01', t];
  if (per === 'lastmonth') return monthRange(addMonths(curYM(), -1));
  if (per === '3m') return [addMonths(curYM(), -2) + '-01', t];
  if (per === 'year') return [y + '-01-01', t];
  if (per === 'lastyear') return [(y - 1) + '-01-01', (y - 1) + '-12-31'];
  if (per === 'custom') return [S.sr.a, S.sr.b];
  return ['0000-01-01', t];
}
const srKind = per => ['today', 'yesterday'].includes(per) ? 'day' : ['week', 'lastweek'].includes(per) ? 'week' : ['month', 'lastmonth'].includes(per) ? 'month' : per;
/* hiểu thời gian gõ trong ô tìm: "pickleball tuần này", "ăn sáng tháng trước", "cà phê hôm nay" */
const SR_WORDS = [['hom nay', 'today'], ['hom qua', 'yesterday'], ['tuan nay', 'week'], ['tuan truoc', 'lastweek'], ['tuan roi', 'lastweek'], ['thang nay', 'month'], ['thang truoc', 'lastmonth'], ['thang roi', 'lastmonth'], ['3 thang', '3m'], ['ba thang', '3m'], ['nam nay', 'year'], ['nam ngoai', 'lastyear'], ['nam truoc', 'lastyear'], ['nam roi', 'lastyear'], ['tat ca', 'all']];
const SR_FILLER = ['toi', 'minh', 'da', 'choi', 'bao nhieu', 'het', 'trong', 'cua', 'la', 'vay', 'tong', 'tien', 'xem', 'tim'];
function parseSearchQuery(q) {
  const orig = String(q || ''), n = norm(orig), mask = new Array(orig.length).fill(false);
  let per = null;
  for (const [k, v] of SR_WORDS) { const i = findWord(n, k); if (i >= 0) { per = per || v; for (let j = i; j < i + k.length; j++) mask[j] = true; } }
  /* ⑥ số tiền: "trên 500k", "dưới 50k", "từ 1tr đến 3tr" */
  let min = 0, max = 0;
  const amtAt = st => { const r = parseAmount(n.slice(st)); return r && /^\s*$/.test(n.slice(st, st + r.i)) ? { amt: r.amt, end: st + r.i + r.len } : null; };
  const cut = (i, j) => { for (let k = i; k < j; k++) mask[k] = true; };
  for (let i = findWord(n, 'tu'); i >= 0; i = findWord(n, 'tu', i + 1)) {
    const x = amtAt(i + 2); if (!x) continue;
    const m = /^\s*(?:den|toi|-)\s*/.exec(n.slice(x.end)); if (!m) continue;
    const y = amtAt(x.end + m[0].length); if (!y) continue;
    min = Math.min(x.amt, y.amt); max = Math.max(x.amt, y.amt); cut(i, y.end); break;
  }
  if (!min && !max) for (const [ws, k] of [[['lon hon', 'nhieu hon', 'tren', 'hon', 'tu'], 'min'], [['nho hon', 'it hon', 'duoi'], 'max']]) for (const w of ws) {
    const i = findWord(n, w); if (i < 0) continue; const x = amtAt(i + w.length); if (!x) continue;
    if (k === 'min') min = x.amt; else max = x.amt; cut(i, x.end); break;
  }
  let rest = [...orig].map((c, i) => mask[i] ? ' ' : c).join('').replace(/[?.,!]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (per) { let w = rest.split(' '); for (const f of SR_FILLER) { const fw = f.split(' '); for (let i = 0; i + fw.length <= w.length; i++) if (fw.every((x, j) => norm(w[i + j]) === x)) { w.splice(i, fw.length); i--; } } rest = w.join(' ').trim(); }
  if ((min || max) && !per) { let w = rest.split(' '); w = w.filter(x => !['khoan', 'cac', 'nhung', 'chi', 'tien'].includes(norm(x))); rest = w.join(' ').trim(); }
  return { q: rest, per, min, max };
}
const srAmtOK = t => (!S.sr.min || t.amt >= S.sr.min) && (!S.sr.max || t.amt <= S.sr.max);
const srAmtLabel = () => S.sr.min && S.sr.max ? 'Từ ' + short(S.sr.min) + ' đến ' + short(S.sr.max) : S.sr.min ? 'Trên ' + short(S.sr.min) : 'Dưới ' + short(S.sr.max);
function searchTx(q, a, b) {
  const n = normWords(q), amtF = S.sr && (S.sr.min || S.sr.max);
  if (!n) { const list = D.txns.filter(t => t.date >= a && t.date <= b && t.type !== 'tr' && (!amtF || srAmtOK(t))); return { list, cats: [], plans: [], hit: { cat: 0, plan: 0, note: 0, person: 0 } }; }
  const cats = D.cats.filter(c => normWords(c.name).includes(n)).map(c => c.id);
  const plans = D.plans.filter(p => normWords(p.name).includes(n)).map(p => p.id);
  const hit = { cat: 0, plan: 0, note: 0, person: 0 };
  const list = D.txns.filter(t => {
    if (t.date < a || t.date > b || t.type === 'tr' || (amtF && !srAmtOK(t))) return false;
    let m = false;
    if (cats.includes(t.cat)) { hit.cat++; m = true; }
    if (t.plan && plans.includes(t.plan)) { hit.plan++; m = true; }
    if (normWords(t.note).includes(n)) { hit.note++; m = true; }
    if (normWords(t.person).includes(n)) { hit.person++; m = true; }
    return m;
  });
  return { list, cats, plans, hit };
}
V.search = () => {
  const q = S.sr.q || '';
  let h = `<form class="quick" data-sub="srch"><span>🔍</span><input id="srq" type="search" value="${esc(q)}" placeholder="pickleball, ăn uống, anh A…" autocomplete="off" enterkeyhint="search"></form>`;
  if (S.sr.per === 'custom') h += `<div class="chips mb"><button class="chip on" data-a="srPer" data-v="month">${dmy(S.sr.a)} – ${dmy(S.sr.b)} ✕</button></div>`;
  else h += `<div class="chips nowrap mb">${chips(SR_PER.map(([v, l]) => ({ v, l })), 'srPer', S.sr.per)}</div>`;
  const amtF = S.sr.min || S.sr.max;
  if (amtF) h += `<div class="chips mb"><button class="chip on" data-a="srAmtClr">💲 ${srAmtLabel()} ✕</button></div>`;
  if (!normWords(q) && !amtF) {
    const cs = usageOrder('exp').slice(0, 6), ps = topKeys(D.learn.persons, 6), pl = D.plans.filter(planActive);
    h += `<div class="sec">💡 Gợi ý tra cứu nhanh</div><div class="card hint">
     <div class="hrow"><div class="hl">🗂 Mục</div><div class="chips">${cs.map(c => `<button class="chip" data-a="search" data-q="${esc(c.name)}">${c.icon} ${esc(c.name)}</button>`).join('')}</div></div>
     ${pl.length ? `<div class="hrow"><div class="hl">🎯 Dự định</div><div class="chips">${pl.map(p => `<button class="chip" data-a="search" data-q="${esc(p.name)}">${p.icon} ${esc(p.name)}</button>`).join('')}</div></div>` : ''}
     ${ps.length ? `<div class="hrow"><div class="hl">👤 Người</div><div class="chips">${ps.map(p => `<button class="chip" data-a="search" data-q="${esc(p)}">${esc(p)}</button>`).join('')}</div></div>` : ''}</div>`;
    return { top: topSm('Tra cứu'), html: h, tab: false };
  }
  const [a, b] = srRange(S.sr.per);
  const r = searchTx(q, a, b);
  const ex = r.list.filter(t => t.type === 'exp'), ic = r.list.filter(t => t.type === 'inc');
  const isInc = !ex.length && ic.length, use = isInc ? ic : ex, tot = sum(use, t => t.amt);
  const icon = !normWords(q) ? '💲' : r.plans.length ? planOf(r.plans[0]).icon : r.cats.length ? catOf(r.cats[0]).icon : r.hit.person ? '👤' : '🔍';
  const perL = S.sr.per === 'custom' ? dmy(a) + ' – ' + dmy(b) : SR_PER.find(x => x[0] === S.sr.per)[1];
  const qL = [normWords(q) && esc(cap1(q)), amtF && srAmtLabel().toLowerCase()].filter(Boolean).join(' · ');
  if (!r.list.length) { h += empty('🔍', `Không tìm thấy "${qL}" trong ${perL.toLowerCase()}`); return { top: topSm('Tra cứu'), html: h, tab: false }; }
  h += `<div class="card hero ${isInc ? 'green' : r.hit.person && !r.cats.length && !r.plans.length ? 'blue' : ''}"><div class="xs">${icon} ${cap1(qL)} · ${perL}</div><div class="big">${vnd(tot)}</div><div class="xs">${isInc ? 'đã nhận' : 'đã chi'} ${use.length} lần · TB ${short(tot / use.length)}/lần${ex.length && ic.length ? ' · thu ' + short(sum(ic, t => t.amt)) : ''}</div></div>`;
  // tiles
  const tl = [];
  if (!isInc) {
    let bud = 0, bl = '';
    if (srKind(S.sr.per) === 'month') {
      const bym = ymOf(a), B = budgetFor(bym);
      if (r.plans.length === 1 && planBudget(planOf(r.plans[0]), bym)) { bud = planBudget(planOf(r.plans[0]), bym); bl = 'Ngân sách dự định'; }
      else if (r.cats.length === 1 && B.cats[r.cats[0]]) { bud = B.cats[r.cats[0]]; bl = 'Ngân sách danh mục'; }
      else if (B.total) { bud = B.total; bl = 'Ngân sách tháng'; }
    }
    if (bud) tl.push({ icon: '🎯', label: bl, val: pct0(pct(tot, bud)), sub: tot <= bud ? 'còn ' + short(bud - tot) : 'vượt ' + short(tot - bud), tone: pct(tot, bud) >= 100 ? 'red' : pct(tot, bud) >= 80 ? 'yellow' : 'orange' });
    const allExp = sum(D.txns.filter(t => t.type === 'exp' && t.date >= a && t.date <= b), t => t.amt);
    tl.push({ icon: '🥧', label: 'Tổng chi kỳ này', val: pctS(pct(tot, allExp)), sub: 'của ' + short(allExp), tone: 'blue' });
  }
  const kd = srKind(S.sr.per);
  if (kd === 'month' || kd === 'week' || kd === 'day') {
    const len = daysBetween(a, b);
    const pym = addMonths(ymOf(a), -1);
    const pa = kd === 'month' ? pym + '-01' : addDays(a, kd === 'week' ? -7 : -1);
    const pb = kd === 'month' ? (addDays(pa, len) < monthRange(pym)[1] ? addDays(pa, len) : monthRange(pym)[1]) : addDays(b, kd === 'week' ? -7 : -1);
    const pr = searchTx(q, pa, pb).list.filter(t => t.type === (isInc ? 'inc' : 'exp'));
    const pt = sum(pr, t => t.amt);
    tl.push({ icon: '📈', label: kd === 'month' ? 'So với ' + mShort(pym) : kd === 'week' ? 'So tuần trước đó' : 'So ngày trước đó', val: pt ? (tot >= pt ? '▲ ' : '▼ ') + pct0(Math.abs(pct(tot - pt, pt))) : 'mới', cls: pt ? (tot > pt) !== !!isInc ? 'exp' : 'inc' : '', sub: 'cùng kỳ ' + short(pt), tone: 'red' });
  }
  if (tl.length < 3) { const days = Math.max(1, daysBetween(a < r.list[r.list.length - 1]?.date ? sortTx(r.list).slice(-1)[0].date : a, b) + 1); tl.push({ icon: '📆', label: 'Trung bình', val: short(tot / Math.max(1, days / 30.4)), sub: '/tháng', tone: 'green' }); }
  h += tiles(tl.slice(0, 3));
  // so sánh 6 tháng
  const r6 = []; for (let i = 5; i >= 0; i--) { const m = addMonths(curYM(), -i); const [ma, mb] = monthRange(m); r6.push({ label: mShort(m), v: sum(searchTx(q, ma, mb).list.filter(t => t.type === (isInc ? 'inc' : 'exp')), t => t.amt), on: i === 0 }); }
  h += `<div class="card"><div class="row sm"><b>📅 So sánh 6 tháng</b><span class="xs mut">TB ${short(sum(r6, x => x.v) / 6)}/tháng</span></div>${bars1(r6)}</div>`;
  // tuần
  const wk = []; { let ws = weekStart(today()); for (let i = 0; i < 4; i++) { const we = addDays(ws, 6); wk.unshift({ wl: dm(ws) + '–' + dm(we).slice(0, 2), v: sum(searchTx(q, ws, we).list.filter(t => t.type === (isInc ? 'inc' : 'exp')), t => t.amt), label: '' }); ws = addDays(ws, -7); } }
  h += `<div class="card"><div class="row sm mb"><b>🗓 So sánh 4 tuần gần nhất</b></div>${rankBars(wk, { rank: false, cls: 'o', amtCls: '' })}</div>`;
  // chia theo người / danh mục
  const by = groupBy(use, t => r.hit.person && !r.cats.length ? (t.plan ? planOf(t.plan)?.icon + ' ' + planOf(t.plan)?.name : catOf(t.cat).icon + ' ' + catOf(t.cat).name) : (t.person ? '👤 ' + t.person : catOf(t.cat).icon + ' ' + (t.note || catOf(t.cat).name)));
  const brk = Object.entries(by).map(([k, v]) => ({ label: k, v: sum(v, t => t.amt) })).sort((x, y) => y.v - x.v).slice(0, 5);
  if (brk.length > 1) h += `<div class="sec">🧩 Chi tiết</div><div class="card">${rankBars(brk, { amtCls: isInc ? 'inc' : 'exp' })}</div>`;
  const src = [r.hit.cat && '🗂 Danh mục · ' + r.hit.cat, r.hit.plan && '🎯 Dự định · ' + r.hit.plan, r.hit.note && '📝 Ghi chú · ' + r.hit.note, r.hit.person && '👤 Người · ' + r.hit.person].filter(Boolean);
  if (src.length) h += `<div class="sec">Tìm thấy trong</div><div class="chips mb">${src.map(s => `<span class="chip">${s}</span>`).join('')}</div>`;
  if (amtF) h += `<div class="sec">💲 Từ lớn đến nhỏ</div><div class="card txc">${r.list.slice().sort((x, y) => y.amt - x.amt).map(t => txRow(t).replace('<small>', '<small>' + dm(t.date) + ' · ')).join('')}</div>`;
  else h += groupedList(sortTx(r.list));
  return { top: topSm('Tra cứu'), html: h, tab: false };
};

/* ---------- 🎯 DỰ ĐỊNH ---------- */
V.plans = () => {
  const ym = curYM();
  const act = D.plans.filter(planActive), old = D.plans.filter(p => !planActive(p));
  const mon = act.filter(p => p.kind === 'monthly'), once = act.filter(p => p.kind === 'once');
  const card = p => { const sp = sum(planTx(p, ym), t => t.amt), pp = pct(sp, planBudget(p, ym)), n = planTx(p, ym).length; return `<button class="card" style="width:100%;text-align:left;${planActive(p) ? '' : 'opacity:.65'}" data-a="go" data-v="plan" data-id="${p.id}"><div class="row"><div class="row" style="gap:10px"><div class="em" style="background:var(--accent-soft);font-size:21px">${p.icon}</div><div><b>${esc(p.name)}</b><div class="xs mut">${p.kind === 'monthly' ? n + ' lần · ' + mShort(ym) : (p.start ? dm(p.start) : '') + (p.end ? ' – ' + dm(p.end) : '')}</div></div></div><div style="text-align:right"><div class="mid ${pp >= 100 ? 'exp' : ''}">${short(sp)}</div>${planBudget(p, ym) ? `<div class="xs mut">/ ${short(planBudget(p, ym))}</div>` : ''}</div></div>${planBudget(p, ym) ? `<div class="bar thick"><i style="width:${clamp(pp, 0, 100)}%;background:${barColor(pp)}"></i></div><div class="row xs" style="margin-top:5px"><span class="pill ${pp >= 100 ? 'r' : pp >= 80 ? 'o' : ''}">${pct0(pp)} · ${sp <= planBudget(p, ym) ? 'còn ' + short(planBudget(p, ym) - sp) : 'vượt ' + short(sp - planBudget(p, ym))}</span></div>` : ''}</button>`; };
  const bm = sum(mon, p => planBudget(p, ym)), sm = sum(mon, p => sum(planTx(p, ym), t => t.amt));
  let h = mon.length ? `<div class="grid3 mb">${kpi('Ngân sách ' + mShort(ym), short(bm), 'k-net')}${kpi('Đã chi', short(sm), 'k-exp')}${kpi('Còn lại', short(bm - sm), 'k-inc')}</div>` : '';
  if (!D.plans.length) h += empty('🎯', 'Tạo dự định cho hoạt động như Pickleball, Cầu lông, Tết, du lịch… để theo dõi ngân sách riêng');
  if (mon.length) h += `<div class="sec">🔁 Hàng tháng · ${mShort(ym)}</div>` + mon.map(card).join('');
  if (once.length) h += `<div class="sec">📌 Một lần</div>` + once.map(card).join('');
  if (old.length) h += `<div class="sec">✓ Đã xong</div>` + old.map(card).join('');
  h += `<button class="btn" data-a="planNew">＋ Tạo dự định mới</button>`;
  return { top: topSm('Dự định', { right: { a: 'planNew', label: '＋' } }), html: h, tab: false };
};
V.plan = p => {
  const pl = planOf(p.id); if (!pl) return V.plans();
  const ym = S.pm, list = sortTx(planTx(pl, ym)), sp = sum(list, t => t.amt), B = planBudget(pl, ym), pp = pct(sp, B);
  let h = pl.kind === 'monthly' ? `<div class="mnav"><button data-a="shiftPM" data-k="-1">‹</button><b>${mLabel(ym)}</b><button data-a="shiftPM" data-k="1">›</button></div>` : '';
  h += `<div class="card" style="text-align:center">${B ? `<div class="donutw" style="width:140px;height:140px">${ring(pp, barColor(pp) === 'var(--exp)' ? '#ad4545' : barColor(pp) === 'var(--warn)' ? '#886421' : '#638567', 140)}<div class="c"><div><div class="mid">${pct0(pp)}</div><div class="xs mut">ngân sách</div></div></div></div>` : `<div class="big" style="margin:8px 0">${vnd(sp)}</div>`}
   <div class="grid3" style="margin-top:8px">${kpi('Đã chi', short(sp), 'k-exp')}${kpi('Ngân sách', B ? short(B) : '—', 'k-net')}${kpi(sp <= B ? 'Còn lại' : 'Vượt', B ? short(Math.abs(B - sp)) : '—', sp <= B ? 'k-inc' : 'k-exp')}</div></div>`;
  if (pl.kind === 'monthly') { const fr = planBudgetFrom(pl, ym); h += `<button class="alert ${fr === ym ? 'g' : 'o'}" data-a="planBudEdit" data-id="${pl.id}"><span class="ai">💰</span><span><b>Ngân sách ${mLabel(ym)}: ${B ? short(B) : 'chưa đặt'}</b>${fr === ym ? 'Đặt riêng cho tháng này' : fr ? 'Đang dùng theo ' + mLabel(fr) : 'Bấm để đặt'} · <span class="acc b">Sửa</span></span></button>`; }
  if (pl.kind === 'monthly') {
    const r6 = []; for (let i = 5; i >= 0; i--) { const m = addMonths(ym, -i); r6.push({ label: mShort(m), v: sum(planTx(pl, m), t => t.amt), on: i === 0 }); }
    const [a, b] = monthRange(ym), wk = []; let ws = weekStart(a);
    while (ws <= b) { const we = addDays(ws, 6); wk.push({ label: dm(ws > a ? ws : a) + '–' + dm(we < b ? we : b).slice(0, 2), v: sum(list.filter(t => t.date >= ws && t.date <= we), t => t.amt) }); ws = addDays(ws, 7); }
    h += `<div class="card"><div class="seg">${[['w', 'Theo tuần'], ['m', 'Theo tháng']].map(([v, l]) => `<button class="${(S.planView || 'w') === v ? 'on' : ''}" data-a="planView" data-v="${v}">${l}</button>`).join('')}</div>${(S.planView || 'w') === 'w' ? bars1(wk) : bars1(r6)}</div>`;
  }
  const by = groupBy(list, t => (t.note || catOf(t.cat).name));
  const brk = Object.entries(by).map(([k, v]) => ({ k, v: sum(v, t => t.amt), icon: catOf(v[0].cat).icon })).sort((x, y) => y.v - x.v);
  if (brk.length) h += `<div class="sec">🧩 Chi vào những gì</div>` + tiles(brk.slice(0, 6).map((x, i) => ({ icon: x.icon, label: esc(x.k), val: short(x.v), sub: pct0(pct(x.v, sp)), tone: ['orange', 'green', 'red', 'blue', 'purple', 'brown'][i] })));
  h += `<div class="sec">🗓 Các khoản đã chi <button data-a="addPlanTx" data-id="${pl.id}">＋ Thêm</button></div>` + groupedList(list);
  return { top: topSm(pl.icon + ' ' + esc(pl.name), { right: { a: 'planEdit', label: 'Sửa', attrs: `data-id="${pl.id}"` } }), html: h, tab: false };
};
const EMO = ['🏓', '🏸', '🎾', '⚽', '🏊', '🏋️', '🧘', '🚴', '🌸', '🏔', '✈️', '🏖', '🎄', '🎂', '💍', '🏠', '🚗', '📚', '🎮', '🎸', '🐶', '👶', '💼', '🛠', '🎯', '🍜', '☕', '🎁', '💊', '🛍️', '📦', '💡'];
V.planForm = () => {
  const F = S.F;
  let h = `<div class="lbl">Tên dự định</div><input class="txtin" placeholder="VD: Pickleball, Tết 2027" value="${esc(F.name)}" data-in="fText" data-f="name" maxlength="30">`;
  h += `<div class="lbl">Biểu tượng</div><div class="emojis">${EMO.map(e => `<button class="${F.icon === e ? 'on' : ''}" data-a="fSet" data-f="icon" data-v="${e}">${e}</button>`).join('')}</div>`;
  h += `<div class="lbl">Loại</div><div class="wbtn"><button class="${F.kind === 'monthly' ? 'on' : ''}" data-a="fSet" data-f="kind" data-v="monthly">🔁 Hàng tháng</button><button class="${F.kind === 'once' ? 'on' : ''}" data-a="fSet" data-f="kind" data-v="once">📌 Một lần</button></div>`;
  h += `<div class="lbl">💰 Ngân sách ${F.kind === 'monthly' ? 'mỗi tháng <span>(áp dụng từ tháng này)</span>' : 'cả dự định'}</div><input class="txtin c" inputmode="numeric" placeholder="0" value="${fmtInputNum(F.budget)}" data-num data-in="fNum" data-f="budget"><div class="chips" style="margin-top:8px">${[1e5, 2e5, 5e5, 1e6].map(x => `<button class="chip ${F.budget === x ? 'on' : ''}" data-a="fSetN" data-f="budget" data-v="${x}">${short(x)}</button>`).join('')}</div>`;
  if (F.kind === 'once') h += `<div class="grid2"><div><div class="lbl">Bắt đầu</div><input type="date" class="txtin" value="${F.start || ''}" data-chg="fDate" data-f="start"></div><div><div class="lbl">Kết thúc</div><input type="date" class="txtin" value="${F.end || ''}" data-chg="fDate" data-f="end"></div></div>`;
  h += `<div class="lbl">🗂 Danh mục mặc định <span>(khi ghi bằng giọng nói)</span></div><div class="chips">${usageOrder('exp').slice(0, 10).map(c => `<button class="chip ${F.cat === c.id ? 'on' : ''}" data-a="fSet" data-f="cat" data-v="${c.id}">${c.icon} ${esc(c.name)}</button>`).join('')}</div>`;
  h += `<button class="btn" data-a="planSave">Lưu dự định</button>`;
  if (F.id) h += `<button class="btn ghost sm" data-a="planArch">${F.archived ? '↺ Mở lại dự định' : '✓ Đánh dấu đã xong'}</button><button class="btn danger sm" data-a="planDel">🗑 Xoá dự định</button>`;
  return { top: topSm(F.id ? 'Sửa dự định' : 'Dự định mới', { left: 'Huỷ', right: { a: 'planSave', label: 'Lưu' } }), html: h, tab: false };
};

/* ---------- 💰 NGÂN SÁCH ---------- */
const SMALL_CHIPS = [1e5, 2e5, 5e5, 1e6];
V.budget = () => {
  const ym = S.bm || curYM(), B = budgetFor(ym), bi = budgetInfo(ym), isCur = ym === curYM();
  let h = `<div class="mnav"><button data-a="budShift" data-k="-1">‹</button><b>${mLabel(ym)}</b><button data-a="budShift" data-k="1">›</button></div>`;
  h += `<div class="alert ${B.own ? 'g' : 'o'} txt" id="budnote" style="display:block">${B.own ? '✓ Đã đặt riêng cho ' + mLabel(ym) + ` · <button class="acc b" data-a="budReset">Dùng lại tháng trước</button>` : B.from ? '↪ Đang dùng ngân sách của <b>' + mLabel(B.from) + '</b>. Sửa bất kỳ số nào bên dưới là đặt riêng cho ' + mLabel(ym) + '.' : 'Chưa đặt ngân sách. Nhập số bên dưới để đặt cho ' + mLabel(ym) + ' và các tháng sau.'}</div>`;
  if (isCur || ym < curYM()) h += `<div class="card"><div class="row"><b>Tổng ${mLabel(ym)}</b><span class="sm">${short(bi.spent)} / <b>${short(bi.total)}</b></span></div><div class="bar thick"><i style="width:${clamp(bi.pct, 0, 100)}%;background:${barColor(bi.pct)}"></i></div><div class="row xs mut" style="margin-top:5px"><span>Đã dùng ${pct0(bi.pct)}${isCur ? ' · ngày ' + bi.day + '/' + bi.days : ''}</span><span>${isCur && bi.total ? 'Còn ' + short(Math.max(0, bi.allowance)) + '/ngày' : ''}</span></div></div>`;
  h += `<div class="lbl">💰 Ngân sách cả tháng <span>· gõ số bất kỳ</span></div><input class="txtin c" inputmode="numeric" placeholder="0" value="${fmtInputNum(B.total)}" data-num data-in="budIn" data-k="total"><div class="chips" style="margin-top:8px">${[5e6, 1e7, 1.5e7, 2e7].map(x => `<button class="chip ${B.total === x ? 'on' : ''}" data-a="budQuick" data-k="total" data-v="${x}">${short(x)}</button>`).join('')}</div>`;
  h += `<div class="sec">Theo danh mục <span class="xs mut" style="text-transform:none;font-weight:500">bấm tên để chọn nhanh</span></div><div class="card">${catsOf('exp').map(c => {
    const v = B.cats[c.id] || 0, sp = bi.byC[c.id] || 0, p = pct(sp, v), open = S.budOpen === c.id;
    return `<div style="padding:8px 0;border-bottom:1px solid var(--line)"><div class="row"><button style="flex:1;text-align:left" data-a="budOpen" data-k="${c.id}">${c.icon} ${esc(c.name)} <span class="acc xs">${open ? '▲' : '▾'}</span></button><input inputmode="numeric" placeholder="—" value="${fmtInputNum(v)}" data-num data-in="budIn" data-k="${c.id}" style="width:116px;text-align:right;border:0;background:var(--accent-soft);border-radius:8px;padding:7px 8px;font-weight:700;font-size:15px"></div>
     ${open ? `<div class="chips" style="margin-top:7px">${SMALL_CHIPS.map(x => `<button class="chip ${v === x ? 'on' : ''}" data-a="budQuick" data-k="${c.id}" data-v="${x}">${short(x)}</button>`).join('')}<button class="chip ghost" data-a="budQuick" data-k="${c.id}" data-v="0">Bỏ</button></div>` : ''}
     ${v && (isCur || ym < curYM()) ? `<div class="bar"><i style="width:${clamp(p, 0, 100)}%;background:${barColor(p)}"></i></div><div class="xs ${p >= 100 ? 'exp' : p >= 80 ? 'warn' : 'mut'}" style="margin-top:3px">${short(sp)} · ${p >= 100 ? 'Đã hết ngân sách' : p >= 80 ? 'Sắp hết · còn ' + short(v - sp) : 'Còn ' + short(v - sp)}</div>` : sp ? `<div class="xs mut">Đã chi ${short(sp)}</div>` : ''}</div>`;
  }).join('')}</div>`;
  h += `<button class="btn" data-a="saveNow" data-msg="✓ Đã lưu ngân sách ${mLabel(ym)}">💾 Lưu ngân sách ${mLabel(ym)}</button>`;
  return { top: topSm('Ngân sách', { right: { a: 'saveNow', label: 'Lưu', attrs: `data-msg="✓ Đã lưu ngân sách ${mLabel(ym)}"` } }), html: h, tab: false };
};

/* ---------- 🔁 ĐỊNH KỲ ---------- */
V.recur = () => {
  let h = D.recur.length ? '' : empty('🔁', 'Chưa có khoản định kỳ.<br>Khi thêm giao dịch, chọn <b>Lặp lại: Hàng tuần / Hàng tháng</b>');
  const mTotal = sum(D.recur.filter(r => r.active && r.type === 'exp'), r => r.freq === 'w' ? r.amt * 52 / 12 : r.amt);
  if (D.recur.length) h += `<div class="grid2 mb">${kpi('Chi định kỳ / tháng', short(mTotal), 'k-exp')}${kpi('Số khoản', D.recur.filter(r => r.active).length + ' đang chạy', 'k-net')}</div><div class="card list">${D.recur.map(r => { const c = catOf(r.cat); return `<div class="tx" style="${r.active ? '' : 'opacity:.5'}">${emBox(c)}<div class="t"><b>${esc(r.note || c.name)}</b><small>${r.freq === 'w' ? 'Hàng tuần' : 'Hàng tháng ngày ' + r.day} · kỳ tới ${dm(r.next)} · ${walOf(r.wallet).name}</small></div><div style="text-align:right">${amtPill(r)}<div><button class="del" style="color:var(--accent)" data-a="recTog" data-id="${r.id}">${r.active ? '⏸ Dừng' : '▶ Chạy'}</button><button class="del" data-a="recDel" data-id="${r.id}">🗑</button></div></div></div>`; }).join('')}</div>`;
  h += `<button class="btn" data-a="add" data-rep="m">＋ Thêm khoản định kỳ</button>`;
  return { top: topSm('Giao dịch định kỳ'), html: h, tab: false };
};

/* ---------- 🐷 MỤC TIÊU ---------- */
V.goals = () => {
  let h = D.goals.length ? '' : empty('🐷', 'Đặt mục tiêu như "Mua xe 50tr" để theo dõi tiến độ');
  h += D.goals.map(g => { const p = pct(g.saved, g.target); const mLeft = g.deadline ? Math.max(1, Math.round(daysBetween(today(), g.deadline) / 30.4)) : 0; return `<button class="card" style="width:100%;text-align:left" data-a="goalOpen" data-id="${g.id}"><div class="row"><div class="row" style="gap:10px"><div class="em" style="background:var(--inc-soft);font-size:21px">${g.icon}</div><div><b>${esc(g.name)}</b><div class="xs mut">${g.deadline ? 'Hạn ' + dmy(g.deadline) : 'Không hạn'}</div></div></div><div style="text-align:right"><div class="mid">${pct0(p)}</div><div class="xs mut">${short(g.saved)} / ${short(g.target)}</div></div></div><div class="bar thick"><i style="width:${clamp(p, 0, 100)}%;background:var(--inc)"></i></div>${g.saved < g.target && mLeft ? `<div class="xs" style="margin-top:5px"><span class="pill o">Cần góp ${short((g.target - g.saved) / mLeft)}/tháng</span></div>` : g.saved >= g.target ? '<div class="xs" style="margin-top:5px"><span class="pill">🎉 Đã đạt</span></div>' : ''}</button>`; }).join('');
  h += `<button class="btn" data-a="goalNew">＋ Mục tiêu mới</button>`;
  return { top: topSm('Mục tiêu tiết kiệm'), html: h, tab: false };
};
V.goalForm = () => {
  const F = S.F;
  let h = `<div class="lbl">Tên mục tiêu</div><input class="txtin" placeholder="VD: Mua xe, Quỹ dự phòng" value="${esc(F.name)}" data-in="fText" data-f="name" maxlength="30">`;
  h += `<div class="lbl">Biểu tượng</div><div class="emojis">${['🚗', '🏍', '🏠', '💍', '✈️', '📱', '💻', '🎓', '👶', '🛟', '🏖', '🐷', '💰', '🎁', '🛋', '⌚'].map(e => `<button class="${F.icon === e ? 'on' : ''}" data-a="fSet" data-f="icon" data-v="${e}">${e}</button>`).join('')}</div>`;
  h += `<div class="lbl">🎯 Số tiền cần</div><input class="txtin c" inputmode="numeric" value="${fmtInputNum(F.target)}" data-num data-in="fNum" data-f="target" placeholder="0"><div class="chips" style="margin-top:8px">${[1e7, 2e7, 5e7, 1e8, 2e8].map(x => `<button class="chip ${F.target === x ? 'on' : ''}" data-a="fSetN" data-f="target" data-v="${x}">${short(x)}</button>`).join('')}</div>`;
  h += `<div class="lbl">💰 Đã có</div><input class="txtin c" inputmode="numeric" value="${fmtInputNum(F.saved)}" data-num data-in="fNum" data-f="saved" placeholder="0">`;
  const t = today();
  h += `<div class="lbl">📅 Hạn</div><div class="chips">${[['', 'Không hạn'], [addMonths(curYM(), 3) + t.slice(7), '3 tháng'], [addMonths(curYM(), 6) + t.slice(7), '6 tháng'], [addMonths(curYM(), 12) + t.slice(7), '1 năm'], [addMonths(curYM(), 24) + t.slice(7), '2 năm']].map(([v, l]) => `<button class="chip ${F.deadline === v ? 'on' : ''}" data-a="fSet" data-f="deadline" data-v="${v}">${l}</button>`).join('')}<label class="chip" style="position:relative">📅 ${F.deadline ? dmy(F.deadline) : 'Chọn'}<input type="date" value="${F.deadline || ''}" data-chg="fDate" data-f="deadline" style="position:absolute;inset:0;opacity:0"></label></div>`;
  h += `<button class="btn" data-a="goalSave">Lưu mục tiêu</button>`;
  if (F.id) h += `<button class="btn danger sm" data-a="goalDel">🗑 Xoá mục tiêu</button>`;
  return { top: topSm(F.id ? 'Sửa mục tiêu' : 'Mục tiêu mới', { left: 'Huỷ', right: { a: 'goalSave', label: 'Lưu' } }), html: h, tab: false };
};

/* ---------- 🤝 SỔ VAY NỢ ---------- */
V.debts = () => {
  const tab = S.debtTab, all = D.debts.filter(d => d.kind === tab);
  const active = all.filter(d => !debtDone(d)), done = all.filter(debtDone);
  const left = sum(active, debtLeft);
  let h = `<div class="seg">${[['borrow', '📕 Mình nợ'], ['lend', '🤝 Người ta nợ mình']].map(([v, l]) => `<button class="${tab === v ? 'on' : ''}" data-a="debtTab" data-v="${v}">${l}</button>`).join('')}</div>`;
  const inst = active.filter(isInst), once = active.filter(d => !isInst(d));
  h += `<div class="grid2 mb">${kpi(tab === 'lend' ? 'Người ta còn nợ mình' : 'Mình còn nợ', money(left), tab === 'lend' ? 'k-inc' : 'k-exp')}${tab === 'borrow' ? kpi('Góp mỗi kỳ', money(sum(inst, d => d.monthly || 0)), 'k-net', `<span class="mut">${inst.length} khoản trả góp</span>`) : kpi('Số người', String(once.length), 'k-net')}</div>`;
  if (inst.length) {
    const cyc = curCycle();
    h += `<div class="sec">💳 Trả góp</div>` + inst.map(d => {
      const k = instCount(d), paidNow = instTx(d).some(t => t.date >= cyc.start);
      return `<div class="card"><button class="row" style="width:100%;text-align:left" data-a="go" data-v="debt" data-id="${d.id}"><div class="row" style="gap:10px;min-width:0"><div class="em" style="background:#e6f1f9">💳</div><div style="min-width:0"><b>${esc(d.person)}</b><span class="tag">trả góp</span><div class="xs mut">${short(d.monthly)}/tháng · ${d.months} tháng · ${d.wallet ? 'tiền vào ' + walOf(d.wallet).name : 'không qua ví'}</div></div></div><div style="text-align:right"><b class="exp">${short(debtLeft(d))}</b><div class="xs mut">/ ${short(d.amt)}</div></div></button>
       <div class="prog">${Array.from({ length: d.months }, (_, i) => `<i class="${i < k ? 'on' : ''}"></i>`).join('')}</div>
       <div class="row xs" style="margin-top:5px"><span class="mut">Đã góp ${k}/${d.months} kỳ · còn ${d.months - k} kỳ</span><span class="${paidNow ? 'inc' : 'acc'} b">${paidNow ? '✓ Kỳ này đã góp' : 'Kỳ này chưa góp'}</span></div>
       <div class="grid2" style="margin-top:10px"><button class="btn sm" style="margin:0" data-a="fixPay" data-id="debt:${d.id}">✓ Ghi góp${paidNow ? ' thêm' : ' kỳ này'}</button><button class="btn ghost sm" style="margin:0" data-a="debtSettle" data-id="${d.id}">🏁 Tất toán sớm</button></div></div>`;
    }).join('');
  }
  if (once.length) h += `<div class="sec">${tab === 'borrow' ? '💸 Trả thẳng' : '👤 Đang nợ mình'}</div><div class="card list">${once.map(d => { const l = debtLeft(d), p = pct(d.amt - l, d.amt), n = d.due ? daysBetween(today(), d.due) : null; return `<button class="tx" data-a="go" data-v="debt" data-id="${d.id}"><div class="em" style="background:${tab === 'lend' ? '#efeaf7' : '#fcebeb'}">👤</div><div class="t"><b>${esc(d.person)}</b><small>${dm(d.date)}${d.note ? ' · ' + esc(d.note) : ''}${p ? ' · đã trả ' + pct0(p) : ''}</small></div><div style="text-align:right"><b class="${tab === 'lend' ? 'inc' : 'exp'}">${short(l)}</b>${n !== null ? `<div><span class="pill ${n < 0 ? 'r' : n <= 7 ? 'o' : 'g'}">${n < 0 ? 'quá ' + (-n) + ' ngày' : n === 0 ? 'hôm nay' : 'còn ' + n + ' ngày'}</span></div>` : ''}</div></button>`; }).join('')}</div>`;
  if (!active.length) h += empty(tab === 'lend' ? '🤝' : '📕', tab === 'lend' ? 'Không ai đang nợ bạn' : 'Bạn không nợ ai');
  if (done.length) h += `<div class="sec">✓ Đã xong</div><div class="card list" style="opacity:.6">${done.map(d => `<button class="tx" data-a="go" data-v="debt" data-id="${d.id}"><div class="em" style="background:var(--inc-soft)">${isInst(d) ? '💳' : '👤'}</div><div class="t"><b>${esc(d.person)}</b><small>${isInst(d) ? 'Trả góp ' + d.months + ' kỳ' + (d.settled ? ' · tất toán ' + dm(d.settled) : '') : 'Trả thẳng ' + short(d.amt)}</small></div><span class="pill">✓ xong</span></button>`).join('')}</div>`;
  h += `<button class="btn" data-a="debtNew">＋ Ghi khoản ${tab === 'lend' ? 'người ta nợ mình' : 'mình nợ'}</button>`;
  return { top: topSm('Sổ vay nợ', { right: { a: 'debtNew', label: '＋' } }), html: h, tab: false };
};
V.debt = p => {
  const d = D.debts.find(x => x.id === p.id); if (!d) return V.debts();
  const l = debtLeft(d), inst = isInst(d);
  let h = `<div class="card hero ${d.kind === 'lend' ? 'green' : inst ? 'blue' : 'red'}"><div class="xs">${d.kind === 'lend' ? '🤝 ' + esc(d.person) + ' còn nợ bạn' : (inst ? '💳 Trả góp · ' : '📕 Bạn còn nợ ') + esc(d.person)}</div><div class="big">${vnd(l)}</div><div class="xs">Tổng ${short(d.amt)}${inst ? ' · góp ' + short(d.monthly) + '/tháng · ' + instCount(d) + '/' + d.months + ' kỳ' : d.due ? ' · hạn ' + dmy(d.due) : ''}${d.settled ? ' · đã tất toán' : ''}</div></div>`;
  if (inst) {
    const k = instCount(d);
    h += `<div class="card"><div class="prog">${Array.from({ length: d.months }, (_, i) => `<i class="${i < k ? 'on' : ''}"></i>`).join('')}</div><div class="xs mut" style="margin-top:5px">${d.prePaid ? 'Góp từ trước ' + d.prePaid + ' kỳ · ' : ''}ghi trong app ${instTx(d).length} kỳ</div></div>`;
    const tx = sortTx(instTx(d));
    if (tx.length) h += `<div class="sec">Các lần góp</div><div class="card list">${tx.map(txRow).join('')}</div>`;
    if (!debtDone(d)) h += `<button class="btn" data-a="fixPay" data-id="debt:${d.id}">✓ Ghi góp kỳ này</button><button class="btn ghost sm" data-a="debtSettle" data-id="${d.id}">🏁 Tất toán sớm</button>`;
    else if (d.settled) h += `<button class="btn ghost sm" data-a="debtUnsettle" data-id="${d.id}">↺ Bỏ đánh dấu tất toán</button>`;
  } else {
    h += `<div class="card list"><div class="tx"><div class="em" style="background:var(--accent-soft)">📝</div><div class="t"><b>${d.kind === 'lend' ? 'Cho mượn' : 'Mượn'} ${money(d.amt)}</b><small>${dmy(d.date)} · ${d.wallet ? (d.kind === 'lend' ? 'tiền ra từ ' : 'tiền vào ') + walOf(d.wallet).name : 'Không qua ví'}${d.note ? ' · ' + esc(d.note) : ''}</small></div></div>${(d.pays || []).map((x, i) => `<div class="tx"><div class="em" style="background:var(--inc-soft)">✓</div><div class="t"><b>Trả ${money(x.amt)}</b><small>${dmy(x.date)} · ${x.wallet ? walOf(x.wallet).name : 'Không qua ví'}</small></div><button class="del" data-a="payDel" data-id="${d.id}" data-i="${i}">✕</button></div>`).join('')}</div>`;
    if (l > 0) h += `<button class="btn green" data-a="payNew" data-id="${d.id}">✓ Ghi lần trả</button>`;
  }
  h += `<button class="btn ghost sm" data-a="debtEdit" data-id="${d.id}">✎ Sửa</button><button class="btn danger sm" data-a="debtDel" data-id="${d.id}">🗑 Xoá</button>`;
  return { top: topSm(esc(d.person)), html: h, tab: false };
};
V.debtForm = () => {
  const F = S.F, inst = F.kind === 'borrow' && F.mode === 'inst';
  let h = `<div class="seg">${[['borrow', '📕 Mình nợ'], ['lend', '🤝 Người ta nợ mình']].map(([v, l]) => `<button class="${F.kind === v ? 'on' : ''}" data-a="dfKind" data-v="${v}">${l}</button>`).join('')}</div>`;
  if (F.kind === 'borrow') h += `<div class="lbl">Kiểu trả</div><div class="wbtn"><button class="${!inst ? 'on' : ''}" data-a="dfMode" data-v="once">💸 Trả thẳng<div class="xs mut" style="font-weight:500">trả 1 lần / tự trả dần</div></button><button class="${inst ? 'on' : ''}" data-a="dfMode" data-v="inst">💳 Trả góp<div class="xs mut" style="font-weight:500">góp đều mỗi tháng</div></button></div>`;
  const ps = topKeys(D.learn.persons, 8); if (F.person && !ps.includes(F.person)) ps.unshift(F.person);
  h += `<div class="lbl">👤 ${F.kind === 'lend' ? 'Ai nợ mình' : inst ? 'Nợ ai / mua gì' : 'Nợ ai'}</div><div class="chips">${ps.map(n => `<button class="chip ${F.person === n ? 'on' : ''}" data-a="fSet" data-f="person" data-v="${esc(n)}">${esc(n)}</button>`).join('')}<button class="chip ghost" data-a="fEdit" data-f="personEdit">＋ Khác</button></div>`;
  if (F.personEdit || !ps.length) h += `<input class="txtin" style="margin-top:8px" placeholder="${inst ? 'VD: iPhone 16, Home Credit' : 'VD: anh A'}" value="${esc(F.person)}" data-in="fText" data-f="person" maxlength="30">`;
  if (inst) {
    h += `<div class="card" style="margin-top:12px"><div class="fld"><span>💰 Tổng nợ</span><input inputmode="numeric" value="${fmtInputNum(F.amt)}" data-num data-in="fNum" data-f="amt" placeholder="0"></div><div class="fld"><span>📅 Góp mỗi tháng</span><input inputmode="numeric" value="${fmtInputNum(F.monthly)}" data-num data-in="fNum" data-f="monthly" placeholder="0"></div></div>`;
    const std = [3, 6, 9, 12].includes(F.months);
    h += `<div class="lbl">Góp trong bao nhiêu tháng</div><div class="chips">${[3, 6, 9, 12].map(m => `<button class="chip ${F.months === m && !F.monthsEdit ? 'on' : ''}" data-a="dfMonths" data-v="${m}">${m} tháng</button>`).join('')}<button class="chip ${F.monthsEdit || (!std && F.months) ? 'on' : 'ghost'}" data-a="fEdit" data-f="monthsEdit">✎ Khác${!std && F.months ? ' · ' + F.months : ''}</button></div>`;
    if (F.monthsEdit) h += `<input class="txtin c" style="margin-top:8px" inputmode="numeric" placeholder="Số tháng, VD 18" value="${F.months || ''}" data-in="dfMonthsIn">`;
    h += `<div class="lbl">Đã góp được mấy tháng</div><div class="stepper"><button data-a="dfPre" data-k="-1">−</button><input inputmode="numeric" value="${F.prePaid || 0}" data-in="dfPreIn"><button data-a="dfPre" data-k="1">+</button></div><div id="dfprev">${dfPreview()}</div>`;
  } else {
    h += `<div class="lbl">💰 Số tiền</div>` + amtWidget('amt', F.kind === 'lend' ? 'i' : 'e');
  }
  const q = F.kind === 'lend' ? 'Tiền có đi ra từ ví không?' : 'Có nhận tiền vào ví không?';
  const yes = F.kind === 'lend' ? ['✅ Có, tôi đưa tiền', 'từ tiền mặt / CK'] : ['✅ Có, tôi nhận tiền', 'vay tiền mặt / CK'];
  const no = F.kind === 'lend' ? ['🚫 Không', 'nợ cũ, không đụng ví'] : ['🚫 Không nhận tiền', 'mua trả góp, nợ cũ'];
  h += `<div class="lbl">${q}</div><div class="wbtn"><button class="${F.recv ? 'on' : ''}" data-a="dfRecv" data-v="1">${yes[0]}<div class="xs mut" style="font-weight:500">${yes[1]}</div></button><button class="${!F.recv ? 'on' : ''}" data-a="dfRecv" data-v="">${no[0]}<div class="xs mut" style="font-weight:500">${no[1]}</div></button></div>`;
  if (F.recv) h += `<div class="wbtn" style="margin-top:8px">${D.wallets.map(w => `<button class="${F.wallet === w.id ? 'on' : ''}" data-a="fSet" data-f="wallet" data-v="${w.id}">${w.icon} ${w.name}</button>`).join('')}</div>`;
  h += `<div class="lbl">📅 Ngày ${inst ? 'bắt đầu' : ''}</div>${dateChips('date')}`;
  if (!inst) { const t = today(); h += `<div class="lbl">⏰ Hạn trả</div><div class="chips">${[['', 'Không hạn'], [addDays(t, 7), '1 tuần'], [addDays(t, 30), '1 tháng'], [addDays(t, 90), '3 tháng']].map(([v, l]) => `<button class="chip ${F.due === v ? 'on' : ''}" data-a="fSet" data-f="due" data-v="${v}">${l}</button>`).join('')}<label class="chip" style="position:relative">📅 ${F.due ? dmy(F.due) : 'Chọn'}<input type="date" value="${F.due || ''}" data-chg="fDate" data-f="due" style="position:absolute;inset:0;opacity:0"></label></div>`; }
  h += `<div class="lbl">📝 Ghi chú</div><input class="txtin" value="${esc(F.note)}" data-in="fText" data-f="note" maxlength="60" placeholder="Không bắt buộc">`;
  h += `<button class="btn" data-a="debtSave">Lưu${inst ? ' khoản trả góp' : ''}</button>`;
  return { top: topSm(F.id ? 'Sửa khoản nợ' : 'Ghi khoản nợ', { left: 'Huỷ', right: { a: 'debtSave', label: 'Lưu' } }), html: h, tab: false };
};
function dfPreview() {
  const F = S.F, n = F.months || 0, k = Math.min(F.prePaid || 0, n), left = Math.max(0, (F.amt || 0) - k * (F.monthly || 0));
  if (!n) return '';
  return `<div class="prog">${Array.from({ length: n }, (_, i) => `<i class="${i < k ? 'on' : ''}"></i>`).join('')}</div><div class="xs mut" style="margin-top:4px">Còn ${n - k} lần góp · còn nợ ${vnd(left)}</div>
   <div class="tiles" style="margin-top:12px">${tile({ icon: '🧾', label: 'Chi phí cố định', val: '+' + short(F.monthly || 0), sub: 'mỗi kỳ, ' + (n - k) + ' kỳ nữa', tone: 'blue' })}${tile({ icon: '💵', label: 'Tiền hiện có', val: F.recv ? '+' + short(F.amt || 0) : 'giữ nguyên', sub: F.recv ? 'nhận tiền vay' : 'chỉ trừ khi ghi góp', tone: 'orange' })}${tile({ icon: '📕', label: 'Mình nợ', val: '+' + short(left), sub: 'phần còn lại', tone: 'red' })}</div>`;
}

/* ---------- 🗂 DANH MỤC ---------- */
V.cats = () => {
  const ty = S.catTab, list = D.cats.filter(c => c.type === ty);
  let h = `<div class="seg">${[['exp', 'Chi tiêu'], ['inc', 'Nguồn thu']].map(([v, l]) => `<button class="${ty === v ? 'on' : ''}" data-a="catTab" data-v="${v}">${l}</button>`).join('')}</div>`;
  h += `<div class="card list">${list.map(c => `<button class="tx" data-a="catEdit" data-id="${c.id}" style="${c.hidden ? 'opacity:.45' : ''}">${emBox(c)}<div class="t"><b>${esc(c.name)}</b><small>${c.hidden ? 'Đang ẩn' : D.txns.filter(t => t.cat === c.id).length + ' giao dịch'}</small></div><span class="chev">›</span></button>`).join('')}</div>`;
  h += `<button class="btn" data-a="catNew">＋ Thêm ${ty === 'exp' ? 'danh mục' : 'nguồn thu'}</button>`;
  return { top: topSm('Danh mục'), html: h, tab: false };
};
const COLORS = ['#a8c3a0', '#91cfc3', '#a8cde8', '#e9a5a5', '#ebd89c', '#c9b9e2', '#c5d8a4', '#eab89a', '#72ad91', '#638567', '#b7e4d3', '#9fb8dd', '#dcb6cc', '#e8b49b', '#c9b896', '#b8c4b9'];
const CAT_EMO = ['🍜', '☕', '🛒', '🛵', '⛽', '🏠', '💡', '📱', '🛍️', '🎬', '🏸', '🏓', '💊', '👨‍👩‍👧', '🎁', '📚', '📉', '📦', '💼', '🤝', '🏆', '📈', '🧧', '💰', '🍺', '🐶', '👶', '✂️', '🚗', '✈️', '🧾', '💳'];
V.catForm = () => {
  const F = S.F;
  let h = `<div class="center" style="margin:6px 0 4px"><div class="em" style="width:64px;height:64px;font-size:34px;margin:0 auto;border-radius:18px;background:${hexA(F.color, .18)}">${F.icon}</div></div>`;
  h += `<div class="lbl">Tên</div><input class="txtin" value="${esc(F.name)}" data-in="fText" data-f="name" maxlength="24" placeholder="VD: Hoa hồng dự án">`;
  h += `<div class="lbl">Biểu tượng</div><div class="emojis">${CAT_EMO.map(e => `<button class="${F.icon === e ? 'on' : ''}" data-a="fSet" data-f="icon" data-v="${e}">${e}</button>`).join('')}</div>`;
  h += `<div class="lbl">Màu</div><div class="colors">${COLORS.map(c => `<button class="${F.color === c ? 'on' : ''}" style="background:${c}" data-a="fSet" data-f="color" data-v="${c}"></button>`).join('')}</div>`;
  h += `<button class="btn" data-a="catSave">Lưu</button>`;
  if (F.id) { const used = D.txns.some(t => t.cat === F.id); h += `<button class="btn ghost sm" data-a="catHide">${F.hidden ? '👁 Hiện lại' : '🙈 Ẩn danh mục'}</button>${used ? '' : '<button class="btn danger sm" data-a="catDel">🗑 Xoá</button>'}`; }
  return { top: topSm(F.id ? 'Sửa danh mục' : 'Danh mục mới', { left: 'Huỷ', right: { a: 'catSave', label: 'Lưu' } }), html: h, tab: false };
};

/* ---------- ⚡ MẪU NHANH ---------- */
V.tpls = () => {
  const sug = suggestTpl(6);
  let h = `<div class="card hint" style="font-size:13px"><div>⭐ <b>Ghim</b> tối đa 4 mẫu để hiện thành nút <b>Ghi 1 chạm</b> ở Tổng quan. Bấm nút đó là lưu luôn.</div></div>`;
  h += `<div class="sec">Mẫu của bạn</div>` + (D.tpl.length ? `<div class="card list">${D.tpl.map(x => `<div class="tx">${emBox(catOf(x.cat))}<div class="t"><b>${esc(tplLabel(x))}</b><small>${esc(catOf(x.cat).name)} · ${walOf(x.wallet).name}${x.plan && planOf(x.plan) ? ' · ' + planOf(x.plan).icon : ''}</small></div><span class="amt-${x.type === 'inc' ? 'i' : 'e'}">${short(x.amt)}</span><button class="del" style="font-size:20px;color:${x.pin ? '#527a58' : '#9baa9d'}" data-a="tplPin" data-id="${x.id}">${x.pin ? '★' : '☆'}</button><button class="del" data-a="tplDel" data-id="${x.id}">✕</button></div>`).join('')}</div>` : empty('⚡', 'Chưa có mẫu. Khi thêm giao dịch, bấm <b>☆ Lưu mẫu</b>'));
  if (sug.length) h += `<div class="sec">💡 Gợi ý từ thói quen</div><div class="card list">${sug.map((x, i) => `<div class="tx">${emBox(catOf(x.cat))}<div class="t"><b>${esc(tplLabel(x))}</b><small>${esc(catOf(x.cat).name)} · ${walOf(x.wallet).name}</small></div><span class="amt-e">${short(x.amt)}</span><button class="chip" data-a="tplAddSug" data-i="${i}">＋ Ghim</button></div>`).join('')}</div>`;
  return { top: topSm('Nút 1 chạm & mẫu'), html: h, tab: false };
};

/* ---------- 🧾 CHI PHÍ CỐ ĐỊNH ---------- */
const FIX_PRESET = [['Tiền nhà', '🏠', 'c_nha', 'fixed'], ['Tiền điện', '💡', 'c_diennuoc', 'var'], ['Tiền nước', '💧', 'c_diennuoc', 'var'], ['Wifi', '📶', 'c_dt', 'fixed'], ['Điện thoại', '📱', 'c_dt', 'fixed'], ['Học phí', '📚', 'c_hoc', 'fixed'], ['Gửi bố mẹ', '👨‍👩‍👧', 'c_giadinh', 'fixed'], ['Bảo hiểm', '🛟', 'c_suckhoe', 'fixed']];
function fixedCycles(n) {
  const c = curCycle(), td = today(), out = [];
  if (c.bySalary) {
    const st = c.starts.slice(-n);
    st.forEach((s, i) => out.push({ label: dm(s), a: s, b: i < st.length - 1 ? addDays(st[i + 1], -1) : td }));
  } else for (let i = n - 1; i >= 0; i--) { const m = addMonths(curYM(), -i); const [a, b] = monthRange(m); out.push({ label: mShort(m), a, b }); }
  return out;
}
V.fixed = () => {
  const fs = fixedStatus();
  if (!fs.items.length) {
    let h = `<div class="center" style="margin:10px 0 6px"><div style="font-size:44px">🧾</div><div class="mid">Chi phí cố định</div><div class="mut sm" style="margin-top:4px">Các khoản phải trả mỗi kỳ lương: nhà, điện, nước, wifi…<br>App theo dõi đã trả hay chưa, và cho bạn biết tổng tài sản sẽ còn bao nhiêu.</div></div>`;
    h += `<div class="sec">Chọn nhanh để thêm</div><div class="chips">${FIX_PRESET.map((p, i) => `<button class="chip" data-a="fixNew" data-p="${i}">${p[1]} ${p[0]}</button>`).join('')}<button class="chip ghost" data-a="fixNew">＋ Khoản khác</button></div>`;
    h += `<div class="card hint" style="margin-top:14px;font-size:13px"><div>⛽ Xăng xe <b>không</b> nằm ở đây, đặt hạn mức trong <b>Ngân sách</b>.</div></div>`;
    return { top: topSm('Chi phí cố định'), html: h, tab: false };
  }
  const per = sum(fs.items, i => i.est);
  const pm = addMonths(curYM(), -1), [pa, pb] = monthRange(pm), pe = sums(txIn(pa, pb)).exp;
  const share = pe ? pct(fixedSpentIn(pa, pb), pe) : 0;
  let h = `<div class="card hero"><div class="xs">🧾 Mỗi kỳ khoảng</div><div class="big">${vnd(per)}</div><div class="xs">${fs.items.length} khoản${share ? ' · chiếm ' + pct0(share) + ' tổng chi ' + mShort(pm) : ''}</div></div>`;
  h += `<div class="grid3 mb">${kpi('Đã trả kỳ này', short(fs.paid), 'k-inc')}${kpi('Còn phải trả', short(fs.due), fs.due ? 'k-exp' : 'k-inc')}${kpi(fs.cycle.bySalary ? 'Kỳ lương' : 'Kỳ', fs.cycle.bySalary ? dm(fs.cycle.start) : mShort(curYM()), 'k-net')}</div>`;
  if (!fs.cycle.bySalary) h += `<div class="alert o"><span class="ai">💼</span><span><b>Chưa có khoản thu "Lương"</b>Tạm tính theo tháng. Khi bạn ghi lương, app sẽ tính theo kỳ lương.</span></div>`;
  h += `<div class="sec">${fs.cycle.bySalary ? 'Kỳ lương ' + dm(fs.cycle.start) : mLabel(curYM())}${fs.allDone && fs.cycle.bySalary ? ' <span class="pill g">⏳ chờ lương</span>' : ''}</div><div class="card list">${fs.items.map(i => {
    const sub = i.inst ? 'Trả góp · kỳ ' + i.inst.k + '/' + i.inst.n + ' · còn nợ ' + short(i.inst.left) + (i.done ? ' · đã góp ' + dm(i.date) : '') : i.done ? 'Đã trả ' + dm(i.date) + ' · ' + walOf(i.m[i.m.length - 1].wallet).name : (i.f.mode === 'var' ? 'Dao động · lần trước ' + short(i.est) : 'Cố định ' + short(i.f.amt));
    return `<div class="tx"><button class="row" style="flex:1;justify-content:flex-start;gap:11px;min-width:0" data-a="${i.inst ? 'go' : 'fixEdit'}" data-v="debt" data-id="${i.inst ? i.f.debt : i.f.id}"><div class="em" style="background:${hexA(catOf(i.f.cat).color, .16)}">${i.f.icon}</div><div class="t" style="text-align:left"><b>${esc(i.f.name)}</b><small>${sub}</small></div></button>${i.done ? `<span class="amt-i">✓ ${short(i.paid)}</span>` : `<button class="chip on" data-a="fixPay" data-id="${i.f.id}">Ghi trả</button>`}</div>`;
  }).join('')}</div>`;
  const cy = fixedCycles(6).map((c, i, arr) => ({ label: c.label, v: fixedSpentIn(c.a, c.b), on: i === arr.length - 1 }));
  if (cy.some(x => x.v)) h += `<div class="card"><div class="row sm"><b>📅 Chi cố định ${cy.length} kỳ gần nhất</b><span class="xs mut">TB ${short(sum(cy, x => x.v) / cy.length)}</span></div>${bars1(cy)}</div>`;
  const unused = FIX_PRESET.map((p, i) => [p, i]).filter(([p]) => !D.fixed.some(f => norm(f.name) === norm(p[0])));
  if (unused.length) h += `<div class="sec">Thêm nhanh</div><div class="chips">${unused.map(([p, i]) => `<button class="chip" data-a="fixNew" data-p="${i}">${p[1]} ${p[0]}</button>`).join('')}<button class="chip ghost" data-a="fixNew">＋ Khoản khác</button></div>`;
  h += `<div class="card hint" style="margin-top:14px;font-size:12.5px"><div>💡 Ghi "tiền điện 800k" ở bất cứ đâu, app tự đánh dấu ✓. Kỳ mới bắt đầu khi bạn ghi khoản thu <b>Lương</b>. Lương về trễ cũng không báo quá hạn.</div></div>`;
  return { top: topSm('Chi phí cố định', { right: { a: 'fixNew', label: '＋' } }), html: h, tab: false };
};
V.fixedForm = () => {
  const F = S.F;
  let h = `<div class="lbl">Tên khoản</div><input class="txtin" value="${esc(F.name)}" data-in="fText" data-f="name" maxlength="24" placeholder="VD: Tiền nhà">`;
  h += `<div class="lbl">Biểu tượng</div><div class="emojis">${['🏠', '💡', '💧', '📶', '📱', '📚', '👨‍👩‍👧', '🛟', '🚗', '🏍', '🐶', '👶', '🎵', '📺', '☁️', '🧾'].map(e => `<button class="${F.icon === e ? 'on' : ''}" data-a="fSet" data-f="icon" data-v="${e}">${e}</button>`).join('')}</div>`;
  h += `<div class="lbl">🗂 Danh mục <span>(để app tự nhận ra khi bạn ghi)</span></div><div class="chips">${catsOf('exp').map(c => `<button class="chip ${F.cat === c.id ? 'on' : ''}" data-a="fSet" data-f="cat" data-v="${c.id}">${c.icon} ${esc(c.name)}</button>`).join('')}</div>`;
  h += `<div class="lbl">Số tiền</div><div class="wbtn"><button class="${F.mode === 'fixed' ? 'on' : ''}" data-a="fSet" data-f="mode" data-v="fixed">🔒 Cố định<div class="xs mut" style="font-weight:500">tháng nào cũng vậy</div></button><button class="${F.mode === 'var' ? 'on' : ''}" data-a="fSet" data-f="mode" data-v="var">〰️ Dao động<div class="xs mut" style="font-weight:500">lấy theo lần trả trước</div></button></div>`;
  h += `<div class="lbl">💰 ${F.mode === 'var' ? 'Ước tính mỗi kỳ' : 'Mỗi kỳ'}</div><input class="txtin c" inputmode="numeric" value="${fmtInputNum(F.amt)}" data-num data-in="fNum" data-f="amt" placeholder="0"><div class="chips" style="margin-top:8px">${[1e5, 2e5, 5e5, 1e6, 2e6, 3e6, 5e6].map(x => `<button class="chip ${F.amt === x ? 'on' : ''}" data-a="fSetN" data-f="amt" data-v="${x}">${short(x)}</button>`).join('')}</div>`;
  h += `<div class="lbl">💳 Thường trả bằng</div><div class="wbtn">${D.wallets.map(w => `<button class="${F.wallet === w.id ? 'on' : ''}" data-a="fSet" data-f="wallet" data-v="${w.id}">${w.icon} ${w.name}</button>`).join('')}</div>`;
  h += `<button class="btn" data-a="fixSave">Lưu</button>`;
  if (F.id) h += `<button class="btn danger sm" data-a="fixDel">🗑 Xoá khoản này</button>`;
  return { top: topSm(F.id ? 'Sửa chi phí cố định' : 'Thêm chi phí cố định', { left: 'Huỷ', right: { a: 'fixSave', label: 'Lưu' } }), html: h, tab: false };
};
