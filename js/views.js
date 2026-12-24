'use strict';
/* ---------- trạng thái giao diện ---------- */
const S = {
  stack: [{ v: 'home', p: {} }],
  m: curYM(),                       // tháng đang xem ở Giao dịch
  txF: { type: 'all', q: '', cat: '', wallet: '' },
  st: { per: 'month', ref: today(), type: 'exp' },
  F: null, Q: [], sr: { per: 'month' }, calSel: null, pm: curYM(), debtTab: 'borrow', catTab: 'exp', setupStep: 0,
};
const V = {};
const ROOTS = ['home', 'txns', 'stats', 'assets'];

/* ---------- mảnh giao diện dùng chung ---------- */
const topBig = (title, sub = '', right = '') => `<div class="top"><div><div class="sub">${sub}</div><h1>${title}</h1></div>${right}</div>`;
const gear = `<button class="icb" data-a="go" data-v="more" aria-label="Thêm">⚙︎</button>`;
function topSm(title, o = {}) {
  const l = o.left === false ? '<span class="lnk"></span>' : `<button class="lnk" data-a="${o.leftAct || 'back'}">${o.left || '‹ Quay lại'}</button>`;
  const r = o.right ? `<button class="lnk r" data-a="${o.right.a}" ${o.right.attrs || ''}>${o.right.label}</button>` : '<span class="lnk"></span>';
  return `<div class="top small">${l}<h1>${title}</h1>${r}</div>`;
}
const emBox = c => `<div class="em" style="background:${hexA(c.color || '#9a8c82', .16)}">${c.icon}</div>`;
function amtPill(t) {
  if (t.type === 'inc') return `<span class="amt-i">+${money(t.amt)}</span>`;
  if (t.type === 'exp') return `<span class="amt-e">−${money(t.amt)}</span>`;
  return `<span class="amt-t">⇄ ${money(t.amt)}</span>`;
}
function txRow(t) {
  if (S.bulk) return bulkRow(t);
  if (t.type === 'tr') {
    return `<button class="tx" data-a="editTx" data-id="${t.id}"><div class="em" style="background:#e6f1f9">⇄</div><div class="t"><b>Chuyển ví</b><small>${walOf(t.wallet).name} → ${walOf(t.to).name}${t.note ? ' · ' + esc(t.note) : ''}</small></div>${amtPill(t)}</button>`;
  }
  const c = catOf(t.cat), p = t.plan && planOf(t.plan);
  const bits = [t.note && esc(t.note), t.person && '👤 ' + esc(t.person), walOf(t.wallet).name, p && p.icon + ' ' + esc(p.name), t.rid && '🔁', t.type === 'exp' && isFixedTx(t) && (t.debt ? '💳' : '🧾')].filter(Boolean).join(' · ');
  return `<button class="tx" data-a="editTx" data-id="${t.id}">${emBox(c)}<div class="t"><b>${esc(c.name)}</b><small>${bits}</small></div>${amtPill(t)}</button>`;
}
function bulkRow(t) {
  const on = S.bulk.ids.includes(t.id), c = t.type === 'tr' ? { icon: '⇄', name: 'Chuyển ví', color: '#7fb0d6' } : catOf(t.cat);
  const sub = [t.note && esc(t.note), walOf(t.wallet).name, t.link && '🔗 tự động, không chọn được'].filter(Boolean).join(' · ');
  return `<button class="tx ${on ? 'pick' : ''}" ${t.link ? 'style="opacity:.45"' : `data-a="bulkTog" data-id="${t.id}"`}><span class="ck ${on ? 'on' : ''}">${on ? '✓' : ''}</span>${emBox(c)}<div class="t"><b>${esc(c.name)}</b><small>${sub}</small></div>${amtPill(t)}</button>`;
}
function tradeRow(x, kind) {
  const lab = kind === 'stocks'
    ? { buy: 'Mua', sell: 'Bán', divc: 'Cổ tức tiền', divs: 'Cổ tức CP' }[x.side] + ' ' + x.sym
    : (x.side === 'buy' ? 'Mua ' : 'Bán ') + x.kind;
  const det = kind === 'stocks'
    ? (x.side === 'divc' ? '' : money(x.qty) + ' cp' + (x.price ? ' × ' + money(x.price) : ''))
    : trimNum(x.qtyRaw) + ' ' + UNIT[x.unit].n + ' × ' + money(x.priceRaw);
  const w = x.wallet ? walOf(x.wallet).name : (x.init ? 'Đã có từ trước' : 'Không qua ví');
  const val = x.side === 'divc' ? x.amt : x.qty * x.price;
  return `<button class="tx" data-a="editTrade" data-kind="${kind}" data-id="${x.id}"><div class="em" style="background:${x.side === 'sell' ? '#fcebeb' : '#e1f3e8'}">${kind === 'stocks' ? '📈' : '🪙'}</div><div class="t"><b>${esc(lab)}</b><small>${det} · ${w} · ${dm(x.date)}</small></div><span class="amt-t">${short(val)}</span></button>`;
}
const monthNav = (ym, act) => `<div class="mnav"><button data-a="${act}" data-k="-1">‹</button><b>${mLabel(ym)}</b><button data-a="${act}" data-k="1" ${ym >= curYM() ? 'style="opacity:.25"' : ''}>›</button></div>`;
const tile = (t) => `<${t.act ? 'button' : 'div'} class="tile t-${t.tone || 'orange'}" ${t.act || ''}><div class="ie">${t.icon}</div><div class="il">${t.label}</div><div class="iv ${t.cls || ''}">${t.val}</div>${t.sub ? `<div class="is">${t.sub}</div>` : ''}</${t.act ? 'button' : 'div'}>`;
const tiles = arr => arr.length ? `<div class="tiles">${arr.map(tile).join('')}</div>` : '';
const kpi = (k, v, cls = '', d = '', extra = '') => `<div class="kpi ${cls}"><div class="k">${k}</div><b>${v}</b>${d ? `<div class="d">${d}</div>` : ''}${extra}</div>`;
const empty = (icon, text) => `<div class="empty"><div>${icon}</div>${text}</div>`;
const chg = (a, b, inv) => { if (!b) return ''; const p = (a - b) / b * 100; if (Math.abs(p) < .5) return '<span class="mut">= so kỳ trước</span>'; const up = p > 0; const good = inv ? up : !up; return `<span class="${good ? 'inc' : 'exp'}">${up ? '▲' : '▼'} ${pct0(Math.abs(p))}</span>`; };
const chips = (arr, act, cur, key = 'v') => arr.map(o => `<button class="chip ${o.v === cur ? 'on' : ''} ${o.cls || ''}" data-a="${act}" data-${key}="${esc(o.v)}">${o.l}</button>`).join('');
function groupedList(list, renderRow = txRow) {
  if (!list.length) return empty('🧾', 'Chưa có giao dịch nào');
  const g = groupBy(list, t => t.date);
  return Object.keys(g).sort().reverse().map(d => {
    const s = sums(g[d]);
    const right = [s.inc && `<span class="inc">+${short(s.inc)}</span>`, s.exp && `<span class="exp">−${short(s.exp)}</span>`].filter(Boolean).join(' · ');
    return `<div class="day"><span class="d">${dayLabel(d)}</span><span class="s">${right}</span></div><div class="card txc">${g[d].map(x => x._k ? tradeRow(x, x._k) : renderRow(x)).join('')}</div>`;
  }).join('');
}
const tabbar = cur => `<nav class="tabbar">
 <button class="${cur === 'home' ? 'on' : ''}" data-a="tab" data-v="home"><i>🏠</i>Tổng quan</button>
 <button class="${cur === 'txns' ? 'on' : ''}" data-a="tab" data-v="txns"><i>🧾</i>Giao dịch</button>
 <button class="fab" data-a="add" aria-label="Thêm giao dịch">+</button>
 <button class="${cur === 'stats' ? 'on' : ''}" data-a="tab" data-v="stats"><i>📊</i>Thống kê</button>
 <button class="${cur === 'assets' ? 'on' : ''}" data-a="tab" data-v="assets"><i>💎</i>Tài sản</button></nav>`;

