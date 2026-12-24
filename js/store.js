'use strict';
/* ---------- dữ liệu & tính toán ---------- */
const KEY = 'pmoney_v1';
/* phiên bản app: mỗi lần cập nhật thì tăng số và ghi "Có gì mới" */
const APP_VERSION = '1.8';
const WHATS_NEW = ['Ghi chú Ăn sáng · Ăn trưa · Ăn tối', 'Ghi thu 1 chạm, nút "Lương về rồi"', 'Cảnh báo sớm danh mục sắp hết ngân sách', 'Bấm giữ giao dịch: ghi lại, chọn nhiều, sửa hàng loạt', 'Tìm theo số tiền: "trên 500k tháng này"', 'Thùng rác 30 ngày', 'Tổng kết năm, lưu tổng kết thành ảnh', 'Lịch: thêm khoản theo ngày, hạn trả nợ', 'Biểu đồ lãi/lỗ theo thời gian'];
const TRASH_DAYS = 30;

const DEF_CATS = [
  ['c_an', 'Ăn uống', '🍜', '#eab89a', 'exp'], ['c_cafe', 'Cà phê', '☕', '#c9b896', 'exp'],
  ['c_cho', 'Đi chợ', '🛒', '#72ad91', 'exp'], ['c_dichuyen', 'Di chuyển', '🛵', '#a8cde8', 'exp'],
  ['c_xang', 'Xăng xe', '⛽', '#91cfc3', 'exp'], ['c_nha', 'Nhà ở', '🏠', '#c9b9e2', 'exp'],
  ['c_diennuoc', 'Điện nước', '💡', '#ebd89c', 'exp'], ['c_dt', 'Điện thoại & Internet', '📱', '#b7e4d3', 'exp'],
  ['c_muasam', 'Mua sắm', '🛍️', '#e9a5a5', 'exp'], ['c_giaitri', 'Giải trí', '🎬', '#dcb6cc', 'exp'],
  ['c_thethao', 'Thể thao', '🏸', '#a8c3a0', 'exp'], ['c_suckhoe', 'Sức khoẻ', '💊', '#e8b49b', 'exp'],
  ['c_giadinh', 'Gia đình', '👨‍👩‍👧', '#c5d8a4', 'exp'], ['c_qua', 'Quà tặng', '🎁', '#f0c2bd', 'exp'],
  ['c_hoc', 'Học tập', '📚', '#9fb8dd', 'exp'], ['c_tragop', 'Trả góp', '💳', '#8fb3d9', 'exp'], ['c_phidt', 'Phí đầu tư', '📉', '#b5c2b0', 'exp'],
  ['c_khac', 'Khác', '📦', '#b8c4b9', 'exp'],
  ['c_luong', 'Lương', '💼', '#72ad91', 'inc'], ['c_hh', 'Hoa hồng', '🤝', '#91cfc3', 'inc'],
  ['c_thuong', 'Thưởng', '🏆', '#ebd89c', 'inc'], ['c_dautu', 'Đầu tư', '📈', '#a8cde8', 'inc'],
  ['c_duoccho', 'Được cho', '🧧', '#e9a5a5', 'inc'], ['c_khacthu', 'Khác', '💰', '#b8c4b9', 'inc'],
].map(([id, name, icon, color, type]) => ({ id, name, icon, color, type, hidden: false }));

function defaults() {
  return {
    v: 1, setup: false, created: today(),
    wallets: [{ id: 'cash', name: 'Tiền mặt', icon: '💵', init: 0 }, { id: 'bank', name: 'Chuyển khoản', icon: '🏦', init: 0 }],
    cats: DEF_CATS.map(c => ({ ...c })),
    txns: [], plans: [], budget: { total: 0, cats: {} }, budgets: {}, recur: [], goals: [], debts: [],
    stocks: { trades: [], prices: {} },
    gold: { trades: [], kinds: ['SJC', 'Nhẫn 9999', 'Trang sức'], prices: {} },
    trash: [], tpl: [], fixed: [], learn: { notes: {}, kw: {}, persons: {}, amts: {} },
    settings: { fee: 0, tax: 0, lastBackup: null, lastSummary: null, lastWallet: 'cash' },
    nwHist: {},
  };
}

