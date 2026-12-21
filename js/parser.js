'use strict';
/* ---------- hiểu câu nói/gõ tiếng Việt (không dùng AI) ---------- */
const KW = {
  c_an: ['an', 'pho', 'com', 'bun', 'mi', 'mien', 'chao', 'banh mi', 'lau', 'nuong', 'nhau', 'do an', 'an sang', 'an trua', 'an toi', 'an vat', 'kfc', 'pizza', 'grabfood', 'shopeefood', 'hu tieu', 'banh', 'xoi', 'bun bo', 'com tam', 'oc', 'buffet', 'an com'],
  c_cafe: ['cafe', 'ca phe', 'cf', 'coffee', 'highlands', 'starbucks', 'tra sua', 'phuc long', 'cong', 'katinat', 'tra', 'nuoc', 'sinh to', 'nuoc ep'],
  c_cho: ['di cho', 'cho', 'sieu thi', 'bach hoa', 'winmart', 'coop', 'rau', 'thit', 'trai cay', 'hoa qua', 'gao', 'trung'],
  c_dichuyen: ['grab', 'taxi', 'xe om', 'be', 'gui xe', 've xe', 'bus', 'xanh sm', 'giu xe', 'phi gui xe', 'cau duong', 'tau'],
  c_xang: ['xang', 'do xang', 'rua xe', 'sua xe', 'thay nhot', 'bao duong'],
  c_nha: ['tien nha', 'thue nha', 'nha tro', 'tien phong'],
  c_diennuoc: ['tien dien', 'tien nuoc', 'dien nuoc', 'dien', 'gas'],
  c_dt: ['dien thoai', 'nap the', 'internet', 'wifi', '4g', '5g', 'cuoc', 'nap dt', 'icloud'],
  c_muasam: ['mua', 'quan ao', 'giay', 'ao', 'quan', 'shopee', 'lazada', 'tiki', 'tiktok shop', 'dep', 'tui', 'my pham'],
  c_giaitri: ['phim', 'cgv', 'game', 'karaoke', 'netflix', 'spotify', 'youtube', 'du lich', 'bar', 'xem phim'],
  c_thethao: ['pickleball', 'cau long', 'gym', 'boi', 'da bong', 'tennis', 'san', 'yoga', 'the thao', 'bong', 'vot'],
  c_suckhoe: ['thuoc', 'kham', 'benh vien', 'nha khoa', 'vitamin', 'bac si', 'xet nghiem'],
  c_giadinh: ['gui me', 'gui bo', 'bo me', 'gia dinh', 'cho me', 'cho bo', 'con'],
  c_qua: ['qua', 'sinh nhat', 'mung', 'dam cuoi', 'dam hieu', 'phong bi', 'li xi'],
  c_hoc: ['hoc', 'sach', 'khoa hoc', 'hoc phi'],
  c_tragop: ['gop', 'tra gop', 'tien gop', 'gop xe', 'gop dien thoai'],
  c_luong: ['luong', 'nhan luong'],
  c_hh: ['hoa hong', 'hh', 'commission'],
  c_thuong: ['thuong', 'kpi', 'bonus'],
  c_dautu: ['co tuc', 'lai', 'lai suat', 'dau tu'],
  c_duoccho: ['duoc cho', 'duoc tang', 'li xi', 'mung tuoi', 'me cho', 'bo cho'],
};
const INC_WORDS = ['nhan', 'luong', 'thuong', 'hoa hong', 'hh', 'duoc cho', 'duoc tang', 'co tuc', 'thu nhap', 'tien ve', 'mung tuoi', 'commission', 'bonus'];
const BANK_WORDS = ['chuyen khoan', 'ck', 'ckhoan', 'bank', 'banking', 'the', 'qr', 'quet qr', 'ngan hang', 'momo', 'vi dien tu', 'zalopay'];
const CASH_WORDS = ['tien mat', 'tm', 'cash'];
const KIN_ORIG = ['anh', 'chị', 'em', 'cô', 'chú', 'bác', 'ông', 'bà', 'bạn', 'cậu', 'dì', 'thím', 'mợ'];
const KIN_SOLO = [['me', 'mẹ'], ['bo', 'bố'], ['vo', 'vợ'], ['chong', 'chồng']];
const FILLER = ['bang', 'het', 'khoang', 'tra', 'chi', 'cho', 've', 'luc', 'nay'];

/* Tìm vị trí từ khoá (theo ranh giới từ) trên chuỗi đã chuẩn hoá */
function findWord(n, k, from = 0) {
  let i = n.indexOf(k, from);
  while (i >= 0) {
    const a = i === 0 || !/[a-z0-9]/.test(n[i - 1]);
    const b = i + k.length >= n.length || !/[a-z0-9]/.test(n[i + k.length]);
    if (a && b) return i;
    i = n.indexOf(k, i + 1);
  }
  return -1;
}