/* ---------- ① TỔNG QUAN ---------- */
V.home = () => {
  const ym = curYM(), d = new Date();
  const s = sums(txIn(...monthRange(ym)));
  const bi = budgetInfo(ym);
  const nw = netWorth();
  const one = oneTapList();
  let h = `<form class="quick" data-sub="quick"><input id="qin" type="text" placeholder='Nói/gõ "phở 45k" hoặc tra cứu…' autocomplete="off" enterkeyhint="go"><button class="mic" type="submit" aria-label="Ghi">🎤</button></form>`;
  // nhắc ghi chép, lương về
  h += topAlerts();
  // ghi 1 chạm
  h += `<div class="sec" style="margin-top:2px">⚡ Ghi 1 chạm <button data-a="go" data-v="tpls">Sửa</button></div>`;
  if (one.length) {
    h += `<div class="one">${one.map((x, i) => `<button class="${x.sug ? 'sug' : ''}" data-a="oneTap" data-i="${i}"><div class="e">${catOf(x.cat).icon}</div><b>${esc(tplLabel(x))}</b>${short(x.amt)}</button>`).join('')}${one.length < 4 ? `<button class="sug" data-a="go" data-v="tpls"><div class="e">＋</div><b>Thêm nút</b>&nbsp;</button>` : ''}</div>`;
  } else h += `<button class="alert o" data-a="go" data-v="tpls"><span class="ai">⚡</span><span><b>Chưa có nút 1 chạm</b>Ghi vài khoản, app sẽ tự gợi ý</span></button>`;
  h += incomeRow();
  // cảnh báo
  h += homeAlerts();
  // tiền hiện có · tài sản · nợ · người ta nợ (tách riêng, không cộng trừ)
  h += cashCard(nw, 'tab', 'assets');
  h += mini3(nw);
  // chi phí cố định
  h += fixedCard(fixedStatus());
  // hôm nay còn được chi
  if (bi.total > 0) {
    const ok = bi.todayLeft >= 0;
    h += `<button class="card hero ${ok ? '' : 'red'}" style="width:100%;text-align:left" data-a="go" data-v="budget"><div class="row"><span class="xs">${ok ? 'Hôm nay còn được chi' : 'Hôm nay đã vượt mức'}</span><span class="xs">còn ${bi.daysLeft} ngày</span></div><div class="big">${vnd(Math.abs(bi.todayLeft))}</div><div class="xs">Ngân sách còn ${short(bi.left)} · Hôm nay đã chi ${short(bi.todaySpent)}</div></button>`;
  } else {
    h += `<button class="alert o" data-a="go" data-v="budget"><span class="ai">💰</span><span><b>Đặt ngân sách tháng</b>để biết mỗi ngày còn được chi bao nhiêu</span></button>`;
  }
  h += `<div class="grid2 mb">${kpi('Thu ' + mShort(ym), '+' + money(s.inc), 'k-inc')}${kpi('Chi ' + mShort(ym), '−' + money(s.exp), 'k-exp')}</div>`;
  if (bi.total > 0) {
    const over = bi.forecast - bi.total;
    h += `<button class="card" style="width:100%;text-align:left" data-a="go" data-v="budget"><div class="row sm"><b>💰 Ngân sách tháng</b><span class="mut">${short(bi.spent)} / ${short(bi.total)} · ${pct0(bi.pct)}</span></div><div class="bar thick"><i style="width:${clamp(bi.pct, 0, 100)}%;background:${barColor(bi.pct)}"></i></div>
     <div class="tiles" style="margin:10px 0 0">${tile({ icon: '🔮', label: 'Dự báo cuối tháng', val: short(bi.forecast), tone: over > 0 ? 'red' : 'green', cls: over > 0 ? 'exp' : 'inc' })}${tile({ icon: over > 0 ? '⚠️' : '✅', label: over > 0 ? 'Sẽ vượt' : 'Sẽ dư', val: short(Math.abs(over)), tone: over > 0 ? 'red' : 'green' })}${tile({ icon: '📅', label: 'Còn lại', val: bi.daysLeft + ' ngày', tone: 'blue' })}</div></button>`;
  }
  // dự định tháng này
  const mp = D.plans.filter(p => planActive(p)).slice(0, 3);
  if (mp.length) {
    h += `<div class="sec">🎯 Dự định <button data-a="go" data-v="plans">Xem tất cả</button></div><div class="tiles">${mp.map(p => { const sp = sum(planTx(p, ym), t => t.amt); const pp = pct(sp, planBudget(p, ym)); return tile({ icon: p.icon, label: esc(p.name), val: planBudget(p, ym) ? pct0(pp) : short(sp), sub: planBudget(p, ym) ? 'còn ' + short(planBudget(p, ym) - sp) : 'đã chi', tone: !planBudget(p, ym) ? 'orange' : pp >= 100 ? 'red' : pp >= 80 ? 'yellow' : 'green', act: `data-a="go" data-v="plan" data-id="${p.id}"` }); }).join('')}</div>`;
  }
  const recent = sortTx(D.txns).slice(0, 5);
  h += `<div class="sec">🧾 Gần đây <button data-a="tab" data-v="txns">Xem tất cả</button></div>`;
  h += recent.length ? `<div class="card list">${recent.map(txRow).join('')}</div>` : empty('✍️', 'Bấm nút <b>+</b> hoặc gõ "phở 45k" ở ô trên để ghi khoản đầu tiên');
  const wd = WDF[d.getDay()] + ', ' + dmy(today());
  return { top: topBig('Tổng quan', wd, gear), html: h };
};
/* tiền hiện có: số to nhất, tách tiền mặt / chuyển khoản */
function cashCard(nw, act, v, flow) {
  const [a, b] = monthRange(curYM());
  const w = D.wallets.map(x => { const f = walletFlow(x.id, a, b); return `<div><div class="xs">${x.icon} ${x.name}${flow ? ' · ' + mShort(curYM()) : ''}</div><b>${money(walletBal(x.id))}</b>${flow ? `<div class="xs">+${short(f.in)} · −${short(f.out)}</div>` : ''}</div>`; }).join('');
  return `<button class="card cash" style="width:100%;text-align:left" data-a="${act}" data-v="${v}"><div class="k">💵 Tiền hiện có</div><div class="bigc">${vnd(nw.w)}</div><div class="w2">${w}</div></button>`;
}
/* 3 ô nhỏ để nhắc: tài sản · mình nợ · người ta nợ mình */
function mini3(nw) {
  const bor = D.debts.filter(d => d.kind === 'borrow' && !debtDone(d)), lend = D.debts.filter(d => d.kind === 'lend' && debtLeft(d) > 0);
  const ni = bor.filter(isInst).length;
  return `<div class="mini3">
   <button style="background:#e1f3e8" data-a="tab" data-v="assets"><div class="t1">📈 Tài sản</div><b>${short(nw.st + nw.gd)}</b><div class="t2">CK ${short(nw.st)} · Vàng ${short(nw.gd)}</div></button>
   <button style="background:#fcebeb" data-a="goDebts" data-v="borrow"><div class="t1">📕 Mình nợ</div><b class="${nw.pay ? 'exp' : ''}">${short(nw.pay)}</b><div class="t2">${bor.length ? bor.length + ' khoản' + (ni ? ' · ' + ni + ' trả góp' : '') : 'không nợ'}</div></button>
   <button style="background:#efeaf7" data-a="goDebts" data-v="lend"><div class="t1">🤝 Người ta nợ</div><b class="${nw.recv ? 'inc' : ''}">${short(nw.recv)}</b><div class="t2">${lend.length ? esc(lend.slice(0, 2).map(d => d.person).join(', ')) : 'không có'}</div></button></div>`;
}
/* thẻ chi phí cố định */
function fixedCard(fs) {
  if (!fs.items.length) return `<button class="alert o" data-a="go" data-v="fixed"><span class="ai">🧾</span><span><b>Thiết lập chi phí cố định</b>Tiền nhà, điện, nước, wifi… để biết mỗi tháng tốn bao nhiêu</span></button>`;
  const waiting = fs.allDone && fs.cycle.bySalary;
  const p = pct(fs.paid, Math.max(fs.paid + fs.due, 1));
  let h = `<div class="card"><button class="row" style="width:100%" data-a="go" data-v="fixed"><b>🧾 Chi phí cố định</b>${waiting ? `<span class="pill g">⏳ Chờ lương · ${fs.days} ngày</span>` : `<span class="sm"><b class="${fs.paid ? 'inc' : ''}">${short(fs.paid)}</b> / ${short(fs.paid + fs.due)} <span class="mut">· kỳ này</span></span>`}</button>`;
  if (!waiting) h += `<div class="bar thick"><i style="width:${p}%;background:var(--inc)"></i></div>`;
  h += `<div class="fx">${fs.items.map(i => { const cls = waiting ? 'wait' : i.done ? 'ok' : 'need'; const nm = esc(cap1(i.f.name.replace(/^Tiền /i, ''))); const k = i.inst ? ' · kỳ ' + Math.min(i.inst.k + (i.done ? 0 : 1), i.inst.n) + '/' + i.inst.n : ''; return `<button class="${cls}${i.inst ? ' inst' : ''}" data-a="${i.done ? 'go' : 'fixPay'}" data-v="fixed" data-id="${i.f.id}"><div class="e">${i.f.icon}</div><b>${nm}${i.done && !waiting ? ' ✓' : ''}</b>${i.done && !waiting ? short(i.paid) : (i.f.mode === 'var' ? '~' : '') + short(i.est)}${k}</button>`; }).join('')}</div>`;
  h += `<div class="note2"><span>${waiting ? `Kỳ ${dm(fs.cycle.start)} đã trả ${fs.nDone}/${fs.items.length} ✓` : (fs.cycle.bySalary ? 'Kỳ lương ' + dm(fs.cycle.start) : mLabel(curYM())) + ' · đã trả ' + fs.nDone + '/' + fs.items.length}</span><span class="${fs.due ? 'acc' : 'inc'} b">${fs.due ? 'Còn phải trả ' + short(fs.due) : waiting ? 'Kỳ tới cần ~' + short(sum(fs.items, i => i.est)) : 'Đã trả hết ✓'}</span></div></div>`;
  return h;
}
/* ⑩ lương: lần ghi lương gần nhất, và có nên hỏi "lương về chưa" không */
function lastSalary() { let best = null; for (const t of D.txns) if (t.type === 'inc' && t.cat === 'c_luong' && (!best || t.date > best.date)) best = t; return best; }
function salaryDue() {
  const L = lastSalary(), ym = curYM(); if (!L || ymOf(L.date) === ym) return null;
  return new Date().getDate() >= Math.min(+L.date.slice(8), dim(ym)) ? L : null;
}
/* ② nhắc ghi chép (từ 19h) + ⑩ lương về rồi */
function topAlerts() {
  let h = ''; const td = today();
  if (new Date().getHours() >= 19 && !D.txns.some(t => t.date === td)) h += `<div class="alert o"><span class="ai">✍️</span><span><b>Hôm nay chưa ghi khoản nào</b>Bấm 🎤 nói nhanh, hoặc bấm nút 1 chạm bên dưới</span></div>`;
  const L = salaryDue();
  if (L) h += `<div class="alert g"><span class="ai">💼</span><span><b>Lương về chưa? Kỳ trước ${dm(L.date)}</b><button class="chip on" style="margin-top:6px" data-a="salaryNow">✓ Lương về rồi · ${short(L.amt)}</button></span></div>`;
  return h;
}
/* ③ ghi thu 1 chạm */
function incomeRow() {
  const L = lastSalary(), items = [['c_luong', L ? L.amt : 0], ['c_hh', 0], ['c_thuong', 0]];
  return `<div class="sec" style="margin-top:0">💰 Ghi thu 1 chạm</div><div class="one inc3">${items.map(([c, a]) => `<button class="incb" data-a="incTap" data-cat="${c}" data-amt="${a}"><div class="e">${catOf(c).icon}</div><b>${esc(catOf(c).name)}</b>${a ? short(a) : '✎ số tiền'}</button>`).join('')}</div>`;
}
/* ⑪ cảnh báo sớm: danh mục đã dùng ≥50% và theo tốc độ này sẽ hết trước cuối tháng */
function earlyWarn() {
  const ym = curYM(), bi = budgetInfo(ym), B = budgetFor(ym), out = [];
  for (const [c, b] of Object.entries(B.cats)) {
    const sp = bi.byC[c] || 0; if (!b || !bi.day || sp < b * 0.5 || sp >= b) continue;
    const d = Math.ceil(b / (sp / bi.day)); if (d < bi.days) out.push({ c, b, sp, d });
  }
  return out.sort((x, y) => x.d - y.d).slice(0, 2).map(x => `<button class="alert r" data-a="go" data-v="budget"><span class="ai">${catOf(x.c).icon}</span><span><b>${esc(catOf(x.c).name)} đang chi nhanh</b>Đã ${short(x.sp)} / ${short(x.b)} · với tốc độ này sẽ hết vào <span class="b">ngày ${x.d}</span></span></button>`).join('');
}
function homeAlerts() {
  let h = earlyWarn();
  const py = String(+today().slice(0, 4) - 1);
  if (today().slice(5, 7) === '01' && D.txns.some(t => t.date.startsWith(py))) h += `<button class="alert g" data-a="go" data-v="yearSum" data-id="${py}"><span class="ai">🎊</span><span><b>Tổng kết năm ${py} đã sẵn sàng</b>Xem cả năm bạn thu, chi và tiết kiệm được bao nhiêu</span></button>`;
  { const fs = fixedStatus(); if (fs.items.length && fs.cycle.bySalary && fs.days <= 3 && fs.due > 0) h += `<button class="alert g" data-a="go" data-v="fixed"><span class="ai">💼</span><span><b>Lương đã về · còn ${fs.items.filter(i => !i.done).length} khoản cố định cần trả</b>Tổng ${short(fs.due)} · bấm từng khoản để ghi</span></button>`; }
  const prev = addMonths(curYM(), -1);
  if (D.settings.lastSummary === prev && D.settings.summarySeen !== prev) h += `<button class="alert g" data-a="go" data-v="summary" data-ym="${prev}"><span class="ai">🎉</span><span><b>Tổng kết ${mLabel(prev)}</b>Xem tháng vừa rồi bạn chi tiêu thế nào</span></button>`;
  if (D.txns.length >= 5) {
    const lb = D.settings.lastBackup, n = lb ? daysBetween(lb, today()) : null;
    if (n === null || n >= 7) h += `<button class="alert o" data-a="go" data-v="backup"><span class="ai">💾</span><span><b>${n === null ? 'Chưa sao lưu lần nào' : n + ' ngày chưa sao lưu'}</b>Lưu dữ liệu vào iCloud để không bị mất</span></button>`;
  }
  const stale = [];
  for (const k of ['stocks', 'gold']) for (const p of Object.values(positions(k))) if (p.qty > 0 && (!p.pdate || daysBetween(p.pdate, today()) >= 7)) stale.push(p.key);
  if (stale.length) h += `<button class="alert o" data-a="go" data-v="prices"><span class="ai">⏰</span><span><b>Giá cũ hơn 7 ngày</b>${esc(stale.slice(0, 4).join(', '))}${stale.length > 4 ? '…' : ''} · bấm để cập nhật</span></button>`;
  for (const d of D.debts) {
    const left = debtLeft(d);
    if (left > 0 && d.due) { const n = daysBetween(today(), d.due); if (n <= 7) h += `<button class="alert r" data-a="go" data-v="debt" data-id="${d.id}"><span class="ai">${d.kind === 'lend' ? '🤝' : '📕'}</span><span><b>${d.kind === 'lend' ? esc(d.person) + ' nợ bạn' : 'Bạn nợ ' + esc(d.person)} ${short(left)}</b>${n < 0 ? 'Quá hạn ' + (-n) + ' ngày' : n === 0 ? 'Đến hạn hôm nay' : 'Còn ' + n + ' ngày đến hạn'}</span></button>`; }
  }
  return h;
}