let D;
function load() {
  let d = null, raw = null;
  try { raw = localStorage.getItem(KEY); if (raw) d = JSON.parse(raw); } catch (e) { }
  const base = defaults();
  if (!d) return base;
  for (const k in base) if (d[k] === undefined) d[k] = base[k];
  for (const k in base.settings) if (d.settings[k] === undefined) d.settings[k] = base.settings[k];
  for (const k in base.learn) if (d.learn[k] === undefined) d.learn[k] = base.learn[k];
  for (const c of DEF_CATS) if (!d.cats.some(x => x.id === c.id)) d.cats.push({ ...c });
  /* bảng màu Matcha: đổi màu các danh mục mặc định còn giữ màu cũ */
  const OLDC = ['#4a90d9','#3d9b6a','#e0574f','#f08a3c','#a2845e','#4caf7a','#427ba4','#5b7bd5','#7b61c9','#e6b422','#3fb0c9','#c45bd6','#e35d8f','#2fa36b','#e25b5b','#d98a4e','#d9534f','#5e7ce2','#4a7fc9','#8d7b6e','#9a8c82','#28734d','#2f9e8f','#e0a21e','#ad4545'];
  for (const c of d.cats) { const dc = DEF_CATS.find(x => x.id === c.id); if (dc && OLDC.includes(String(c.color).toLowerCase())) c.color = dc.color; }
  /* ngân sách theo tháng: chuyển ngân sách chung cũ thành ngân sách của tháng hiện tại */
  if (!Object.keys(d.budgets).length && d.budget && (d.budget.total || Object.keys(d.budget.cats || {}).length)) d.budgets[curYM()] = { total: d.budget.total || 0, cats: { ...(d.budget.cats || {}) } };
  for (const p of d.plans) if (p.kind === 'monthly' && !p.budgets) p.budgets = p.budget ? { [curYM()]: p.budget } : {};
  /* bản mới: giữ lại một bản sao dữ liệu TRƯỚC khi cập nhật để sao lưu được */
  if (d.settings.appVer !== APP_VERSION) {
    if (raw && d.setup) { try { localStorage.setItem(KEY + '_truoc_cap_nhat', raw); } catch (e) { } d.settings.newVersionFrom = d.settings.appVer || 'cũ'; }
    d.settings.appVer = APP_VERSION;
  }
  /* thùng rác: tự xoá hẳn sau 30 ngày */
  const lim = addDays(today(), -TRASH_DAYS);
  d.trash = (d.trash || []).filter(x => x.at > lim);
  return d;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(D)); }
  catch (e) { toast('⚠️ Không lưu được dữ liệu! Hãy sao lưu ngay.'); }
}

/* ---------- tra cứu nhanh ---------- */
const catOf = id => D.cats.find(c => c.id === id) || { id: '', name: 'Khác', icon: '📦', color: '#9a8c82', type: 'exp' };
const walOf = id => D.wallets.find(w => w.id === id) || { id: '', name: '—', icon: '·' };
const planOf = id => D.plans.find(p => p.id === id);
const catsOf = type => D.cats.filter(c => c.type === type && !c.hidden);
const txIn = (a, b) => D.txns.filter(t => t.date >= a && t.date <= b);
const sortTx = list => [...list].sort((a, b) => b.date.localeCompare(a.date) || (b.ts || 0) - (a.ts || 0));
function sums(list) { let inc = 0, exp = 0; for (const t of list) { if (t.type === 'inc') inc += t.amt; else if (t.type === 'exp') exp += t.amt; } return { inc, exp, net: inc - exp }; }
function byCat(list, type = 'exp') { const m = {}; for (const t of list) if (t.type === type) m[t.cat] = (m[t.cat] || 0) + t.amt; return m; }

