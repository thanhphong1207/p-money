'use strict';
/* ---------- ⑧ CỔ PHIẾU ---------- */
V.stocks = () => {
  const P = Object.values(positions('stocks')), open = P.filter(p => p.qty > 0).sort((a, b) => b.value - a.value), closed = P.filter(p => p.qty <= 0);
  const y = today().slice(0, 4);
  const val = sum(open, p => p.value), cost = sum(open, p => p.cost), pl = val - cost;
  const rz = sum(P.flatMap(p => p.rz).filter(r => r.date.startsWith(y)), r => r.amt);
  const dv = sum(D.stocks.trades.filter(x => x.side === 'divc' && x.date.startsWith(y)), x => x.amt);
  let h = `<div class="card"><div class="row"><div><div class="mut sm">Giá trị hiện tại</div><div class="mid">${vnd(val)}</div></div><div style="text-align:right"><div class="mut sm">Lãi/lỗ tạm tính</div><div class="mid ${pl >= 0 ? 'inc' : 'exp'}">${signed(pl)}</div><div class="xs ${pl >= 0 ? 'inc' : 'exp'}">${pctS(pct(pl, cost))}</div></div></div></div>`;
  h += tiles([{ icon: '💵', label: 'Tổng vốn', val: short(cost), tone: 'orange' }, { icon: '✅', label: 'Lãi đã chốt ' + y, val: shortS(rz), cls: rz >= 0 ? 'inc' : 'exp', tone: rz >= 0 ? 'green' : 'red' }, { icon: '🎁', label: 'Cổ tức ' + y, val: shortS(dv), cls: 'inc', tone: 'green' }]);
  if (open.length > 1) h += `<div class="card"><div class="donutw" style="width:150px;height:150px">${donut(open.map((p, i) => ({ v: p.value, color: COLORS[(i * 3) % COLORS.length] })), 150)}<div class="c"><div><div class="xs mut">${open.length} mã</div><div class="b">${short(val)}</div></div></div></div><div class="chips" style="justify-content:center">${open.map((p, i) => `<span class="chip" style="border-left:6px solid ${COLORS[(i * 3) % COLORS.length]}">${esc(p.key)} ${pct0(pct(p.value, val))}</span>`).join('')}</div></div>`;
  h += `<div class="sec">Đang giữ <button data-a="go" data-v="prices">🏷 Cập nhật giá</button></div>`;
  h += open.length ? `<div class="card list">${open.map(p => `<button class="tx" data-a="go" data-v="stock" data-id="${esc(p.key)}"><div class="em" style="background:${p.pl >= 0 ? '#e1f3e8' : '#fcebeb'};font-size:11.5px;font-weight:800">${esc(p.key)}</div><div class="t"><b>${esc(p.key)} · ${money(p.qty)} cp</b><small>Vốn ${money(p.avg)} → Giá ${money(p.price)}${p.pdate ? ' · ' + dm(p.pdate) : ''}</small></div><div class="a">${short(p.value)}<div><span class="pill ${p.pl >= 0 ? '' : 'r'}">${p.pl >= 0 ? '+' : ''}${pctS(p.plPct)}</span></div></div></button>`).join('')}</div>` : empty('📈', 'Chưa có cổ phiếu nào');
  if (closed.length) h += `<div class="sec">Đã bán hết</div><div class="card list">${closed.map(p => `<button class="tx" data-a="go" data-v="stock" data-id="${esc(p.key)}"><div class="em" style="background:#edf3eb;font-size:11.5px;font-weight:800">${esc(p.key)}</div><div class="t"><b>${esc(p.key)}</b><small>${p.n} giao dịch</small></div><b class="${p.realized >= 0 ? 'inc' : 'exp'}">${shortS(p.realized)}</b></button>`).join('')}</div>`;
  h += `<button class="btn" data-a="stockNew">＋ Mua / Bán / Cổ tức</button>`;
  return { top: topSm('Cổ phiếu', { right: { a: 'stockNew', label: '＋' } }), html: h, tab: false };
};
V.stock = p => {
  const P = positions('stocks')[p.id]; if (!P) return V.stocks();
  let h = `<div class="card"><div class="row"><div><div class="mut sm">${esc(P.key)} · ${money(P.qty)} cp</div><div class="mid">${vnd(P.value)}</div></div><div style="text-align:right"><div class="mid ${P.pl >= 0 ? 'inc' : 'exp'}">${signed(P.pl)}</div><div class="xs ${P.pl >= 0 ? 'inc' : 'exp'}">${pctS(P.plPct)}</div></div></div></div>`;
  h += tiles([{ icon: '💵', label: 'Giá vốn TB', val: money(P.avg), sub: 'đã gồm phí', tone: 'orange' }, { icon: '🏷', label: 'Giá hiện tại', val: money(P.price), sub: P.pdate ? 'cập nhật ' + dm(P.pdate) : 'chưa có', tone: 'blue', act: 'data-a="go" data-v="prices"' }, { icon: '✅', label: 'Lãi đã chốt', val: shortS(P.realized), cls: P.realized >= 0 ? 'inc' : 'exp', sub: P.div ? 'cổ tức ' + short(P.div) : '', tone: 'green' }]);
  h += plCard('stocks', P.key);
  const pr = (D.stocks.prices[P.key] || []).slice(-12);
  if (pr.length > 1) h += `<div class="card"><div class="sm b">📈 Giá đã cập nhật</div>${lineChart(pr.map(x => ({ label: dm(x.date), v: x.price })))}</div>`;
  h += `<div class="sec">Lịch sử <button data-a="stockNew" data-sym="${esc(P.key)}">＋ Giao dịch</button></div><div class="card list">${[...P.trades].reverse().map(x => tradeRow(x, 'stocks')).join('')}</div>`;
  return { top: topSm(esc(P.key)), html: h, tab: false };
};
function priceStep(p) { return p < 10000 ? 10 : p < 50000 ? 50 : 100; }
V.stockForm = () => {
  const F = S.F, side = F.side;
  const held = Object.values(positions('stocks')).filter(p => p.qty > 0 || p.key === F.sym).map(p => p.key);
  let h = `<div class="seg">${[['buy', 'Mua'], ['sell', 'Bán'], ['div', 'Cổ tức']].map(([v, l]) => `<button class="${(side === v || (v === 'div' && side.startsWith('div'))) ? 'on' : ''}" data-a="sfSide" data-v="${v}">${l}</button>`).join('')}</div>`;
  if (side.startsWith('div')) h += `<div class="wbtn mb"><button class="${side === 'divc' ? 'on' : ''}" data-a="sfSide" data-v="divc">💵 Bằng tiền</button><button class="${side === 'divs' ? 'on' : ''}" data-a="sfSide" data-v="divs">📈 Bằng cổ phiếu</button></div>`;
  h += `<div class="lbl">📈 Mã</div><div class="chips">${held.map(s => `<button class="chip ${F.sym === s ? 'on' : ''}" data-a="sfSym" data-v="${esc(s)}">${esc(s)}</button>`).join('')}${side === 'buy' ? `<button class="chip ghost" data-a="fEdit" data-f="symEdit">＋ Mã mới</button>` : ''}</div>`;
  if (F.symEdit || (!held.length && side === 'buy')) h += `<input class="txtin c" style="margin-top:8px;text-transform:uppercase" placeholder="VD: HAG" value="${esc(F.sym)}" data-in="sfSymIn" maxlength="10" autocapitalize="characters">`;
  if (side === 'sell' && F.sym) { const p = positions('stocks')[F.sym]; h += `<div class="xs mut" style="margin-top:6px">Đang giữ ${money(p ? p.qty + (F.id ? F.origQty : 0) : 0)} cp</div>`; }
  h += `<div class="lbl">📅 Ngày</div>${dateChips('date')}`;
  if (side === 'divc') {
    h += `<div class="lbl">💰 Số tiền cổ tức nhận được</div>` + amtWidget('amt', 'i');
  } else {
    const qs = side === 'sell' && F.sym && positions('stocks')[F.sym] ? [100, 500, 1000, 'all'] : [100, 200, 500, 1000, 2000];
    h += `<div class="lbl">🔢 Số lượng ${side === 'divs' ? 'cổ phiếu được nhận' : ''}</div><div class="stepper"><button data-a="step" data-f="qty" data-k="-100">−</button><input inputmode="numeric" value="${fmtInputNum(F.qty)}" data-num data-in="fNum" data-f="qty" placeholder="0"><button data-a="step" data-f="qty" data-k="100">+</button></div>`;
    h += `<div class="chips" style="margin-top:8px">${qs.map(q => q === 'all' ? `<button class="chip" data-a="sfAll">Bán hết</button>` : `<button class="chip ${F.qty === q ? 'on' : ''}" data-a="fSetN" data-f="qty" data-v="${q}">${money(q)}</button>`).join('')}</div>`;
  }
  if (side === 'buy' || side === 'sell') {
    const lp = F.sym && lastPrice('stocks', F.sym);
    h += `<div class="lbl">💲 Giá mỗi cổ phiếu ${lp ? `<span>(giá gần nhất ${money(lp.price)})</span>` : ''}</div><div class="stepper"><button data-a="step" data-f="price" data-k="-1">−</button><input inputmode="numeric" value="${fmtInputNum(F.price)}" data-num data-in="fNum" data-f="price" placeholder="0"><button data-a="step" data-f="price" data-k="1">+</button></div>`;
  }
  if (side !== 'divs') h += `<div class="lbl">💳 ${side === 'buy' ? 'Nguồn tiền' : 'Tiền về ví'}</div><div class="wbtn">${D.wallets.map(w => `<button class="${F.wallet === w.id ? 'on' : ''}" data-a="fSet" data-f="wallet" data-v="${w.id}">${w.icon} ${w.name}</button>`).join('')}</div>`;
  if (side === 'buy' || side === 'sell') h += `<div id="sffee">${sfFeeHTML()}</div><div id="sftot">${sfTotHTML()}</div>`;
  h += `<button class="btn" data-a="sfSave">Lưu giao dịch</button>`;
  if (F.id) h += `<button class="btn danger sm" data-a="tradeDel">🗑 Xoá giao dịch này</button>`;
  return { top: topSm(F.id ? 'Sửa giao dịch CK' : 'Giao dịch cổ phiếu', { left: 'Huỷ', right: { a: 'sfSave', label: 'Lưu' } }), html: h, tab: false };
};