/* ---------- ④ GIAO DỊCH ---------- */
V.txns = () => {
  const ym = S.m, f = S.txF;
  let h = monthNav(ym, 'shiftM');
  h += `<div class="quick" style="border-width:1px;padding:4px 6px 4px 12px"><span>🔍</span><input id="txq" type="search" placeholder="Tìm: phở, anh A, pickleball…" value="${esc(f.q)}" data-in="txq" autocomplete="off"></div>`;
  h += `<div class="chips nowrap mb">${chips([{ v: 'all', l: 'Tất cả' }, { v: 'exp', l: 'Chi' }, { v: 'inc', l: 'Thu' }, { v: 'tr', l: 'Chuyển ví' }, { v: 'inv', l: 'Đầu tư' }], 'txType', f.type)}
   <button class="chip ${f.cat ? 'on' : ''}" data-a="txCat">${f.cat ? catOf(f.cat).icon + ' ' + esc(catOf(f.cat).name) + ' ✕' : 'Danh mục ▾'}</button>
   <button class="chip ${f.wallet ? 'on' : ''}" data-a="txWal">${f.wallet ? walOf(f.wallet).icon + ' ' + walOf(f.wallet).name : 'Ví ▾'}</button></div>`;
  if (S.bulk) {
    const n = S.bulk.ids.length, last = n && D.txns.find(t => t.id === S.bulk.ids[n - 1]);
    h = monthNav(ym, 'shiftM');
    if (last) h += `<button class="alert g" data-a="bulkSame"><span class="ai">☑️</span><span><b>Chọn tất cả giống thế này</b>${catOf(last.cat).icon} ${esc(last.note || catOf(last.cat).name)} trong ${mLabel(ym)}</span></button>`;
    else h += `<div class="alert o"><span class="ai">👆</span><span><b>Bấm vào các khoản muốn sửa</b>Rồi chọn Danh mục, Dự định, Ví hoặc Xoá ở dưới</span></div>`;
    h += `<div id="txl">${txListHTML()}</div><div style="height:90px"></div>`;
    h += `<div class="bulkbar"><button data-a="bulkCat"><div>🗂</div>Danh mục</button><button data-a="bulkPlan"><div>🎯</div>Dự định</button><button data-a="bulkWal"><div>💳</div>Ví</button><button class="dz" data-a="bulkDel"><div>🗑</div>Xoá</button></div>`;
    return { top: `<div class="top small"><button class="lnk" data-a="bulkEnd">Xong</button><h1>Đã chọn ${n}</h1><button class="lnk r" data-a="bulkAll">Tất cả</button></div>`, html: h, tab: false };
  }
  h += `<div id="txl">${txListHTML()}</div>`;
  h += `<div class="xs mut center" style="margin:10px 0">Mẹo: bấm giữ một khoản để ghi lại, chọn nhiều hoặc xoá</div>`;
  return { top: topBig('Giao dịch', '', gear), html: h };
};
function txListHTML() {
  const [a, b] = monthRange(S.m), f = S.txF, q = normWords(f.q);
  let list = txIn(a, b);
  if (f.type === 'exp' || f.type === 'inc' || f.type === 'tr') list = list.filter(t => t.type === f.type);
  if (f.type === 'inv') list = list.filter(t => t.link);
  if (f.cat) list = list.filter(t => t.cat === f.cat);
  if (f.wallet) list = list.filter(t => t.wallet === f.wallet || t.to === f.wallet);
  if (q) list = list.filter(t => normWords([catOf(t.cat).name, t.note, t.person, t.plan && planOf(t.plan)?.name].join(' ')).includes(q));
  let all = list.slice();
  if ((f.type === 'all' || f.type === 'inv') && !f.cat && !q) {
    for (const k of ['stocks', 'gold']) for (const x of D[k].trades) if (x.date >= a && x.date <= b && !x.init && (!f.wallet || x.wallet === f.wallet)) all.push({ ...x, _k: k });
  }
  if (S.bulk) all = list.slice();
  all.sort((x, y) => y.date.localeCompare(x.date) || (y.ts || 0) - (x.ts || 0));
  S.txVisible = all.filter(t => !t._k && !t.link).map(t => t.id);
  const s = sums(list);
  return `<div class="grid3 mb">${kpi('Thu', short(s.inc), 'k-inc')}${kpi('Chi', short(s.exp), 'k-exp')}${kpi('Còn lại', short(s.net), 'k-net')}</div>` + groupedList(all);
}