/* ---------- ví ---------- */
function walletMoves(id) {
  const mv = [];
  for (const t of D.txns) {
    if (t.type === 'inc' && t.wallet === id) mv.push([t.date, t.amt]);
    else if (t.type === 'exp' && t.wallet === id) mv.push([t.date, -t.amt]);
    else if (t.type === 'tr') { if (t.wallet === id) mv.push([t.date, -t.amt]); if (t.to === id) mv.push([t.date, t.amt]); }
  }
  for (const x of D.stocks.trades) if (x.wallet === id) mv.push([x.date, tradeCash(x)]);
  for (const x of D.gold.trades) if (x.wallet === id) mv.push([x.date, tradeCash(x)]);
  for (const d of D.debts) {
    if (d.wallet === id) mv.push([d.date, d.kind === 'lend' ? -d.amt : d.amt]);
    for (const p of d.pays || []) if (p.wallet === id) mv.push([p.date, d.kind === 'lend' ? p.amt : -p.amt]);
  }
  return mv;
}
/* tiền (mặt + CK) tại cuối một ngày */
function cashAt(date) { return sum(D.wallets, w => (+w.init || 0) + sum(walletMoves(w.id).filter(m => m[0] <= date), m => m[1])); }
/* dòng tiền 1 tháng: có đầu tháng → thu − chi tiêu − mua tài sản ± vay/trả nợ → còn cuối tháng */
function cashMonth(ym) {
  const [a, b0] = monthRange(ym), b = ym === curYM() ? today() : b0;
  const open = cashAt(addDays(a, -1)), close = cashAt(b);
  const list = txIn(a, b), s = sums(list);
  let inv = 0;
  for (const k of ['stocks', 'gold']) for (const x of D[k].trades) if (x.wallet && x.date >= a && x.date <= b) inv -= tradeCash(x);
  const other = close - open - s.inc + s.exp + inv;   // vay nhận tiền, trả nợ thẳng…
  return { open, close, inc: s.inc, exp: s.exp, inv, other: Math.round(other), cur: ym === curYM() };
}
function walletBal(id) { const w = D.wallets.find(x => x.id === id); return (w ? +w.init || 0 : 0) + sum(walletMoves(id), m => m[1]); }
function walletFlow(id, a, b) { let i = 0, o = 0; for (const [d, v] of walletMoves(id)) if (d >= a && d <= b) { if (v > 0) i += v; else o -= v; } return { in: i, out: o }; }
function tradeCash(x) {
  if (x.side === 'buy') return -(x.qty * x.price);
  if (x.side === 'sell') return x.qty * x.price;
  return 0;
}

/* ---------- giá ---------- */
function lastPrice(kind, key) { const a = (D[kind].prices[key] || []); return a.length ? a[a.length - 1] : null; }
function setPrice(kind, key, price, date = today()) {
  const a = D[kind].prices[key] || (D[kind].prices[key] = []);
  const i = a.findIndex(p => p.date === date);
  if (i >= 0) a[i].price = price; else { a.push({ date, price }); a.sort((x, y) => x.date.localeCompare(y.date)); }
}

/* ---------- cổ phiếu ---------- */
function positions(kind) {
  const P = {};
  const keyOf = x => kind === 'stocks' ? x.sym : x.kind;
  const tr = [...D[kind].trades].sort((a, b) => a.date.localeCompare(b.date) || (a.ts || 0) - (b.ts || 0));
  for (const x of tr) {
    const k = keyOf(x);
    const p = P[k] || (P[k] = { key: k, qty: 0, cost: 0, realized: 0, rz: [], div: 0, n: 0, trades: [] });
    p.n++; p.trades.push(x);
    if (x.side === 'buy') { p.qty += x.qty; p.cost += x.qty * x.price + (x.fee || 0); }
    else if (x.side === 'sell') {
      const avg = p.qty ? p.cost / p.qty : 0, q = Math.min(x.qty, p.qty);
      const r = q * x.price - (x.fee || 0) - (x.tax || 0) - avg * q;
      p.realized += r; p.rz.push({ date: x.date, amt: r }); p.cost -= avg * q; p.qty -= q;
      if (p.qty < 1e-9) { p.qty = 0; p.cost = 0; }
    }
    else if (x.side === 'divs') p.qty += x.qty;
    else if (x.side === 'divc') p.div += x.amt;
  }
  for (const k in P) {
    const p = P[k]; const lp = lastPrice(kind, k);
    p.avg = p.qty ? p.cost / p.qty : 0;
    p.price = lp ? lp.price : p.avg; p.pdate = lp ? lp.date : null;
    p.value = p.qty * p.price; p.pl = p.value - p.cost; p.plPct = p.cost ? p.pl / p.cost * 100 : 0;
  }
  return P;
}
/* ---------- nợ: trả thẳng / trả góp ---------- */
const isInst = d => d.kind === 'borrow' && d.mode === 'inst';
const instTx = d => D.txns.filter(t => t.debt === d.id && t.type === 'exp');
/* số kỳ đã góp = số kỳ góp từ trước + số lần ghi góp trong app */
const instCount = d => (d.prePaid || 0) + instTx(d).length;
function debtLeft(d) {
  let paid = sum(d.pays || [], p => p.amt);
  if (isInst(d)) paid += (d.prePaid || 0) * (d.monthly || 0) + sum(instTx(d), t => t.amt);
  return Math.max(0, d.amt - paid);
}
/* khoản góp còn chạy: chưa tất toán, chưa góp đủ kỳ, còn nợ */
const instActive = d => isInst(d) && !d.settled && instCount(d) < (d.months || 0) && debtLeft(d) > 0;
const debtDone = d => isInst(d) ? !instActive(d) : debtLeft(d) <= 0;