function sfCalc() {
  const F = S.F, val = (F.qty || 0) * (F.price || 0);
  const fee = F.feeEdit ? F.fee : Math.round(val * D.settings.fee / 100);
  const tax = F.side === 'sell' ? (F.taxEdit ? F.tax : Math.round(val * D.settings.tax / 100)) : 0;
  F._fee = fee; F._tax = tax;
  return { val, fee, tax, total: F.side === 'buy' ? val + fee : val - fee - tax };
}
function sfFeeHTML() {
  const { fee, tax } = sfCalc();
  return `<div class="card" style="margin-top:14px"><div class="fld"><span>Phí (${trimNum(D.settings.fee)}%)</span><input inputmode="numeric" value="${money(fee)}" data-num data-in="sfFee" data-f="fee"></div>${S.F.side === 'sell' ? `<div class="fld"><span>Thuế bán (${trimNum(D.settings.tax)}%)</span><input inputmode="numeric" value="${money(tax)}" data-num data-in="sfFee" data-f="tax"></div>` : ''}</div>`;
}
function sfTotHTML() {
  const F = S.F, { val, fee, tax, total } = sfCalc(), side = F.side;
  let h = `<div class="grid3">${kpi('Giá trị', short(val))}${kpi('Phí + thuế', short(fee + tax))}${kpi(side === 'buy' ? 'Tổng trả' : 'Thực nhận', short(total), side === 'buy' ? 'k-exp' : 'k-inc')}</div>`;
  if (val > 0 && F.sym) {
    const avg = side === 'buy' ? (val + fee) / F.qty : 0;
    h += `<div class="tiles" style="margin-top:10px">${side === 'buy'
      ? tile({ icon: walOf(F.wallet).icon, label: walOf(F.wallet).name, val: '−' + short(total), cls: 'exp', sub: 'trừ tiền', tone: 'red' }) + tile({ icon: '📈', label: 'Cổ phiếu', val: '+' + money(F.qty) + ' ' + esc(F.sym), cls: 'inc', sub: 'vốn ' + money(avg) + '/cp', tone: 'green' }) + tile({ icon: '💎', label: 'Tổng tài sản', val: 'giữ nguyên', sub: fee ? 'chỉ −' + short(fee) + ' phí' : '', tone: 'orange' })
      : tile({ icon: '📈', label: 'Cổ phiếu', val: '−' + money(F.qty) + ' ' + esc(F.sym), cls: 'exp', tone: 'red' }) + tile({ icon: walOf(F.wallet).icon, label: walOf(F.wallet).name, val: '+' + short(total), cls: 'inc', sub: 'cộng tiền', tone: 'green' }) + tile({ icon: '💎', label: 'Tổng tài sản', val: 'giữ nguyên', sub: fee + tax ? 'chỉ −' + short(fee + tax) + ' phí/thuế' : '', tone: 'orange' })}</div>`;
  }
  return h;
}
function gfTotHTML() {
  const F = S.F, u = UNIT[F.unit], val = (F.qty || 0) * (F.price || 0);
  let h = '';
  if (val) h += `<div class="tiles" style="margin-top:14px">${F.side === 'buy' ? tile({ icon: walOf(F.wallet).icon, label: walOf(F.wallet).name, val: '−' + short(val), cls: 'exp', tone: 'red' }) + tile({ icon: '🪙', label: esc(F.kind || 'Vàng'), val: '+' + trimNum(F.qty * u.f) + ' chỉ', cls: 'inc', tone: 'green' }) : tile({ icon: '🪙', label: esc(F.kind || 'Vàng'), val: '−' + trimNum(F.qty * u.f) + ' chỉ', cls: 'exp', tone: 'red' }) + tile({ icon: walOf(F.wallet).icon, label: walOf(F.wallet).name, val: '+' + short(val), cls: 'inc', tone: 'green' })}${tile({ icon: '💎', label: 'Tổng tài sản', val: 'giữ nguyên', tone: 'orange' })}</div>`;
  return h + `<button class="btn" data-a="gfSave">Lưu${val ? ' · ' + short(val) : ''}</button>`;
}