/* ---------- ⑤⑥ THỐNG KÊ ---------- */
function periodRange(per, ref) {
  if (per === 'week') { const a = weekStart(ref); return [a, addDays(a, 6)]; }
  if (per === 'month') return monthRange(ymOf(ref));
  const y = ref.slice(0, 4); return [y + '-01-01', y + '-12-31'];
}
function periodLabel(per, ref) {
  const [a, b] = periodRange(per, ref);
  if (per === 'week') return 'Tuần ' + dm(a) + ' – ' + dm(b);
  if (per === 'month') return mLabel(ymOf(ref));
  return 'Năm ' + ref.slice(0, 4);
}
function shiftRef(per, ref, k) {
  if (per === 'week') return addDays(ref, 7 * k);
  if (per === 'month') return addMonths(ymOf(ref), k) + '-01';
  return (+ref.slice(0, 4) + k) + '-01-01';
}
/* kỳ trước, cắt theo số ngày đã trôi qua nếu đang là kỳ hiện tại */
function prevRange(per, ref) {
  const [a, b] = periodRange(per, ref), t = today();
  const [pa, pb] = periodRange(per, shiftRef(per, ref, -1));
  if (t >= a && t <= b) { const n = daysBetween(a, t); return [pa, addDays(pa, n) < pb ? addDays(pa, n) : pb]; }
  return [pa, pb];
}
V.stats = () => {
  const st = S.st, [a, b] = periodRange(st.per, st.ref), [pa, pb] = prevRange(st.per, st.ref);
  const list = txIn(a, b), prev = txIn(pa, pb);
  const s = sums(list), ps = sums(prev);
  const ty = st.type, tot = ty === 'exp' ? s.exp : s.inc, ptot = ty === 'exp' ? ps.exp : ps.inc;
  const bc = byCat(list, ty), pbc = byCat(prev, ty);
  const rows = Object.entries(bc).sort((x, y) => y[1] - x[1]);
  const isMonth = st.per === 'month', ym = ymOf(st.ref);
  let h = `<div class="seg">${[['week', 'Tuần'], ['month', 'Tháng'], ['year', 'Năm']].map(([v, l]) => `<button class="${st.per === v ? 'on' : ''}" data-a="stPer" data-v="${v}">${l}</button>`).join('')}</div>`;
  h += `<div class="mnav"><button data-a="stShift" data-k="-1">‹</button><b>${periodLabel(st.per, st.ref)}</b><button data-a="stShift" data-k="1" ${b >= today() ? 'style="opacity:.25"' : ''}>›</button></div>`;
  h += `<div class="grid3 mb">${kpi('Thu', short(s.inc), 'k-inc', chg(s.inc, ps.inc, true))}${kpi('Chi tiêu', short(s.exp), 'k-exp', chg(s.exp, ps.exp))}${kpi('Chênh lệch', short(s.net), 'k-net', s.inc ? 'tiết kiệm ' + pct0(pct(s.net, s.inc)) : '')}</div>`;
  if (isMonth) h += cashFlowCard(ym);
  h += `<div class="card"><div class="seg ${ty}">${[['exp', 'Chi tiêu'], ['inc', 'Thu nhập']].map(([v, l]) => `<button class="${ty === v ? 'on' : ''}" data-a="stType" data-v="${v}">${l}</button>`).join('')}</div>`;
  if (rows.length) {
    h += `<div class="donutw">${donut(rows.map(([c, v]) => ({ v, color: catOf(c).color })))}<div class="c"><div><div class="xs mut">Tổng ${ty === 'exp' ? 'chi' : 'thu'}</div><div class="mid">${short(tot)}</div><div class="xs">${chg(tot, ptot, ty === 'inc')}</div></div></div></div>`;
    const bud = isMonth && ty === 'exp' ? budgetFor(ym).cats : {};
    h += rows.map(([c, v]) => {
      const cc = catOf(c), p = pct(v, tot), pv = pbc[c] || 0, bv = bud[c] || 0, bp = pct(v, bv);
      return `<button class="tx" data-a="search" data-q="${esc(cc.name)}" data-a2="${a}" data-b2="${b}">${emBox(cc)}<div class="t"><div class="row"><b style="flex:1">${esc(cc.name)} <span class="mut" style="font-weight:500;font-size:12.5px">${pct0(p)}</span></b><span class="b">${money(v)}</span></div><div class="row xs"><span class="mut">${bv ? 'Ngân sách ' + short(bv) : ''}</span>${pv ? chg(v, pv, ty === 'inc') : '<span class="mut">mới</span>'}</div>${bv ? `<div class="bar"><i style="width:${clamp(bp, 0, 100)}%;background:${barColor(bp)}"></i></div>` : `<div class="bar"><i style="width:${p}%;background:${cc.color}"></i></div>`}</div></button>`;
    }).join('');
  } else h += empty('📊', 'Chưa có dữ liệu trong kỳ này');
  h += `</div>`;
  h += `<div class="tiles">${tile({ icon: '📅', label: 'Lịch chi tiêu', val: 'Xem', tone: 'orange', act: `data-a="go" data-v="cal" data-ym="${ym}"` })}${tile({ icon: '🎉', label: 'Tổng kết tháng', val: mShort(isMonth && ym < curYM() ? ym : addMonths(curYM(), -1)), tone: 'green', act: `data-a="go" data-v="summary" data-ym="${isMonth && ym < curYM() ? ym : addMonths(curYM(), -1)}"` })}${tile({ icon: '🔍', label: 'Tra cứu', val: 'Tìm', tone: 'blue', act: 'data-a="search" data-q=""' })}</div>`;
  // xu hướng
  if (st.per === 'month') {
    const r6 = []; for (let i = 5; i >= 0; i--) { const m = addMonths(ym, -i); const x = sums(txIn(...monthRange(m))); r6.push({ label: mShort(m), a: x.inc, b: x.exp, on: i === 0 }); }
    h += `<div class="card"><div class="row sm"><b>📈 Thu / Chi 6 tháng</b><span class="xs"><span class="inc">■</span> Thu <span class="exp">■</span> Chi</span></div>${bars2(r6)}</div>`;
    const days = dim(ym), cur = ym === curYM(), td = new Date().getDate();
    const vals = []; for (let i = 1; i <= days; i++) { const ds = ym + '-' + pad(i); vals.push(cur && i > td ? null : sum(list.filter(t => t.type === 'exp' && t.date === ds), t => t.amt)); }
    const lim = budgetFor(ym).total ? budgetFor(ym).total / days : 0;
    const el = cur ? td : days;
    h += `<div class="card"><div class="row sm"><b>📆 Chi theo ngày</b><span class="xs mut">TB ${short(s.exp / el)}/ngày${lim ? ' · mức cho phép ' + short(lim) : ''}</span></div>${dailyBars(vals, days, lim, cur ? td - 1 : -1)}</div>`;
    h += `<div class="sec">💡 Nhận xét</div>` + suggestLine(ym) + (tiles(insights(ym)) || empty('💡', 'Cần thêm dữ liệu để có nhận xét'));
  } else if (st.per === 'year') {
    const y = st.ref.slice(0, 4), r = [];
    h += `<button class="alert g" data-a="go" data-v="yearSum" data-id="${y}"><span class="ai">🎊</span><span><b>Tổng kết năm ${y}</b>Thu, chi, tiết kiệm, tháng chi nhiều nhất, danh mục lớn nhất…</span></button>`;
    for (let i = 1; i <= 12; i++) { const m = y + '-' + pad(i); const x = sums(txIn(...monthRange(m))); r.push({ label: String(i), a: x.inc, b: x.exp, on: m === curYM() }); }
    h += `<div class="card"><div class="row sm"><b>📈 Thu / Chi từng tháng</b><span class="xs"><span class="inc">■</span> Thu <span class="exp">■</span> Chi</span></div>${bars2(r)}</div>`;
  } else {
    const r = []; for (let i = 7; i >= 0; i--) { const ws = addDays(weekStart(st.ref), -7 * i); const x = sums(txIn(ws, addDays(ws, 6))); r.push({ label: dm(ws), v: ty === 'exp' ? x.exp : x.inc, on: i === 0 }); }
    h += `<div class="card"><div class="row sm"><b>📈 8 tuần gần nhất</b></div>${bars1(r)}</div>`;
    const wd = []; for (let i = 0; i < 7; i++) { const ds = addDays(a, i); wd.push({ label: WD[parseD(ds).getDay()], v: sum(list.filter(t => t.type === ty && t.date === ds), t => t.amt) }); }
    h += `<div class="card"><div class="row sm"><b>📆 Từng ngày trong tuần</b></div>${bars1(wd)}</div>`;
  }
  const top = list.filter(t => t.type === ty).sort((x, y) => y.amt - x.amt).slice(0, 5);
  if (top.length) h += `<div class="sec">🔝 Top 5 khoản ${ty === 'exp' ? 'chi' : 'thu'} lớn</div><div class="card">${rankBars(top.map(t => ({ icon: catOf(t.cat).icon, label: t.note || catOf(t.cat).name, v: t.amt, act: `data-a="editTx" data-id="${t.id}"` })), { amtCls: ty === 'exp' ? 'exp' : 'inc', cls: ty === 'inc' ? 'o' : '' })}</div>`;
  return { top: topBig('Thống kê', '', gear), html: h };
};
function cashFlowCard(ym) {
  const c = cashMonth(ym), r = (l, v, cls, sign) => `<div class="fld"><span>${l}</span><b class="${cls}">${sign}${money(Math.abs(v))}</b></div>`;
  return `<div class="card"><div class="row sm" style="margin-bottom:4px"><b>💵 Dòng tiền ${mLabel(ym)}</b><span class="xs mut">chỉ tính tiền mặt + CK</span></div>
   ${r('Có đầu tháng', c.open, '', '')}${r('＋ Thu', c.inc, 'inc', '+')}${r('－ Chi tiêu', c.exp, 'exp', '−')}${c.inv ? r(c.inv > 0 ? '－ Mua tài sản (vàng, CK)' : '＋ Bán tài sản (vàng, CK)', c.inv, c.inv > 0 ? 'exp' : 'inc', c.inv > 0 ? '−' : '+') : ''}${c.other ? r(c.other > 0 ? '＋ Vay / được trả nợ' : '－ Trả nợ / cho vay', c.other, c.other > 0 ? 'inc' : 'exp', c.other > 0 ? '+' : '−') : ''}
   <div class="fld" style="border-top:2px solid var(--line)"><span><b style="color:var(--text)">= ${c.cur ? 'Hiện có' : 'Còn cuối tháng'}</b></span><b class="mid">${money(c.close)}</b></div>
   <div class="xs ${c.inc - c.exp >= 0 ? 'inc' : 'exp'} b" style="text-align:right">${c.inc - c.exp >= 0 ? 'Dư' : 'Âm'} ${money(Math.abs(c.inc - c.exp))} (thu − chi tiêu)</div></div>`;
}
/* một dòng đề xuất so với tháng trước */
function suggestLine(ym) {
  const pm = addMonths(ym, -1), [a, b] = monthRange(ym), [pa, pb] = monthRange(pm);
  const bc = byCat(txIn(a, b)), pbc = byCat(txIn(pa, pb));
  if (!Object.keys(pbc).length) return '';
  const up = Object.keys(bc).filter(c => pbc[c] && bc[c] - pbc[c] >= 50000 && (bc[c] - pbc[c]) / pbc[c] >= .1).sort((x, y) => (bc[y] - pbc[y]) - (bc[x] - pbc[x])).slice(0, 3);
  const se = sum(Object.values(bc)), pe = sum(Object.values(pbc));
  let t;
  if (up.length) t = `📌 So với ${mShort(pm)}: ${up.map(c => `<b>${esc(catOf(c).name)}</b> tăng ${pct0((bc[c] - pbc[c]) / pbc[c] * 100)} (+${short(bc[c] - pbc[c])})`).join(', ')}. Thử giảm bớt các khoản này nhé.`;
  else if (pe && se < pe) t = `👏 Chi tiêu giảm ${pct0((pe - se) / pe * 100)} so với ${mShort(pm)}. Giữ phong độ nhé!`;
  else return '';
  return `<div class="alert o txt" style="display:block;line-height:1.5">${t}</div>`;
}
function insights(ym) {
  const [a, b] = monthRange(ym), [pa, pb] = monthRange(addMonths(ym, -1));
  const list = txIn(a, b), prev = txIn(pa, pb);
  const s = sums(list), bc = byCat(list), pbc = byCat(prev);
  const out = [];
  const ch = Object.keys({ ...bc, ...pbc }).map(c => ({ c, v: bc[c] || 0, p: pbc[c] || 0 })).filter(x => x.p > 0 && x.v > 0).map(x => ({ ...x, d: (x.v - x.p) / x.p * 100 }));
  const up = ch.filter(x => x.d >= 10).sort((x, y) => (y.v - y.p) - (x.v - x.p))[0];
  const dn = ch.filter(x => x.d <= -10).sort((x, y) => (x.v - x.p) - (y.v - y.p))[0];
  if (up) out.push({ icon: catOf(up.c).icon, label: esc(catOf(up.c).name), val: '▲ ' + pct0(up.d), cls: 'exp', sub: '+' + short(up.v - up.p) + ' so ' + mShort(addMonths(ym, -1)), tone: 'red', act: `data-a="search" data-q="${esc(catOf(up.c).name)}"` });
  if (dn) out.push({ icon: catOf(dn.c).icon, label: esc(catOf(dn.c).name), val: '▼ ' + pct0(-dn.d), cls: 'inc', sub: 'tiết kiệm hơn 👏', tone: 'green' });
  if (s.inc > 0) { const r = pct(s.inc - s.exp, s.inc); out.push({ icon: r >= 0 ? '🐷' : '😟', label: 'Tỷ lệ tiết kiệm', val: pct0(r), cls: r >= 0 ? 'inc' : 'exp', sub: short(s.inc - s.exp), tone: r >= 20 ? 'green' : r >= 0 ? 'yellow' : 'red' }); }
  const exp = list.filter(t => t.type === 'exp');
  if (exp.length >= 5) {
    const wdS = [0, 0, 0, 0, 0, 0, 0], wdN = [0, 0, 0, 0, 0, 0, 0];
    const last = ym === curYM() ? today() : b;
    for (let d = a; d <= last; d = addDays(d, 1)) wdN[parseD(d).getDay()]++;
    for (const t of exp) wdS[parseD(t.date).getDay()] += t.amt;
    let bi = 0, bv = -1; for (let i = 0; i < 7; i++) { const avg = wdN[i] ? wdS[i] / wdN[i] : 0; if (avg > bv) { bv = avg; bi = i; } }
    out.push({ icon: '📅', label: 'Chi nhiều nhất', val: WDF[bi], sub: 'TB ' + short(bv) + '/ngày', tone: 'orange' });
  }
  const topC = Object.entries(bc).sort((x, y) => y[1] - x[1])[0];
  if (topC && s.exp) out.push({ icon: '🏆', label: 'Danh mục lớn nhất', val: esc(catOf(topC[0]).name), sub: pct0(pct(topC[1], s.exp)) + ' tổng chi', tone: 'purple' });
  const cf = exp.filter(t => t.cat === 'c_cafe');
  if (cf.length >= 3 && !out.some(o => o.icon === '☕')) out.push({ icon: '☕', label: 'Cà phê', val: cf.length + ' lần', sub: 'TB ' + short(sum(cf, t => t.amt) / cf.length) + '/lần', tone: 'brown' });
  const fx = fixedSpentIn(a, b);
  if (fx > 0 && s.exp) out.push({ icon: '🧾', label: 'Chi cố định', val: short(fx), sub: pct0(pct(fx, s.exp)) + ' tổng chi', tone: 'orange', act: 'data-a="go" data-v="fixed"' });
  const rc = sum(exp.filter(t => t.rid), t => t.amt);
  if (rc > 0) out.push({ icon: '🔁', label: 'Định kỳ', val: short(rc), sub: pct0(pct(rc, s.exp)) + ' tổng chi', tone: 'blue' });
  const last = ym === curYM() ? today() : b; let nz = 0;
  for (let d = a; d <= last; d = addDays(d, 1)) if (!exp.some(t => t.date === d)) nz++;
  if (exp.length && nz > 0) out.push({ icon: '🧘', label: 'Ngày không chi', val: nz + ' ngày', sub: 'giỏi lắm 👏', tone: 'green' });
  const ly = lastYearTile(ym); if (ly) out.splice(Math.min(2, out.length), 0, ly);
  return out.slice(0, 6);
}