function netWorth() {
  const w = sum(D.wallets, x => walletBal(x.id));
  const sp = Object.values(positions('stocks')), gp = Object.values(positions('gold'));
  const st = sum(sp, p => p.value), gd = sum(gp, p => p.value);
  let recv = 0, pay = 0;
  for (const d of D.debts) { const r = debtLeft(d); if (d.kind === 'lend') recv += r; else pay += r; }
  return { w, st, gd, recv, pay, total: w + st + gd + recv - pay, stPL: sum(sp, p => p.pl), stCost: sum(sp, p => p.cost), gdPL: sum(gp, p => p.pl), gdCost: sum(gp, p => p.cost), sp, gp };
}
function snapNW() { D.nwHist[curYM()] = Math.round(netWorth().total); }

/* ---------- ngân sách theo tháng ----------
   Tháng chưa tự đặt thì dùng ngân sách của tháng gần nhất trước nó đã đặt. */
function budgetFor(ym) {
  const ks = Object.keys(D.budgets || {}).filter(k => k <= ym).sort(), k = ks[ks.length - 1];
  const b = k ? D.budgets[k] : { total: 0, cats: {} };
  return { total: b.total || 0, cats: b.cats || {}, from: k || null, own: k === ym };
}
/* lấy ngân sách tháng ym để sửa: nếu tháng đó chưa đặt riêng thì chép từ tháng đang dùng */
function budgetEdit(ym) {
  if (!D.budgets[ym]) { const b = budgetFor(ym); D.budgets[ym] = { total: b.total, cats: { ...b.cats } }; }
  return D.budgets[ym];
}
function planBudget(p, ym = curYM()) {
  if (!p) return 0;
  if (p.kind !== 'monthly') return p.budget || 0;
  const bs = p.budgets || {}, ks = Object.keys(bs).filter(k => k <= ym).sort();
  return ks.length ? bs[ks[ks.length - 1]] : 0;
}
const planBudgetFrom = (p, ym) => { const ks = Object.keys(p.budgets || {}).filter(k => k <= ym).sort(); return ks[ks.length - 1] || null; };

/* ---------- ngân sách ---------- */
function budgetInfo(ym) {
  const [a, b] = monthRange(ym);
  const list = txIn(a, b).filter(t => t.type === 'exp');
  const spent = sum(list, t => t.amt);
  const isCur = ym === curYM();
  const days = dim(ym);
  const day = isCur ? new Date().getDate() : (ym < curYM() ? days : 0);
  const forecast = isCur && day ? spent / day * days : spent;
  const total = budgetFor(ym).total;
  const td = today();
  const todaySpent = isCur ? sum(list.filter(t => t.date === td), t => t.amt) : 0;
  const daysLeft = isCur ? days - day + 1 : 0;
  const allowance = daysLeft ? (total - (spent - todaySpent)) / daysLeft : 0;
  return { spent, byC: byCat(list), forecast, days, day, total, left: total - spent, daysLeft, todaySpent, allowance, todayLeft: allowance - todaySpent, pct: pct(spent, total) };
}
const barColor = p => p >= 100 ? 'var(--exp)' : p >= 80 ? 'var(--warn)' : 'var(--inc)';

/* ---------- dự định ---------- */
function planRange(p, ym) { return p.kind === 'monthly' ? monthRange(ym) : [p.start || '0000-01-01', p.end || '9999-12-31']; }
function planTx(p, ym) { const [a, b] = planRange(p, ym); return D.txns.filter(t => t.plan === p.id && t.type === 'exp' && t.date >= a && t.date <= b); }
function planActive(p) { if (p.kind === 'monthly') return !p.archived; return !p.archived && (!p.end || p.end >= today()); }