/* ---------- ⑩ VÀNG ---------- */
V.gold = () => {
  const P = Object.values(positions('gold')), open = P.filter(p => p.qty > 0);
  const val = sum(open, p => p.value), cost = sum(open, p => p.cost), pl = val - cost;
  let h = `<div class="card"><div class="row"><div><div class="mut sm">Giá trị hiện tại</div><div class="mid">${vnd(val)}</div><div class="xs mut">${trimNum(sum(open, p => p.qty))} chỉ</div></div><div style="text-align:right"><div class="mut sm">Lãi tạm tính</div><div class="mid ${pl >= 0 ? 'inc' : 'exp'}">${signed(pl)}</div><div class="xs ${pl >= 0 ? 'inc' : 'exp'}">${pctS(pct(pl, cost))}</div></div></div></div>`;
  h += `<div class="sec">Đang giữ <button data-a="go" data-v="prices">🏷 Cập nhật giá</button></div>`;
  h += open.length ? `<div class="card list">${open.map(p => `<div class="tx"><div class="em" style="background:#fcf3d8">${/nhan/.test(norm(p.key)) ? '💍' : '🥇'}</div><div class="t"><b>${esc(p.key)} · ${trimNum(p.qty)} chỉ</b><small>Vốn ${short(p.avg)}/chỉ → ${short(p.price)}/chỉ${p.pdate ? ' · ' + dm(p.pdate) : ''}</small></div><div class="a">${short(p.value)}<div><span class="pill ${p.pl >= 0 ? '' : 'r'}">${p.pl >= 0 ? '+' : ''}${pctS(p.plPct)}</span></div></div></div>`).join('')}</div>` : empty('🪙', 'Chưa có vàng');
  h += open.map(p => plCard('gold', p.key, (/nhan/.test(norm(p.key)) ? '💍 ' : '🥇 ') + esc(p.key))).join('');
  const tr = [...D.gold.trades].sort((a, b) => b.date.localeCompare(a.date));
  if (tr.length) h += `<div class="sec">Lịch sử mua bán</div><div class="card list">${tr.map(x => tradeRow(x, 'gold')).join('')}</div>`;
  h += `<button class="btn" data-a="goldNew">＋ Mua / Bán vàng</button>`;
  return { top: topSm('Vàng', { right: { a: 'goldNew', label: '＋' } }), html: h, tab: false };
};
V.goldForm = () => {
  const F = S.F, u = UNIT[F.unit];
  let h = `<div class="seg">${[['buy', 'Mua'], ['sell', 'Bán']].map(([v, l]) => `<button class="${F.side === v ? 'on' : ''}" data-a="fSet" data-f="side" data-v="${v}">${l}</button>`).join('')}</div>`;
  h += `<div class="lbl">🪙 Loại vàng</div><div class="chips">${D.gold.kinds.map(k => `<button class="chip ${F.kind === k ? 'on' : ''}" data-a="gfKind" data-v="${esc(k)}">${esc(k)}</button>`).join('')}<button class="chip ghost" data-a="fEdit" data-f="kindEdit">＋ Loại khác</button></div>`;
  if (F.kindEdit) h += `<input class="txtin" style="margin-top:8px" placeholder="VD: PNJ 9999" value="${esc(F.kind)}" data-in="fText" data-f="kind" maxlength="20">`;
  if (F.side === 'sell' && F.kind) { const p = positions('gold')[F.kind]; h += `<div class="xs mut" style="margin-top:6px">Đang giữ ${trimNum(p ? p.qty : 0)} chỉ</div>`; }
  h += `<div class="lbl">📏 Đơn vị</div><div class="wbtn three">${Object.entries(UNIT).map(([k, x]) => `<button class="${F.unit === k ? 'on' : ''}" data-a="gfUnit" data-v="${k}">${x.n}</button>`).join('')}</div>`;
  h += `<div class="lbl">📅 Ngày</div>${dateChips('date')}`;
  h += `<div class="lbl">🔢 Số lượng (${u.n})</div><div class="stepper"><button data-a="stepD" data-f="qty" data-k="-1">−</button><input inputmode="decimal" value="${F.qty ? trimNum(F.qty) : ''}" data-in="fDec" data-f="qty" placeholder="0"><button data-a="stepD" data-f="qty" data-k="1">+</button></div>`;
  h += `<div class="chips" style="margin-top:8px">${(F.unit === 'gram' ? [1, 2, 5, 10] : F.unit === 'luong' ? [0.5, 1, 2, 5] : [0.5, 1, 2, 5, 10]).map(q => `<button class="chip ${F.qty === q ? 'on' : ''}" data-a="fSetN" data-f="qty" data-v="${q}">${trimNum(q)} ${u.n}</button>`).join('')}</div>`;
  const lp = F.kind && lastPrice('gold', F.kind);
  h += `<div class="lbl">💲 Giá mỗi ${u.n} ${lp ? `<span>(gần nhất ${short(lp.price * u.f)}/${u.n})</span>` : ''}</div><div class="stepper"><button data-a="step" data-f="price" data-k="-${F.unit === 'luong' ? 100000 : 10000}">−</button><input inputmode="numeric" value="${fmtInputNum(F.price)}" data-num data-in="fNum" data-f="price" placeholder="0"><button data-a="step" data-f="price" data-k="${F.unit === 'luong' ? 100000 : 10000}">+</button></div>`;
  h += `<div class="lbl">💳 ${F.side === 'buy' ? 'Nguồn tiền' : 'Tiền về ví'}</div><div class="wbtn">${D.wallets.map(w => `<button class="${F.wallet === w.id ? 'on' : ''}" data-a="fSet" data-f="wallet" data-v="${w.id}">${w.icon} ${w.name}</button>`).join('')}</div>`;
  h += `<div id="gftot">${gfTotHTML()}</div>`;
  if (F.id) h += `<button class="btn danger sm" data-a="tradeDel">🗑 Xoá giao dịch này</button>`;
  return { top: topSm(F.id ? 'Sửa giao dịch vàng' : 'Mua / Bán vàng', { left: 'Huỷ', right: { a: 'gfSave', label: 'Lưu' } }), html: h, tab: false };
};

/* ---------- 🏷 CẬP NHẬT GIÁ ---------- */
V.prices = () => {
  const F = S.F;
  const rows = [];
  for (const p of Object.values(positions('stocks'))) if (p.qty > 0) rows.push({ k: 'stocks', key: p.key, lp: lastPrice('stocks', p.key), unit: '' });
  for (const p of Object.values(positions('gold'))) if (p.qty > 0) rows.push({ k: 'gold', key: p.key, lp: lastPrice('gold', p.key), unit: '/chỉ' });
  if (!rows.length) return { top: topSm('Cập nhật giá'), html: empty('🏷', 'Chưa có cổ phiếu hoặc vàng nào đang giữ'), tab: false };
  let h = `<div class="card hint" style="font-size:13px">Giá cũ đã điền sẵn. Bấm <b>− +</b> để chỉnh, hoặc bấm vào số để gõ. Không đổi thì cứ để nguyên.</div>`;
  h += `<div class="card list">${rows.map(r => { const id = r.k + ':' + r.key; const v = F.p[id]; const st = r.lp ? daysBetween(r.lp.date, today()) : null; return `<div class="tx"><div class="t"><b>${esc(r.key)} <span class="xs mut">${r.unit}</span></b><small>${r.lp ? 'Giá cũ ' + money(r.lp.price) + ' · ' + dm(r.lp.date) : 'Chưa có giá'}${st >= 7 ? ' · <span class="warn">cũ ' + st + ' ngày</span>' : ''}</small></div><div class="stepper sm"><button data-a="prStep" data-id="${esc(id)}" data-k="-1">−</button><input inputmode="numeric" value="${fmtInputNum(v)}" data-num data-in="prIn" data-id="${esc(id)}"><button data-a="prStep" data-id="${esc(id)}" data-k="1">+</button></div></div>`; }).join('')}</div>`;
  h += `<button class="btn" data-a="prSave">Lưu tất cả giá</button>`;
  return { top: topSm('Cập nhật giá', { right: { a: 'prSave', label: 'Lưu' } }), html: h, tab: false };
};