/* ---------- ⑦ TÀI SẢN ---------- */
V.assets = () => {
  const nw = netWorth();
  let h = cashCard(nw, 'wTransfer', '', true);
  const row = (icon, bg, name, sub, val, act) => `<button class="tx" ${act}><div class="em" style="background:${bg}">${icon}</div><div class="t"><b>${name}</b><small>${sub}</small></div><div class="a">${short(val)}</div><span class="chev">›</span></button>`;
  h += `<div class="card list">
   ${row('📈', '#e1f3e8', 'Cổ phiếu', nw.sp.filter(p => p.qty > 0).length + ' mã · ' + `<span class="${nw.stPL >= 0 ? 'inc' : 'exp'}">${nw.stPL >= 0 ? 'lãi' : 'lỗ'} ${shortS(nw.stPL)}</span>`, nw.st, 'data-a="go" data-v="stocks"')}
   ${row('🪙', '#fcf3d8', 'Vàng', trimNum(sum(nw.gp, p => p.qty)) + ' chỉ · ' + `<span class="${nw.gdPL >= 0 ? 'inc' : 'exp'}">${nw.gdPL >= 0 ? 'lãi' : 'lỗ'} ${shortS(nw.gdPL)}</span>`, nw.gd, 'data-a="go" data-v="gold"')}
  </div>`;
  const bor = D.debts.filter(d => d.kind === 'borrow' && !debtDone(d));
  const once = sum(bor.filter(d => !isInst(d)), debtLeft), inst = sum(bor.filter(isInst), debtLeft);
  const lend = D.debts.filter(d => d.kind === 'lend' && debtLeft(d) > 0);
  h += `<div class="grid2 mb"><button class="kpi k-exp" style="text-align:left" data-a="goDebts" data-v="borrow"><div class="k">📕 Mình nợ</div><b>${money(nw.pay)}</b><div class="d mut">${bor.length ? 'trả thẳng ' + short(once) + ' · góp ' + short(inst) : 'không nợ'}</div></button><button class="kpi k-inc" style="text-align:left" data-a="goDebts" data-v="lend"><div class="k">🤝 Người ta nợ mình</div><b>${money(nw.recv)}</b><div class="d mut">${lend.length} người</div></button></div>`;
  h += `<div class="tiles">${tile({ icon: '🏷', label: 'Cập nhật giá', val: 'CK · Vàng', tone: 'orange', act: 'data-a="go" data-v="prices"' })}${tile({ icon: '🐷', label: 'Mục tiêu', val: String(D.goals.length), tone: 'green', act: 'data-a="go" data-v="goals"' })}${tile({ icon: '🤝', label: 'Sổ vay nợ', val: D.debts.filter(d => !debtDone(d)).length + ' khoản', tone: 'purple', act: 'data-a="go" data-v="debts"' })}</div>`;
  h += `<div class="grid2"><button class="btn ghost sm" data-a="wTransfer">⇄ Chuyển ví</button><button class="btn ghost sm" data-a="adjOpen">⚖️ Điều chỉnh số dư</button></div>`;
  return { top: topBig('Tài sản', '', gear), html: h };
};

