'use strict';
/* ---------- tiện ích chung ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
const toISO = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => toISO(new Date());
const ymOf = s => s.slice(0, 7);
const curYM = () => ymOf(today());
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return toISO(d); };
const addMonths = (ym, k) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + k, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
const dim = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); };
const monthRange = ym => [ym + '-01', ym + '-' + pad(dim(ym))];
const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const WDF = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
const mLabel = ym => 'Tháng ' + Number(ym.slice(5)) + '/' + ym.slice(0, 4);
const mShort = ym => 'T' + Number(ym.slice(5));
const dm = s => s.slice(8, 10) + '/' + s.slice(5, 7);
const dmy = s => dm(s) + '/' + s.slice(0, 4);
const dayLabel = s => {
  const t = today();
  if (s === t) return 'Hôm nay · ' + dm(s);
  if (s === addDays(t, -1)) return 'Hôm qua · ' + dm(s);
  return WD[parseD(s).getDay()] + ' · ' + dm(s);
};
const daysBetween = (a, b) => Math.round((parseD(b) - parseD(a)) / 864e5);
const weekStart = s => { const d = parseD(s); const w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return toISO(d); };

const nf = new Intl.NumberFormat('vi-VN');
const money = n => nf.format(Math.round(n || 0));
const vnd = n => money(n) + ' ₫';
const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + money(Math.abs(n));
function trimNum(x) { return String(Math.round(x * 100) / 100).replace('.', ','); }
/* số tiền rút gọn: 1,25tr · 850k · 2,1 tỷ */
function short(n) {
  n = Math.round(n || 0);
  const a = Math.abs(n), s = n < 0 ? '−' : '';
  if (a >= 1e9) return s + trimNum(a / 1e9) + ' tỷ';
  if (a >= 1e6) return s + trimNum(a / 1e6) + 'tr';
  if (a >= 1e3) return s + Math.round(a / 1e3) + 'k';
  return s + a;
}
const shortS = n => (n > 0 ? '+' : '') + short(n);
const pct = (a, b) => (b ? a / b * 100 : 0);
const pctS = x => (Math.round(x * 10) / 10).toString().replace('.', ',') + '%';
const pct0 = x => Math.round(x) + '%';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cap1 = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

/* bỏ dấu tiếng Việt, giữ nguyên độ dài chuỗi (từng ký tự) */
function normChar(c) {
  if (c === 'đ' || c === 'Đ') return 'd';
  const r = c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  return r.length === 1 ? r : c.toLowerCase().slice(0, 1) || ' ';
}
function norm(s) { let o = ''; for (const c of String(s || '')) o += normChar(c); return o; }
function normWords(s) { return norm(s).replace(/[^a-z0-9]+/g, ' ').trim(); }
const hasWord = (n, k) => (' ' + n + ' ').includes(' ' + k + ' ');

const numVal = el => Number(String(el.value || '').replace(/[^\d]/g, '')) || 0;
const fmtInputNum = v => v ? money(v) : '';
const sum = (arr, f = x => x) => arr.reduce((a, x) => a + f(x), 0);
const groupBy = (arr, f) => { const m = {}; for (const x of arr) { const k = f(x); (m[k] || (m[k] = [])).push(x); } return m; };
const hexA = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0');