/* ---------- ⑱ LỊCH CHI TIÊU ---------- */
V.cal = p => {
  const ym = p.ym || curYM(), [a, b] = monthRange(ym), days = dim(ym), t = today();
  const exp = txIn(a, b).filter(x => x.type === 'exp');
  const v = []; for (let i = 1; i <= days; i++) { const ds = ym + '-' + pad(i); v.push(ds > t ? null : sum(exp.filter(x => x.date === ds), x => x.amt)); }
  const nonNull = v.filter(x => x != null && x > 0).sort((x, y) => x - y);
  const q = k => nonNull.length ? nonNull[Math.floor((nonNull.length - 1) * k)] : 0;
  const th = [q(.2), q(.4), q(.6), q(.8)];
  const col = x => x === 0 ? '#dff3ee' : x <= th[0] ? '#e8f1e3' : x <= th[1] ? '#c3d9b6' : x <= th[2] ? '#a8c3a0' : x <= th[3] ? '#83a985' : '#527a58';
  const sel = S.calSel && S.calSel.startsWith(ym) ? S.calSel : (ym === curYM() ? t : null);
  let h = `<div class="mnav"><button data-a="calShift" data-ym="${addMonths(ym, -1)}">‹</button><b>${mLabel(ym)}</b><button data-a="calShift" data-ym="${addMonths(ym, 1)}" ${ym >= curYM() ? 'style="opacity:.25" disabled' : ''}>›</button></div>`;
  /* ⑱ hạn trả nợ trong tháng */
  const dues = D.debts.filter(x => x.due && ymOf(x.due) === ym && !debtDone(x)).sort((x, y) => x.due.localeCompare(y.due));
  const mk = ds => { const ds2 = dues.filter(x => x.due === ds); return ds2.length ? `<span class="mk">${ds2.some(x => x.kind === 'borrow') ? '📕' : '🤝'}</span>` : ''; };
  let g = ''; const first = (parseD(a).getDay() + 6) % 7;
  for (let i = 0; i < first; i++) g += '<div></div>';
  let wk = 0, wi = 1, dow = first, weeks = [];
  for (let d = 1; d <= days; d++) {
    const ds = ym + '-' + pad(d), x = v[d - 1];
    if (x == null) g += `<div class="c fut ${mk(ds) ? 'due' : ''}">${mk(ds)}${d}</div>`;
    else g += `<button class="c ${ds === sel ? 'sel' : ''} ${ds === t ? 'td' : ''} ${mk(ds) ? 'due' : ''}" style="background:${col(x)};color:${x > th[2] && x > 0 ? '#fff' : '#34483c'}" data-a="calSel" data-d="${ds}">${mk(ds)}${d}<small>${x === 0 ? '✓' : short(x)}</small></button>`;
    if (x) wk += x;
    dow++;
    if (dow === 7 || d === days) { if (d === days && dow < 7) for (let k = dow; k < 7; k++) g += '<div></div>'; g += `<div class="w">${wk ? short(wk) : '–'}<small>Tuần ${wi}</small></div>`; weeks.push(wk); wk = 0; wi++; dow = 0; }
  }
  h += `<div class="card" style="padding:10px 8px"><div class="calh">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN', 'Tuần'].map(x => `<span>${x}</span>`).join('')}</div><div class="cal">${g}</div><div class="row xs mut" style="margin-top:9px;padding:0 4px"><span>Ít</span><span class="leg">${['#dff3ee', '#e8f1e3', '#c3d9b6', '#a8c3a0', '#83a985', '#527a58'].map(c => `<i style="background:${c}"></i>`).join('')}</span><span>Nhiều</span></div></div>`;
  if (dues.length) h += `<div class="card list">${dues.map(x => { const n = daysBetween(t, x.due), me = x.kind === 'borrow'; return `<button class="tx" data-a="go" data-v="debt" data-id="${x.id}"><div class="em" style="background:${me ? 'var(--exp-soft)' : '#efeaf7'}">${me ? '📕' : '🤝'}</div><div class="t"><b>${me ? 'Hạn trả ' : 'Hạn đòi '}${esc(x.person)}</b><small>${dm(x.due)} · ${me ? 'mình nợ' : 'người ta nợ mình'}</small></div><div style="text-align:right"><b class="${me ? 'exp' : 'inc'}">${short(debtLeft(x))}</b><div><span class="pill ${n < 0 ? 'r' : n <= 7 ? 'o' : 'g'}">${n < 0 ? 'quá ' + (-n) + ' ngày' : n === 0 ? 'hôm nay' : 'còn ' + n + ' ngày'}</span></div></div></button>`; }).join('')}</div>`;
  const past = v.map((x, i) => [x, i]).filter(([x]) => x != null);
  if (past.length) {
    const mx = past.reduce((m, c) => c[0] > m[0] ? c : m, [-1, 0]);
    const low = past.filter(([x]) => x < 200000).length, wmax = Math.max(...weeks), wIdx = weeks.indexOf(wmax);
    h += tiles([{ icon: '🔥', label: 'Ngày chi nhiều nhất', val: mx[0] > 0 ? pad(mx[1] + 1) + '/' + ym.slice(5) : '—', sub: short(mx[0]), tone: 'red' }, { icon: '🧘', label: 'Ngày chi dưới 200k', val: low + ' ngày', sub: 'giỏi lắm 👏', tone: 'green' }, { icon: '📅', label: 'Tuần chi nhiều nhất', val: wmax > 0 ? 'Tuần ' + (wIdx + 1) : '—', sub: short(wmax), tone: 'orange' }]);
  }
  if (sel) { const dl = sortTx(D.txns.filter(x => x.date === sel)); h += `<button class="btn ghost" style="margin-top:4px" data-a="add" data-date="${sel}">＋ Thêm khoản cho ${sel === t ? 'hôm nay' : 'ngày ' + dm(sel)}</button>`; h += dl.length ? groupedList(dl) : `<div class="day"><span class="d">${dayLabel(sel)}</span></div>` + empty('🧘', 'Ngày này không chi gì'); }
  return { top: topSm('Lịch chi tiêu'), html: h, tab: false };
};

/* ---------- ⑲ TỔNG KẾT THÁNG ---------- */
V.summary = p => {
  const ym = p.ym || addMonths(curYM(), -1), pym = addMonths(ym, -1);
  const [a, b] = monthRange(ym);
  const list = txIn(a, b), s = sums(list), ps = sums(txIn(...monthRange(pym)));
  const saved = s.inc - s.exp, psaved = ps.inc - ps.exp;
  const fl = D.wallets.map(w => walletFlow(w.id, a, b)), cashChg = sum(fl, f => f.in - f.out);
  let h = `<div class="card hero center" style="padding:20px 14px"><div style="font-size:36px">${saved >= 0 ? '🎉' : '😅'}</div><div class="xs">Tổng kết</div><div style="font-size:25px;font-weight:800">${mLabel(ym)}</div><div class="xs" style="margin-top:5px">${saved >= 0 ? 'Bạn tiết kiệm được' : 'Bạn chi vượt thu'}</div><div class="big">${vnd(Math.abs(saved))}</div>${s.inc ? `<span class="pillw">${pct0(pct(saved, s.inc))} thu nhập${ps.inc || ps.exp ? ' · ' + (saved >= psaved ? '▲ ' : '▼ ') + short(Math.abs(saved - psaved)) + ' so ' + mShort(pym) : ''}</span>` : ''}</div>`;
  h += `<div class="grid3 mb">${kpi('Thu', short(s.inc), 'k-inc', chg(s.inc, ps.inc, true))}${kpi('Chi', short(s.exp), 'k-exp', chg(s.exp, ps.exp))}${kpi('Chênh lệch', shortS(s.inc - s.exp), 'k-net', '<span class="mut">thu − chi tiêu</span>')}</div>` + cashFlowCard(ym) + suggestLine(ym);
  if (budgetFor(ym).total) { const bp = pct(s.exp, budgetFor(ym).total); h += `<div class="card"><div class="row sm"><b>💰 Ngân sách tháng</b><span class="pill ${bp > 100 ? 'r' : bp >= 90 ? 'o' : ''}">${pct0(bp)} · ${bp > 100 ? 'vượt' : bp >= 90 ? 'vừa đủ' : 'tốt'}</span></div><div class="bar thick"><i style="width:${clamp(bp, 0, 100)}%;background:${barColor(bp)}"></i></div><div class="row xs mut" style="margin-top:4px"><span>${short(s.exp)} / ${short(budgetFor(ym).total)}</span><span>${s.exp <= budgetFor(ym).total ? 'còn dư ' + short(budgetFor(ym).total - s.exp) : 'vượt ' + short(s.exp - budgetFor(ym).total)}</span></div></div>`; }
  const pl = D.plans.filter(x => planBudget(x, ym) && (x.kind === 'monthly' ? !x.archived : (x.start || '') <= b && (x.end || '9999') >= a));
  if (pl.length) h += `<div class="sec">🎯 Dự định</div>` + tiles(pl.slice(0, 6).map(x => { const sp = sum(planTx(x, ym), t => t.amt), pp = pct(sp, planBudget(x, ym)); return { icon: x.icon, label: esc(x.name), val: pct0(pp), cls: pp > 100 ? 'exp' : 'inc', sub: pp > 100 ? 'vượt ' + short(sp - planBudget(x, ym)) + ' ⚠️' : x.kind === 'monthly' ? 'trong ngân sách ✓' : 'đang chạy', tone: pp > 100 ? 'red' : x.kind === 'monthly' ? 'green' : 'orange' }; }));
  const bc = byCat(list), pbc = byCat(txIn(...monthRange(pym)));
  const hl = [];
  const top = Object.entries(bc).sort((x, y) => y[1] - x[1])[0];
  if (top) hl.push({ icon: catOf(top[0]).icon, label: 'Chi nhiều nhất', val: esc(catOf(top[0]).name), sub: short(top[1]) + ' · ' + pct0(pct(top[1], s.exp)), tone: 'red' });
  const dn = Object.keys(pbc).filter(c => bc[c] && pbc[c]).map(c => ({ c, d: (bc[c] - pbc[c]) / pbc[c] * 100 })).sort((x, y) => x.d - y.d)[0];
  if (dn && dn.d < -5) hl.push({ icon: catOf(dn.c).icon, label: 'Giảm nhiều nhất', val: esc(catOf(dn.c).name), cls: 'inc', sub: '▼ ' + pct0(-dn.d), tone: 'green' });
  let nz = 0; for (let d = a; d <= b; d = addDays(d, 1)) if (!list.some(t => t.type === 'exp' && t.date === d)) nz++;
  hl.push({ icon: '🧘', label: 'Ngày không chi', val: nz + ' ngày', tone: 'blue' });
  const cf = list.filter(t => t.cat === 'c_cafe'); if (cf.length) hl.push({ icon: '☕', label: 'Cà phê', val: cf.length + ' lần', sub: short(sum(cf, t => t.amt)), tone: 'brown' });
  const fx = fixedSpentIn(a, b); if (fx) hl.push({ icon: '🧾', label: 'Chi cố định', val: short(fx), sub: pct0(pct(fx, s.exp)) + ' tổng chi', tone: 'orange' });
  const topI = Object.entries(byCat(list, 'inc')).sort((x, y) => y[1] - x[1])[0];
  if (topI) hl.push({ icon: catOf(topI[0]).icon, label: 'Thu chính', val: esc(catOf(topI[0]).name), sub: short(topI[1]) + ' · ' + pct0(pct(topI[1], s.inc)), tone: 'orange' });
  const stPL = netWorth().stPL; if (D.stocks.trades.length) hl.push({ icon: '📈', label: 'Cổ phiếu', val: shortS(stPL), cls: stPL >= 0 ? 'inc' : 'exp', sub: 'lãi tạm tính', tone: 'purple' });
  const ly = lastYearTile(ym); if (ly) hl.unshift(ly);
  h += `<div class="sec">🏅 Điểm nổi bật</div>` + tiles(hl.slice(0, 6));
  h += goalAskCard(ym, saved);
  h += `<button class="btn ghost" data-a="sumImg" data-ym="${ym}">📷 Lưu tổng kết thành ảnh</button>`;
  h += `<div class="grid2"><button class="btn ghost" style="margin-top:4px" data-a="sumDetail" data-ym="${ym}">Xem chi tiết</button><button class="btn" style="margin-top:4px" data-a="sumClose" data-ym="${ym}">Tuyệt, đóng</button></div>`;
  return { top: topSm('Tổng kết'), html: h, tab: false };
};