function parseAmount(n) {
  let m;
  // 1tr, 1tr5, 1,5tr, 1.5tr, 1 triệu 2, 1 triệu rưỡi, 1 triệu 5 trăm, 1 triệu 50 nghìn, 2 củ
  m = /(\d+(?:[.,]\d+)?)\s*(trieu|tr|cu|m)(?![a-z])/.exec(n);
  if (m) {
    let v = parseFloat(m[1].replace(',', '.')) * 1e6, len = m[0].length;
    const rest = n.slice(m.index + len);
    let r;
    if ((r = /^\s*ruoi(?![a-z])/.exec(rest))) { v += 5e5; len += r[0].length; }                                         // rưỡi = nửa triệu
    else if ((r = /^\s*(\d{1,3})\s*tram(?![a-z])(?:\s*(?:nghin|ngan|k)(?![a-z]))?/.exec(rest))) { v += +r[1] * 1e5; len += r[0].length; } // 5 trăm (nghìn)
    else if ((r = /^\s*(\d{1,3})\s*(?:nghin|ngan|k)(?![a-z])/.exec(rest))) { v += +r[1] * 1e3; len += r[0].length; }      // 50 nghìn
    else if ((r = /^\s*(\d{1,3})(?![\d.,])/.exec(rest))) {                                                                  // 1 chữ số = trăm nghìn, 2 = chục nghìn, 3 = nghìn
      const d = r[1]; v += d.length === 1 ? +d * 1e5 : d.length === 2 ? +d * 1e4 : +d * 1e3; len += r[0].length;
    }
    return { amt: Math.round(v), i: m.index, len };
  }
  // 2 trăm, 5 trăm rưỡi
  m = /(\d+)\s*tram(?![a-z])(\s*ruoi)?/.exec(n);
  if (m) return { amt: +m[1] * 1e5 + (m[2] ? 5e4 : 0), i: m.index, len: m[0].length };
  // 45k, 45 nghìn, 45 ngàn, 1.5k
  m = /(\d+(?:[.,]\d+)?)\s*(nghin|ngan|k|n)(?![a-z])/.exec(n);
  if (m) {
    const raw = m[1];
    const v = /^\d{1,3}([.,]\d{3})+$/.test(raw) ? Number(raw.replace(/[.,]/g, '')) : parseFloat(raw.replace(',', '.'));
    return { amt: Math.round(v * 1000), i: m.index, len: m[0].length };
  }
  // 45.000 / 45000 / 45 (=> 45k)
  m = /\d{1,3}(?:[.,]\d{3})+|\d+/.exec(n);
  if (m) {
    let v = Number(m[0].replace(/[.,]/g, ''));
    if (v > 0 && v < 1000) v *= 1000;
    return { amt: v, i: m.index, len: m[0].length };
  }
  return null;
}

function parseDateIn(n) {
  const t = today();
  const simple = [['hom nay', 0], ['hom qua', -1], ['hom kia', -2], ['sang nay', 0], ['trua nay', 0], ['chieu nay', 0], ['toi nay', 0], ['toi qua', -1], ['dem qua', -1]];
  for (const [k, off] of simple) { const i = findWord(n, k); if (i >= 0) return { date: addDays(t, off), i, len: k.length }; }
  let m = /(\d{1,2})\s*\/\s*(\d{1,2})(?:\s*\/\s*(\d{2,4}))?/.exec(n);
  if (m) {
    let y = m[3] ? +m[3] : new Date().getFullYear(); if (y < 100) y += 2000;
    const d = new Date(y, +m[2] - 1, +m[1]);
    if (!m[3] && toISO(d) > t) d.setFullYear(y - 1);
    if (!isNaN(d)) return { date: toISO(d), i: m.index, len: m[0].length };
  }
  m = /(thu\s*([2-7]|hai|ba|tu|nam|sau|bay)|chu nhat|cn)(?![a-z])/.exec(n);
  if (m) {
    const map = { hai: 2, ba: 3, tu: 4, nam: 5, sau: 6, bay: 7 };
    let wd = m[1] === 'chu nhat' || m[1] === 'cn' ? 0 : (+(m[2]) || map[m[2]]) - 1;
    const d = parseD(t); let back = (d.getDay() - wd + 7) % 7;
    return { date: addDays(t, -back), i: m.index, len: m[0].length };
  }
  return null;
}

function splitItems(text) {
  return text.split(/(?:,(?!\d)|[;\n])+|\s+(?:và|va|rồi|roi|với|voi)\s+(?=[^\d]*\d)/i).map(s => s.trim()).filter(Boolean);
}