/* ---------- định kỳ ---------- */
function nextRecur(r) {
  const d = parseD(r.next);
  if (r.freq === 'w') { d.setDate(d.getDate() + 7); return toISO(d); }
  const nd = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  const last = new Date(nd.getFullYear(), nd.getMonth() + 1, 0).getDate();
  nd.setDate(Math.min(r.day || d.getDate(), last));
  return toISO(nd);
}
function processRecur() {
  const t = today(); let n = 0;
  for (const r of D.recur) {
    if (!r.active) continue;
    let guard = 0;
    while (r.next <= t && guard++ < 200) {
      D.txns.push({ id: uid(), ts: Date.now() + n, type: r.type, amt: r.amt, cat: r.cat, wallet: r.wallet, to: r.to || '', date: r.next, note: r.note || '', plan: r.plan || '', person: r.person || '', rid: r.id });
      n++; r.next = nextRecur(r);
    }
  }
  return n;
}

/* ---------- học thói quen ---------- */
/* ① bữa ăn: ghi chú dạng "Ăn sáng · Phở" */
const MEALS = [['Ăn sáng', '🌅'], ['Ăn trưa', '🌞'], ['Ăn tối', '🌙']];
const MEAL_RE = /^(Ăn sáng|Ăn trưa|Ăn tối)(?:\s*·\s*|$)/;
function splitMeal(note) { const m = (note || '').match(MEAL_RE); return m ? { meal: m[1], note: note.slice(m[0].length).trim() } : { meal: '', note: note || '' }; }
function learnTx(t) {
  const L = D.learn;
  const nn = splitMeal(t.note).note.trim();
  if (nn) {
    const m = L.notes[t.cat] || (L.notes[t.cat] = {});
    m[nn] = (m[nn] || 0) + 1;
    const k = normWords(nn).split(' ').slice(0, 3).join(' ');
    if (k.length >= 2) L.kw[k] = t.cat;
  }
  if (t.person) L.persons[t.person] = (L.persons[t.person] || 0) + 1;
}
const topKeys = (m, n) => Object.entries(m || {}).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]);

/* ---------- thùng rác ---------- */
function trashTx(ids) {
  const set = new Set(ids), out = D.txns.filter(t => set.has(t.id) && !t.link);
  D.txns = D.txns.filter(t => !out.includes(t));
  for (const t of out) D.trash.push({ t, at: today() });
  return out;
}
function restoreTx(ids) {
  const set = new Set(ids), back = D.trash.filter(x => set.has(x.t.id));
  D.trash = D.trash.filter(x => !back.includes(x));
  for (const x of back) D.txns.push(x.t);
  return back.length;
}