/* ---------- ⚙️ CÀI ĐẶT / SAO LƯU / CÀI ĐẶT BAN ĐẦU ---------- */
V.settings = () => {
  let h = `<div class="sec">📈 Phí & thuế đầu tư</div><div class="card"><div class="fld"><span>Phí môi giới (%)</span><input inputmode="decimal" value="${trimNum(D.settings.fee)}" data-in="pctIn" data-k="fee"></div><div class="fld"><span>Thuế bán cổ phiếu (%)</span><input inputmode="decimal" value="${trimNum(D.settings.tax)}" data-in="pctIn" data-k="tax"></div><div class="xs mut" style="padding-top:6px">App tự tính phí/thuế theo % này khi mua bán. Vẫn sửa được từng giao dịch.</div><button class="btn sm" data-a="saveNow" data-msg="✓ Đã lưu phí & thuế">💾 Lưu</button></div>`;
  h += `<div class="sec">Dữ liệu</div><div class="card list menu"><button class="tx" data-a="go" data-v="backup"><div class="em" style="background:var(--inc-soft)">💾</div><div class="t"><b>Sao lưu & khôi phục</b></div><span class="chev">›</span></button><button class="tx" data-a="go" data-v="walletInit"><div class="em" style="background:#e6f1f9">💳</div><div class="t"><b>Tiền lúc bắt đầu & điều chỉnh số dư</b></div><span class="chev">›</span></button><button class="tx" data-a="setupAgain"><div class="em" style="background:var(--accent-soft)">🧭</div><div class="t"><b>Chạy lại thiết lập ban đầu</b><small>Thêm cổ phiếu, vàng, nợ đang có</small></div><span class="chev">›</span></button><button class="tx" data-a="wipe"><div class="em" style="background:var(--exp-soft)">🗑</div><div class="t"><b class="exp">Xoá toàn bộ dữ liệu</b><small>Không khôi phục được nếu chưa sao lưu</small></div></button></div>`;
  h += `<div class="center mut xs" style="margin-top:24px"><div class="logo" style="width:56px;height:56px;font-size:34px;border-radius:15px">P</div>P MONEY · phiên bản 1.0<br>Dữ liệu chỉ lưu trên thiết bị này · ${D.txns.length} giao dịch · ${Math.round((localStorage.getItem(KEY) || '').length / 1024)} KB</div>`;
  return { top: topSm('Cài đặt'), html: h, tab: false };
};
V.backup = () => {
  const lb = D.settings.lastBackup;
  let h = `<div class="card hero ${lb && daysBetween(lb, today()) < 7 ? 'green' : ''} center"><div style="font-size:34px">💾</div><div class="mid">${lb ? 'Sao lưu lần cuối ' + dmy(lb) : 'Chưa sao lưu lần nào'}</div><div class="xs">${D.txns.length} giao dịch · ${D.stocks.trades.length + D.gold.trades.length} giao dịch đầu tư</div></div>`;
  h += `<button class="btn green" data-a="exportJSON">💾 Sao lưu ngay</button><div class="xs mut center" style="margin-top:6px">Chọn <b>Lưu vào Tệp → iCloud Drive</b> trong bảng chia sẻ</div>`;
  h += `<div class="sec">Khôi phục</div><label class="btn ghost" style="margin-top:0;position:relative">📂 Mở file sao lưu (.json)<input type="file" accept=".json,application/json" data-chg="importJSON" style="position:absolute;inset:0;opacity:0"></label><div class="xs mut center" style="margin-top:6px">⚠️ Dữ liệu hiện tại sẽ được thay bằng dữ liệu trong file</div>`;
  h += `<div class="sec">Xuất Excel (CSV)</div><div class="grid2"><button class="btn ghost sm" data-a="exportCSV" data-k="tx">🧾 Giao dịch</button><button class="btn ghost sm" data-a="exportCSV" data-k="inv">📈 Đầu tư</button></div>`;
  return { top: topSm('Sao lưu & khôi phục'), html: h, tab: false };
};
V.walletInit = () => {
  let h = `<div class="card hint" style="font-size:13px"><div>Đây là số tiền bạn <b>đang có lúc bắt đầu dùng app</b>. Tiền hiện có = số này + các khoản thu − các khoản chi.<br>Đang dùng mà thấy lệch với tiền thật? Dùng <b>⚖️ Điều chỉnh số dư</b> thay vì sửa ở đây.</div></div>`;
  h += `<div class="card">${D.wallets.map(w => `<div class="fld"><span>${w.icon} ${w.name}</span><input inputmode="numeric" value="${fmtInputNum(w.init)}" data-num data-in="walIn" data-id="${w.id}" placeholder="0"></div><div class="xs mut" style="text-align:right;padding-bottom:6px" id="wcur-${w.id}">Tiền hiện có: ${vnd(walletBal(w.id))}</div>`).join('')}</div>`;
  h += `<button class="btn" data-a="saveNow" data-msg="✓ Đã lưu tiền đang có" data-back="1">💾 Lưu</button><button class="btn ghost sm" data-a="adjOpen">⚖️ Điều chỉnh số dư theo tiền thật</button>`;
  return { top: topSm('Tiền lúc bắt đầu'), html: h, tab: false };
};
V.install = () => {
  const st = window.navigator.standalone;
  let h = st ? `<div class="alert g"><span class="ai">✅</span><span><b>P MONEY đã được cài trên màn hình chính</b>Bạn đang dùng bản đã cài</span></div>` : '';
  h += `<div class="card"><div class="tx"><div class="em" style="background:var(--accent-soft)">1</div><div class="t"><b>Mở link P MONEY bằng Safari</b><small>Không dùng Chrome hay app khác</small></div></div><div class="tx"><div class="em" style="background:var(--accent-soft)">2</div><div class="t"><b>Bấm nút Chia sẻ ⬆️</b><small>Ở thanh dưới cùng của Safari</small></div></div><div class="tx"><div class="em" style="background:var(--accent-soft)">3</div><div class="t"><b>Chọn "Thêm vào MH chính"</b><small>Kéo xuống trong bảng chia sẻ</small></div></div><div class="tx"><div class="em" style="background:var(--accent-soft)">4</div><div class="t"><b>Bấm "Thêm"</b><small>Icon P MONEY xuất hiện trên màn hình chính</small></div></div></div>`;
  h += `<div class="alert o"><span class="ai">⚠️</span><span><b>Dữ liệu ở Safari và ở icon là riêng biệt</b>Hãy cài icon trước rồi mới nhập dữ liệu, và luôn mở app bằng icon.</span></div>`;
  return { top: topSm('Cài lên màn hình chính'), html: h, tab: false };
};