/* ---------- ⑫ MENU THÊM ---------- */
V.more = () => {
  const bi = budgetInfo(curYM());
  const it = (icon, bg, name, sub, act) => `<button class="tx" ${act}><div class="em" style="background:${bg}">${icon}</div><div class="t"><b>${name}</b><small>${sub}</small></div><span class="chev">›</span></button>`;
  const lb = D.settings.lastBackup;
  let h = `<div class="sec">Kế hoạch</div><div class="card list menu">
   ${it('💰', '#fcf3d8', 'Ngân sách', bi.total ? pct0(bi.pct) + ' tháng này' : 'Chưa đặt', 'data-a="go" data-v="budget"')}
   ${it('🎯', '#e8f1e3', 'Dự định', D.plans.filter(planActive).length + ' đang chạy', 'data-a="go" data-v="plans"')}
   ${it('🧾', '#e8f1e3', 'Chi phí cố định', D.fixed.length ? (fixedStatus().due ? 'Còn phải trả ' + short(fixedStatus().due) : 'Kỳ này đã trả hết ✓') : 'Nhà, điện, nước, wifi…', 'data-a="go" data-v="fixed"')}
   ${it('🔁', '#e6f1f9', 'Giao dịch định kỳ', D.recur.filter(r => r.active).length + ' khoản đang chạy', 'data-a="go" data-v="recur"')}
   ${it('🐷', '#e1f3e8', 'Mục tiêu tiết kiệm', D.goals.length + ' mục tiêu', 'data-a="go" data-v="goals"')}
   ${it('🤝', '#efeaf7', 'Sổ vay nợ', D.debts.filter(d => !debtDone(d)).length + ' khoản chưa xong', 'data-a="go" data-v="debts"')}
  </div><div class="sec">Thiết lập</div><div class="card list menu">
   ${it('⚡', '#e8f1e3', 'Nút 1 chạm & mẫu nhanh', D.tpl.length + ' mẫu', 'data-a="go" data-v="tpls"')}
   ${it('🗂', '#f1f6ef', 'Danh mục', catsOf('exp').length + ' chi · ' + catsOf('inc').length + ' thu', 'data-a="go" data-v="cats"')}
   ${it('💳', '#e6f1f9', 'Tiền lúc bắt đầu & điều chỉnh', 'Khớp tiền trong app với tiền thật', 'data-a="go" data-v="walletInit"')}
   ${it('📈', '#e1f3e8', 'Phí & thuế đầu tư', 'Phí ' + trimNum(D.settings.fee) + '% · Thuế bán ' + trimNum(D.settings.tax) + '%', 'data-a="go" data-v="settings"')}
  </div><div class="sec">Dữ liệu</div><div class="card list menu">
   ${it('🗑', '#fcebeb', 'Thùng rác', D.trash.length ? D.trash.length + ' khoản · tự xoá sau ' + TRASH_DAYS + ' ngày' : 'Trống', 'data-a="go" data-v="trash"')}
   ${it('💾', '#e1f3e8', 'Sao lưu & khôi phục', lb ? 'Lần cuối ' + dmy(lb) : 'Chưa sao lưu', 'data-a="go" data-v="backup"')}
   ${it('📲', '#e8f1e3', 'Cài P MONEY lên màn hình chính', 'Hướng dẫn', 'data-a="go" data-v="install"')}
   ${it('⚙️', '#edf3eb', 'Cài đặt khác', 'Xoá dữ liệu, giới thiệu', 'data-a="go" data-v="settings"')}
  </div>`;
  return { top: topSm('Thêm'), html: h, tab: false };
};