function parseOne(orig, ctx) {
  const n = norm(orig);
  const mask = new Array(orig.length).fill(false);
  const cut = (i, len) => { for (let k = i; k < i + len && k < mask.length; k++) mask[k] = true; };
  const r = { type: 'exp', amt: 0, cat: '', wallet: ctx.wallet, date: ctx.date || today(), note: '', plan: '', person: '' };

  const dt = parseDateIn(n);
  if (dt) { r.date = dt.date; cut(dt.i, dt.len); ctx.date = dt.date; }
  // ví
  for (const k of BANK_WORDS) { const i = findWord(n, k); if (i >= 0) { r.wallet = 'bank'; cut(i, k.length); ctx.wallet = 'bank'; break; } }
  for (const k of CASH_WORDS) { const i = findWord(n, k); if (i >= 0) { r.wallet = 'cash'; cut(i, k.length); ctx.wallet = 'cash'; break; } }
  // số tiền (bỏ qua phần ngày đã cắt)
  const n2 = [...n].map((c, i) => mask[i] ? ' ' : c).join('');
  const am = parseAmount(n2);
  if (am) { r.amt = am.amt; cut(am.i, am.len); }
  // thu hay chi
  if (INC_WORDS.some(k => findWord(n, k) >= 0)) r.type = 'inc';
  // người
  const known = Object.keys(D.learn.persons || {}).sort((a, b) => b.length - a.length);
  for (const p of known) { const i = findWord(n, norm(p)); if (i >= 0) { r.person = p; cut(i, p.length); break; } }
  if (!r.person) {
    const lo = orig.toLowerCase();
    const pm = new RegExp('(^|\\s)(' + KIN_ORIG.join('|') + ')\\s+([^\\s\\d,.;]+)', 'u').exec(lo);
    if (pm && !['nay', 'qua', 'kia', 'ấy', 'ta'].includes(pm[3]) && lo.length === orig.length) {
      const st = pm.index + pm[1].length, len = pm[2].length + 1 + pm[3].length;
      const word = orig.substr(st, len).replace(/\s+/, ' ');
      r.person = word.charAt(0).toLowerCase() + word.slice(1);
      cut(st, len);
    }
  }
  if (!r.person) for (const [k, label] of KIN_SOLO) if (findWord(n, 'gui ' + k) >= 0 || findWord(n, 'cho ' + k) >= 0) { r.person = label; break; }
  // dự định
  for (const p of D.plans) { if (!planActive(p)) continue; const k = normWords(p.name); if (k && findWord(n, k) >= 0) { r.plan = p.id; break; } }
  // khoản trả góp đang chạy (theo tên khoản nợ)
  if (r.type === 'exp') for (const d of D.debts) { if (!instActive(d)) continue; const k = normWords(d.person); if (k && findWord(n, k) >= 0 && (findWord(n, 'gop') >= 0 || findWord(n, 'tra gop') >= 0)) { r.debt = d.id; r.cat = 'c_tragop'; break; } }
  // danh mục
  if (!r.debt) r.cat = guessCat(normWords(n), r.type);
  if (!r.cat && r.plan) r.cat = planOf(r.plan).cat || '';
  if (!r.cat) r.cat = r.type === 'inc' ? 'c_khacthu' : 'c_khac';
  // ghi chú = phần còn lại
  let note = [...orig].map((c, i) => mask[i] ? ' ' : c).join('').replace(/[.,;:!?]+/g, ' ').replace(/\s+/g, ' ').trim();
  const words = note.split(' ').filter(w => !FILLER.includes(norm(w)));
  while (words.length && ['nhan', 'chi', 'mua', 'tra', 'cho'].includes(norm(words[0])) && words.length > 1) words.shift();
  note = words.join(' ').trim();
  if (r.type === 'inc' && norm(note).startsWith('nhan ')) note = note.slice(5);
  r.note = cap1(note).slice(0, 60);
  return r;
}

function guessCat(nw, type) {
  // học từ thói quen trước
  let best = '', bl = 0;
  for (const [k, c] of Object.entries(D.learn.kw || {})) {
    const cc = D.cats.find(x => x.id === c && x.type === type && !x.hidden);
    if (cc && k.length > bl && hasWord(nw, k)) { best = c; bl = k.length; }
  }
  if (best) return best;
  for (const c of D.cats) {
    if (c.type !== type || c.hidden) continue;
    const kws = (KW[c.id] || []).concat([normWords(c.name)]);
    for (const k of kws) if (k.length > bl && hasWord(nw, k)) { best = c.id; bl = k.length; }
  }
  return best;
}

function parseText(text) {
  const ctx = { wallet: D.settings.lastWallet || 'cash', date: today() };
  return splitItems(text).map(s => parseOne(s, ctx)).filter(r => r.amt > 0);
}