/* thiết lập ban đầu */
V.setup = () => {
  const st = S.setupStep, F = S.F;
  const steps = `<div class="steps">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= st ? 'on' : ''}"></i>`).join('')}</div>`;
  const nav = (next = 'Tiếp tục', skip = true) => `<button class="btn" data-a="setupNext">${next}</button>${skip ? '<button class="btn ghost sm" data-a="setupSkip">Bỏ qua bước này</button>' : ''}`;
  let h = '';
  if (st === 0) {
    h = `<div class="logo">P</div><div class="center"><div class="big">P MONEY</div><div class="mut" style="margin:6px 0 18px">Quản lý thu chi & tài sản của bạn</div></div>
     ${tiles([{ icon: '⚡', label: 'Ghi 1 chạm', val: '3 giây', tone: 'orange' }, { icon: '📊', label: 'Thống kê', val: 'tự động', tone: 'green' }, { icon: '🔒', label: 'Dữ liệu', val: 'chỉ trên máy', tone: 'blue' }])}
     ${window.navigator.standalone === false ? `<button class="alert o" data-a="go" data-v="install"><span class="ai">📲</span><span><b>Nên cài lên màn hình chính trước</b>Dữ liệu ở Safari và ở icon là riêng biệt · xem hướng dẫn</span></button>` : ''}
     <div class="card hint" style="font-size:13.5px">Trả lời vài câu (khoảng 1 phút) để app biết bạn đang có bao nhiêu tiền, cổ phiếu, vàng. Bước nào chưa có thì bỏ qua.</div>
     <button class="btn" data-a="setupNext">Bắt đầu thiết lập</button><button class="btn ghost sm" data-a="setupDone">Bỏ qua, nhập sau</button>`;
  } else if (st === 1) {
    h = steps + `<div class="center"><div style="font-size:40px">💳</div><div class="mid">Tiền đang có hiện tại</div><div class="mut sm">Bạn đang cầm bao nhiêu tiền mặt, trong tài khoản có bao nhiêu?<br>App lấy số này làm gốc, rồi cộng thu, trừ chi.</div></div>`;
    h += D.wallets.map(w => `<div class="lbl">${w.icon} ${w.name}</div><input class="txtin c" inputmode="numeric" placeholder="0" value="${fmtInputNum(w.init)}" data-num data-in="walIn" data-id="${w.id}">`).join('');
    h += `<div class="xs mut center" style="margin-top:8px" id="wsum">Tổng: ${vnd(sum(D.wallets, w => +w.init || 0))}</div>`;
    h += nav();
  } else if (st === 2) {
    const init = D.stocks.trades.filter(x => x.init);
    h = steps + `<div class="center"><div style="font-size:40px">📈</div><div class="mid">Cổ phiếu đang giữ</div><div class="mut sm">Chỉ cần mã, số lượng và giá vốn trung bình</div></div>`;
    if (init.length) h += `<div class="card list" style="margin-top:12px">${init.map(x => `<div class="tx"><div class="em" style="background:var(--inc-soft);font-size:11px;font-weight:800">${esc(x.sym)}</div><div class="t"><b>${esc(x.sym)} · ${money(x.qty)} cp</b><small>Vốn ${money(x.price)}/cp</small></div><button class="del" data-a="setupDelTrade" data-k="stocks" data-id="${x.id}">✕</button></div>`).join('')}</div>`;
    h += `<div class="card" style="margin-top:12px"><div class="fld"><span>Mã</span><input style="text-transform:uppercase" value="${esc(F.sym || '')}" data-in="fText" data-f="sym" placeholder="VD: HAG" autocapitalize="characters"></div><div class="fld"><span>Số lượng</span><input inputmode="numeric" value="${fmtInputNum(F.qty)}" data-num data-in="fNum" data-f="qty" placeholder="0"></div><div class="fld"><span>Giá vốn TB / cp</span><input inputmode="numeric" value="${fmtInputNum(F.price)}" data-num data-in="fNum" data-f="price" placeholder="0"></div><button class="btn ghost sm" data-a="setupAddStock">＋ Thêm mã này</button></div>`;
    h += nav(init.length ? 'Tiếp tục' : 'Không có, tiếp tục', false);
  } else if (st === 3) {
    const init = D.gold.trades.filter(x => x.init);
    h = steps + `<div class="center"><div style="font-size:40px">🪙</div><div class="mid">Vàng đang giữ</div><div class="mut sm">Loại, số chỉ và giá vốn mỗi chỉ</div></div>`;
    if (init.length) h += `<div class="card list" style="margin-top:12px">${init.map(x => `<div class="tx"><div class="em" style="background:#fcf3d8">🥇</div><div class="t"><b>${esc(x.kind)} · ${trimNum(x.qty)} chỉ</b><small>Vốn ${short(x.price)}/chỉ</small></div><button class="del" data-a="setupDelTrade" data-k="gold" data-id="${x.id}">✕</button></div>`).join('')}</div>`;
    h += `<div class="card" style="margin-top:12px"><div class="chips" style="margin-bottom:6px">${D.gold.kinds.map(k => `<button class="chip ${F.kind === k ? 'on' : ''}" data-a="fSet" data-f="kind" data-v="${esc(k)}">${esc(k)}</button>`).join('')}</div><div class="fld"><span>Số chỉ</span><input inputmode="decimal" value="${F.qty ? trimNum(F.qty) : ''}" data-in="fDec" data-f="qty" placeholder="0"></div><div class="fld"><span>Giá vốn / chỉ</span><input inputmode="numeric" value="${fmtInputNum(F.price)}" data-num data-in="fNum" data-f="price" placeholder="0"></div><button class="btn ghost sm" data-a="setupAddGold">＋ Thêm</button></div>`;
    h += nav(init.length ? 'Tiếp tục' : 'Không có, tiếp tục', false);
  } else if (st === 4) {
    const init = D.debts.filter(x => x.init);
    h = steps + `<div class="center"><div style="font-size:40px">🤝</div><div class="mid">Khoản nợ đang có</div><div class="mut sm">Ai đang nợ bạn, bạn đang nợ ai</div></div>`;
    if (init.length) h += `<div class="card list" style="margin-top:12px">${init.map(x => `<div class="tx"><div class="em" style="background:${x.kind === 'lend' ? '#efeaf7' : '#fcebeb'}">👤</div><div class="t"><b>${esc(x.person)}</b><small>${x.kind === 'lend' ? 'nợ bạn' : 'bạn nợ'}</small></div><b class="${x.kind === 'lend' ? 'inc' : 'exp'}">${short(x.amt)}</b><button class="del" data-a="setupDelDebt" data-id="${x.id}">✕</button></div>`).join('')}</div>`;
    h += `<div class="card" style="margin-top:12px"><div class="seg">${[['lend', 'Người khác nợ tôi'], ['borrow', 'Tôi nợ người khác']].map(([v, l]) => `<button class="${(F.kind || 'lend') === v ? 'on' : ''}" data-a="fSet" data-f="kind" data-v="${v}">${l}</button>`).join('')}</div><div class="fld"><span>Người</span><input value="${esc(F.person || '')}" data-in="fText" data-f="person" placeholder="VD: anh A"></div><div class="fld"><span>Số tiền</span><input inputmode="numeric" value="${fmtInputNum(F.amt)}" data-num data-in="fNum" data-f="amt" placeholder="0"></div><button class="btn ghost sm" data-a="setupAddDebt">＋ Thêm</button></div>`;
    h += nav(init.length ? 'Tiếp tục' : 'Không có, tiếp tục', false);
  } else {
    h = steps + `<div class="center"><div style="font-size:40px">💰</div><div class="mid">Mỗi tháng bạn muốn chi tối đa?</div><div class="mut sm">Để app tính "hôm nay còn được chi bao nhiêu"</div></div>`;
    h += `<input class="txtin c" style="margin-top:14px" inputmode="numeric" placeholder="0" value="${fmtInputNum(budgetFor(curYM()).total)}" data-num data-in="budIn" data-k="total"><div class="chips" style="margin-top:8px;justify-content:center">${[5e6, 1e7, 1.5e7, 2e7].map(x => `<button class="chip ${budgetFor(curYM()).total === x ? 'on' : ''}" data-a="budQuick" data-k="total" data-v="${x}">${short(x)}</button>`).join('')}</div><div class="xs mut center" style="margin-top:6px">Gõ số bất kỳ, hoặc bấm số gợi ý</div>`;
    h += `<button class="btn" data-a="setupDone">🎉 Hoàn tất</button><button class="btn ghost sm" data-a="setupDone">Bỏ qua, đặt sau</button>`;
  }
  return { top: st ? topSm('Thiết lập ban đầu', { leftAct: 'setupBack', left: '‹ Lùi' }) : '', html: h, tab: false };
};

/* ---------- ⑬ so với cùng kỳ năm trước ---------- */
function lastYearTile(ym) {
  const py = addMonths(ym, -12), [a, b] = monthRange(py);
  const pl = txIn(a, b); if (!pl.length) return null;
  const pe = sums(pl).exp, e = sums(txIn(...monthRange(ym))).exp; if (!pe) return null;
  const d = pct(e - pe, pe);
  return { icon: '🗓', label: 'So với cùng kỳ năm trước', val: (d >= 0 ? '▲ ' : '▼ ') + pct0(Math.abs(d)), cls: d > 0 ? 'exp' : 'inc', sub: mShort(py) + '/' + py.slice(0, 4) + ' chi ' + short(pe), tone: d > 0 ? 'red' : 'green' };
}
/* ---------- ⑫ góp tiền dư vào mục tiêu ---------- */
function goalAskCard(ym, saved) {
  const ask = D.settings.goalAsk || {};
  const g = D.goals.find(x => x.saved < x.target);
  if (saved <= 0 || !g || ask[ym]) return '';
  const need = g.target - g.saved, all = Math.min(saved, need);
  const ch = [1e6, 2e6].filter(v => v < all).map(v => `<button class="chip" data-a="sumGoal" data-id="${g.id}" data-ym="${ym}" data-v="${v}">Góp ${short(v)}</button>`).join('');
  return `<div class="card" style="background:var(--inc-soft)"><div class="row sm"><b>🐷 Góp tiền dư vào mục tiêu?</b></div><div class="xs mut" style="margin:4px 0 8px">${mLabel(ym)} dư <b class="inc">${short(saved)}</b> · ${g.icon} ${esc(g.name)} còn thiếu ${short(need)}</div><div class="chips">${ch}<button class="chip on" data-a="sumGoal" data-id="${g.id}" data-ym="${ym}" data-v="${all}">Góp hết ${short(all)}</button><button class="chip ghost" data-a="sumGoalLater" data-ym="${ym}">Để sau</button></div></div>`;
}

/* ---------- ④ TỔNG KẾT NĂM ---------- */
function yearData(y) {
  const a = y + '-01-01', b = y + '-12-31', list = txIn(a, b), s = sums(list);
  const months = []; for (let i = 1; i <= 12; i++) { const m = y + '-' + pad(i), x = sums(txIn(...monthRange(m))); months.push({ m, inc: x.inc, exp: x.exp }); }
  const used = months.filter(x => x.exp > 0);
  const hi = used.reduce((p, c) => !p || c.exp > p.exp ? c : p, null), lo = used.reduce((p, c) => !p || c.exp < p.exp ? c : p, null);
  const bc = Object.entries(byCat(list)).sort((x, y2) => y2[1] - x[1]);
  const ic = Object.entries(byCat(list, 'inc')).sort((x, y2) => y2[1] - x[1])[0];
  const cf = list.filter(t => t.type === 'exp' && t.cat === 'c_cafe');
  const pls = D.plans.map(p => ({ p, v: sum(list.filter(t => t.type === 'exp' && t.plan === p.id), t => t.amt) })).filter(x => x.v > 0).sort((x, y2) => y2.v - x.v);
  return { y, s, saved: s.inc - s.exp, months, hi, lo, bc, ic, cf, topPlan: pls[0], n: list.length };
}
V.yearSum = p => {
  const y = p.id || String(+today().slice(0, 4) - 1), Y = yearData(y);
  if (!Y.n) return { top: topSm('Tổng kết năm'), html: empty('📅', 'Năm ' + y + ' chưa có giao dịch nào'), tab: false };
  let h = `<div class="card hero center" style="padding:20px 14px"><div style="font-size:36px">🎊</div><div class="xs">Tổng kết năm</div><div style="font-size:27px;font-weight:800">${y}</div><div class="xs" style="margin-top:5px">${Y.saved >= 0 ? 'Cả năm bạn tiết kiệm được' : 'Cả năm chi vượt thu'}</div><div class="big">${vnd(Math.abs(Y.saved))}</div>${Y.s.inc ? `<span class="pillw">${pct0(pct(Y.saved, Y.s.inc))} thu nhập</span>` : ''}</div>`;
  h += `<div class="grid3 mb">${kpi('Thu cả năm', short(Y.s.inc), 'k-inc')}${kpi('Chi cả năm', short(Y.s.exp), 'k-exp')}${kpi('TB chi/tháng', short(Y.s.exp / Math.max(1, Y.months.filter(m => m.exp || m.inc).length)), 'k-net')}</div>`;
  h += `<div class="card"><div class="row sm"><b>📈 Thu / Chi 12 tháng</b><span class="xs"><span class="inc">■</span> Thu <span class="exp">■</span> Chi</span></div>${bars2(Y.months.map((m, i) => ({ label: String(i + 1), a: m.inc, b: m.exp, on: m === Y.hi })))}</div>`;
  const tl = [];
  if (Y.hi) tl.push({ icon: '🔥', label: 'Tháng chi nhiều nhất', val: mShort(Y.hi.m), sub: short(Y.hi.exp), tone: 'red', act: `data-a="go" data-v="summary" data-ym="${Y.hi.m}"` });
  if (Y.lo && Y.lo !== Y.hi) tl.push({ icon: '🧘', label: 'Tháng chi ít nhất', val: mShort(Y.lo.m), sub: short(Y.lo.exp), tone: 'green', act: `data-a="go" data-v="summary" data-ym="${Y.lo.m}"` });
  if (Y.bc[0]) tl.push({ icon: catOf(Y.bc[0][0]).icon, label: 'Danh mục lớn nhất', val: esc(catOf(Y.bc[0][0]).name), sub: short(Y.bc[0][1]) + ' · ' + pct0(pct(Y.bc[0][1], Y.s.exp)), tone: 'orange' });
  if (Y.cf.length) tl.push({ icon: '☕', label: 'Cà phê cả năm', val: Y.cf.length + ' ly', sub: short(sum(Y.cf, t => t.amt)), tone: 'brown' });
  if (Y.topPlan) tl.push({ icon: Y.topPlan.p.icon, label: 'Dự định chi nhiều nhất', val: esc(Y.topPlan.p.name), sub: short(Y.topPlan.v), tone: 'purple' });
  if (Y.ic) tl.push({ icon: catOf(Y.ic[0]).icon, label: 'Thu chính', val: esc(catOf(Y.ic[0]).name), sub: pct0(pct(Y.ic[1], Y.s.inc)) + ' tổng thu', tone: 'blue' });
  h += `<div class="sec">🏅 Điểm nổi bật</div>` + tiles(tl);
  if (Y.bc.length) h += `<div class="sec">🗂 Top 5 danh mục</div><div class="card">${rankBars(Y.bc.slice(0, 5).map(([c, v]) => ({ icon: catOf(c).icon, label: catOf(c).name, v })))}</div>`;
  h += `<button class="btn" data-a="sumImg" data-y="${y}">📷 Lưu tổng kết năm thành ảnh</button>`;
  return { top: topSm('Tổng kết năm'), html: h, tab: false };
};

/* ---------- ⑤ vẽ tổng kết thành ảnh (canvas) ---------- */
function summaryCard(o) {
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const C = { bg: css('--bg') || '#f3f8f2', card: '#ffffff', acc: css('--accent') || '#527a58', soft: css('--accent-soft') || '#e8f1e3', text: css('--text') || '#34483c', title: css('--title') || '#1f4935', mut: css('--muted') || '#566b5b', inc: css('--inc') || '#28734d', exp: css('--exp') || '#ad4545' };
  const W = 1080, H = 1440, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d'), F = (w, s) => `${w} ${s}px -apple-system, "SF Pro Display", "Segoe UI", Roboto, sans-serif`;
  const rr = (X, Y, w, h, r, fill) => { x.beginPath(); x.roundRect ? x.roundRect(X, Y, w, h, r) : x.rect(X, Y, w, h); x.fillStyle = fill; x.fill(); };
  const T = (s, X, Y, font, col, al = 'left') => { x.font = font; x.fillStyle = col; x.textAlign = al; x.fillText(s, X, Y); };
  x.fillStyle = C.bg; x.fillRect(0, 0, W, H);
  rr(60, 60, W - 120, 420, 48, C.acc);
  T(o.kicker, W / 2, 150, F(600, 38), 'rgba(255,255,255,.85)', 'center');
  T(o.title, W / 2, 222, F(800, 64), '#fff', 'center');
  T(o.bigLabel, W / 2, 300, F(500, 34), 'rgba(255,255,255,.85)', 'center');
  T(o.big, W / 2, 400, F(800, 96), '#fff', 'center');
  const kw = (W - 120 - 40) / 3;
  o.kpis.forEach(([l, v, c], i) => { const X = 60 + i * (kw + 20); rr(X, 510, kw, 160, 32, C.card); T(l, X + kw / 2, 568, F(600, 30), C.mut, 'center'); T(v, X + kw / 2, 635, F(800, 50), c, 'center'); });
  rr(60, 700, W - 120, 420, 40, C.card);
  T(o.barsTitle, 100, 770, F(700, 36), C.title);
  const R = o.bars, mx = Math.max(1, ...R.map(r => r.v));
  if (o.vertical) {
    const gw = (W - 200) / R.length, bw = gw * .6;
    R.forEach((r, i) => { const h = 260 * r.v / mx, X = 100 + i * gw + (gw - bw) / 2; rr(X, 1060 - Math.max(h, 6), bw, Math.max(h, 6), 12, r.on ? C.acc : C.soft); T(r.label, X + bw / 2, 1100, F(600, 26), C.mut, 'center'); });
  } else {
    R.slice(0, 5).forEach((r, i) => { const Y = 810 + i * 60; T(r.label, 100, Y + 32, F(600, 32), C.text); rr(430, Y + 6, 400 * r.v / mx + 8, 34, 17, i ? C.soft : C.acc); T(short(r.v), W - 100, Y + 32, F(700, 32), C.exp, 'right'); });
  }
  o.lines.slice(0, 4).forEach(([l, v], i) => { const X = 60 + (i % 2) * ((W - 140) / 2 + 20), Y = 1150 + Math.floor(i / 2) * 120, w = (W - 140) / 2; rr(X, Y, w, 100, 30, C.card); T(l, X + 30, Y + 42, F(600, 28), C.mut); T(v, X + 30, Y + 82, F(800, 34), C.title); });
  T('P MONEY', W / 2, H - 22, F(700, 26), C.mut, 'center');
  return cv;
}
function summaryImage(ym, y) {
  if (y) {
    const Y = yearData(y);
    return summaryCard({ kicker: 'Tổng kết năm', title: y, bigLabel: Y.saved >= 0 ? 'Tiết kiệm được' : 'Chi vượt thu', big: vnd(Math.abs(Y.saved)), kpis: [['Thu', short(Y.s.inc), '#28734d'], ['Chi', short(Y.s.exp), '#ad4545'], ['Tiết kiệm', Y.s.inc ? pct0(pct(Y.saved, Y.s.inc)) : '—', '#1f4935']], barsTitle: 'Chi từng tháng', vertical: true, bars: Y.months.map((m, i) => ({ label: String(i + 1), v: m.exp, on: m === Y.hi })), lines: [Y.hi && ['Tháng chi nhiều nhất', mShort(Y.hi.m) + ' · ' + short(Y.hi.exp)], Y.bc[0] && ['Danh mục lớn nhất', catOf(Y.bc[0][0]).icon + ' ' + catOf(Y.bc[0][0]).name], Y.cf.length && ['Cà phê cả năm', '☕ ' + Y.cf.length + ' ly'], Y.topPlan && ['Dự định', Y.topPlan.p.icon + ' ' + Y.topPlan.p.name + ' · ' + short(Y.topPlan.v)]].filter(Boolean) });
  }
  const [a, b] = monthRange(ym), list = txIn(a, b), s = sums(list), sv = s.inc - s.exp;
  const bc = Object.entries(byCat(list)).sort((p, q) => q[1] - p[1]);
  let nz = 0; for (let d = a; d <= b; d = addDays(d, 1)) if (!list.some(t => t.type === 'exp' && t.date === d)) nz++;
  const B = budgetFor(ym).total;
  return summaryCard({ kicker: 'Tổng kết', title: mLabel(ym), bigLabel: sv >= 0 ? 'Tiết kiệm được' : 'Chi vượt thu', big: vnd(Math.abs(sv)), kpis: [['Thu', short(s.inc), '#28734d'], ['Chi', short(s.exp), '#ad4545'], ['Tiết kiệm', s.inc ? pct0(pct(sv, s.inc)) : '—', '#1f4935']], barsTitle: 'Top danh mục chi', bars: bc.map(([c, v]) => ({ label: catOf(c).icon + ' ' + catOf(c).name, v })), lines: [B && ['Ngân sách', pct0(pct(s.exp, B)) + ' · ' + (s.exp <= B ? 'còn dư ' + short(B - s.exp) : 'vượt ' + short(s.exp - B))], ['Ngày không chi', '🧘 ' + nz + ' ngày'], bc[0] && ['Chi nhiều nhất', catOf(bc[0][0]).name], list.some(t => t.cat === 'c_cafe') && ['Cà phê', '☕ ' + list.filter(t => t.cat === 'c_cafe').length + ' lần']].filter(Boolean) });
}

/* ---------- ⑰ lãi/lỗ theo thời gian ---------- */
function plCard(kind, key, title) {
  const se = plSeries(kind, key).slice(-24);
  if (se.length < 2) return '';
  const hi = se.reduce((m, c) => c.pl > m.pl ? c : m), lo = se.reduce((m, c) => c.pl < m.pl ? c : m);
  let h = `<div class="card"><div class="row sm"><b>📊 Lãi/lỗ theo thời gian${title ? ' · ' + title : ''}</b><span class="xs"><span class="inc">■</span> lãi <span class="exp">■</span> lỗ</span></div>${plChart(se.map(x => ({ label: dm(x.date), v: x.pl })))}</div>`;
  h += tiles([{ icon: '🚀', label: 'Lãi cao nhất', val: hi.pl > 0 ? shortS(hi.pl) : '—', cls: 'inc', sub: hi.pl > 0 ? 'ngày ' + dm(hi.date) : 'chưa lãi lần nào', tone: 'green' }, { icon: '🕳', label: 'Lỗ sâu nhất', val: lo.pl < 0 ? shortS(lo.pl) : '—', cls: 'exp', sub: lo.pl < 0 ? 'ngày ' + dm(lo.date) : 'chưa lỗ lần nào 👏', tone: 'red' }, { icon: '🏷', label: 'Số lần cập nhật giá', val: se.length + ' lần', sub: 'từ ' + dm(se[0].date), tone: 'blue' }]);
  return h;
}