/* ---------- ⑭ THÙNG RÁC ---------- */
V.trash = () => {
  const L = D.trash.slice().sort((a, b) => b.at.localeCompare(a.at));
  let h = `<div class="alert o"><span class="ai">🗑</span><span><b>Khoản đã xoá được giữ ${TRASH_DAYS} ngày</b>Không tính vào thống kê. Bấm ↺ để lấy lại.</span></div>`;
  if (!L.length) h += empty('✨', 'Thùng rác trống');
  else {
    h += `<div class="card list">${L.map(x => { const t = x.t, c = t.type === 'tr' ? { icon: '⇄', name: 'Chuyển ví', color: '#7fb0d6' } : catOf(t.cat), left = TRASH_DAYS - daysBetween(x.at, today()); return `<div class="tx">${emBox(c)}<div class="t"><b>${esc(c.name)}</b><small>${[t.note && esc(t.note), dm(t.date), 'xoá ' + dm(x.at), 'còn ' + left + ' ngày'].filter(Boolean).join(' · ')}</small></div><div style="text-align:right">${amtPill(t)}<div><button class="del" style="color:var(--accent)" data-a="trashRestore" data-id="${t.id}">↺ Lấy lại</button></div></div></div>`; }).join('')}</div>`;
    h += `<button class="btn ghost" data-a="trashRestoreAll">↺ Lấy lại tất cả</button><button class="btn danger sm" data-a="trashEmpty">Xoá hẳn tất cả</button>`;
  }
  return { top: topSm('Thùng rác'), html: h, tab: false };
};