/* ---------- lãi/lỗ theo thời gian (theo các lần cập nhật giá) ---------- */
function plSeries(kind, key) {
  const tr = D[kind].trades.filter(x => (kind === 'stocks' ? x.sym : x.kind) === key).sort((a, b) => a.date.localeCompare(b.date) || (a.ts || 0) - (b.ts || 0));
  const prices = (D[kind].prices[key] || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  return prices.map(pr => {
    let qty = 0, cost = 0;
    for (const x of tr) {
      if (x.date > pr.date) break;
      if (x.side === 'buy') { qty += x.qty; cost += x.qty * x.price + (x.fee || 0); }
      else if (x.side === 'sell') { const avg = qty ? cost / qty : 0, q = Math.min(x.qty, qty); cost -= avg * q; qty -= q; }
      else if (x.side === 'divs') qty += x.qty;
    }
    return { date: pr.date, pl: qty * pr.price - cost, qty };
  }).filter(p => p.qty > 0);
}

/* ---------- chi phí cố định theo kỳ lương ---------- */
/* Kỳ mới bắt đầu khi có khoản thu "Lương" cách đợt trước ≥ 15 ngày */
function salaryStarts() {
  const s = D.txns.filter(t => t.type === 'inc' && t.cat === 'c_luong').map(t => t.date).sort();
  const out = [];
  for (const d of s) if (!out.length || daysBetween(out[out.length - 1], d) >= 15) out.push(d);
  return out;
}
function curCycle() {
  const st = salaryStarts().filter(d => d <= today());
  if (!st.length) return { start: curYM() + '-01', bySalary: false, starts: [] };
  return { start: st[st.length - 1], bySalary: true, starts: st };
}
const fixedKw = f => normWords(f.name).replace(/^tien /, '');
function fixedMatch(f, t) {
  if (t.type !== 'exp') return false;
  if (f.debt) return t.debt === f.debt;
  if (t.debt) return false;
  if (t.fixed) return t.fixed === f.id;
  if (t.cat !== f.cat) return false;
  if (D.fixed.filter(x => x.cat === f.cat).length === 1) return true;
  const kw = fixedKw(f);
  return !!kw && normWords(t.note).includes(kw);
}
const isFixedTx = t => t.type === 'exp' && (!!t.debt || D.fixed.some(f => fixedMatch(f, t)));
function lastFixedAmt(f) {
  let best = null;
  for (const t of D.txns) if (fixedMatch(f, t) && (!best || t.date > best.date)) best = t;
  return best ? best.amt : 0;
}
function fixedStatus() {
  const c = curCycle(), td = today();
  const list = D.txns.filter(t => t.type === 'exp' && t.date >= c.start && t.date <= td);
  const items = D.fixed.map(f => {
    const m = list.filter(t => fixedMatch(f, t)).sort((a, b) => a.date.localeCompare(b.date));
    const est = f.mode === 'var' ? (lastFixedAmt(f) || f.amt) : f.amt;
    return { f, m, paid: sum(m, t => t.amt), done: m.length > 0, est, date: m.length ? m[m.length - 1].date : null };
  });
  /* khoản trả góp: hiện khi còn chạy, hoặc đã góp kỳ cuối trong kỳ lương này */
  for (const d of D.debts) {
    if (!isInst(d)) continue;
    const m = list.filter(t => t.debt === d.id).sort((a, b) => a.date.localeCompare(b.date));
    if (!instActive(d) && !m.length) continue;
    const f = { id: 'debt:' + d.id, debt: d.id, name: 'Góp ' + d.person, icon: '💳', cat: 'c_tragop', mode: 'fixed', amt: d.monthly || 0 };
    items.push({ f, m, paid: sum(m, t => t.amt), done: m.length > 0, est: d.monthly || 0, date: m.length ? m[m.length - 1].date : null, inst: { k: instCount(d), n: d.months, left: debtLeft(d), over: !instActive(d) } });
  }
  const due = sum(items.filter(i => !i.done), i => i.est);
  return { cycle: c, items, due, paid: sum(items, i => i.paid), total: sum(items, i => i.est), nDone: items.filter(i => i.done).length, allDone: items.length > 0 && items.every(i => i.done), days: daysBetween(c.start, td) };
}
const fixedSpentIn = (a, b) => sum(D.txns.filter(t => t.date >= a && t.date <= b && isFixedTx(t)), t => t.amt);

/* gợi ý nút 1 chạm từ thói quen (90 ngày) */
function suggestTpl(n = 4) {
  const from = addDays(today(), -90), m = {};
  for (const t of D.txns) {
    if (t.type !== 'exp' || t.date < from || t.link || t.adj || t.debt) continue;
    const k = t.cat + '|' + (t.note || '');
    const g = m[k] || (m[k] = { cat: t.cat, note: t.note || '', amts: {}, wallets: {}, plan: t.plan || '', person: t.person || '', c: 0 });
    g.c++; g.amts[t.amt] = (g.amts[t.amt] || 0) + 1; g.wallets[t.wallet] = (g.wallets[t.wallet] || 0) + 1;
  }
  const have = new Set(D.tpl.map(x => x.cat + '|' + (x.note || '')));
  return Object.entries(m).filter(([k, v]) => v.c >= 2 && !have.has(k)).sort((a, b) => b[1].c - a[1].c).slice(0, n)
    .map(([, v]) => ({ cat: v.cat, note: v.note, amt: +topKeys(v.amts, 1)[0], wallet: topKeys(v.wallets, 1)[0], plan: v.plan, person: v.person, type: 'exp', sug: true }));
}
function oneTapList() {
  const pins = D.tpl.filter(x => x.pin).slice(0, 4);
  return pins.concat(suggestTpl(4 - pins.length));
}
const tplLabel = x => x.note || catOf(x.cat).name;
