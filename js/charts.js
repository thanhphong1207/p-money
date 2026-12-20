'use strict';
/* ---------- biểu đồ SVG ---------- */
function donut(items, size = 180, sw = 4.6) {
  const tot = sum(items, i => i.v) || 1;
  let off = 0, s = `<circle r="15.9155" cx="18" cy="18" fill="none" stroke="#f8e6d6" stroke-width="${sw}"/>`;
  for (const i of items) {
    const p = i.v / tot * 100; if (p <= 0) continue;
    const gap = items.length > 1 ? Math.min(.6, p / 3) : 0;
    s += `<circle r="15.9155" cx="18" cy="18" fill="none" stroke="${i.color}" stroke-width="${sw}" stroke-dasharray="${p - gap} ${100 - p + gap}" stroke-dashoffset="${-off}" transform="rotate(-90 18 18)"/>`;
    off += p;
  }
  return `<svg viewBox="0 0 36 36" width="${size}" height="${size}">${s}</svg>`;
}
function ring(p, color, size = 130) {
  p = clamp(p, 0, 100);
  return `<svg viewBox="0 0 36 36" width="${size}" height="${size}"><circle r="15.9155" cx="18" cy="18" fill="none" stroke="#f8e6d6" stroke-width="3.6"/><circle r="15.9155" cx="18" cy="18" fill="none" stroke="${color}" stroke-width="3.6" stroke-linecap="round" stroke-dasharray="${p} ${100 - p}" transform="rotate(-90 18 18)"/></svg>`;
}
/* cột đôi thu/chi */
function bars2(rows) {
  const W = 320, H = 128, pb = 18, top = 14;
  const max = Math.max(1, ...rows.flatMap(r => [r.a, r.b]));
  const gw = W / rows.length, bw = Math.min(14, gw / 3);
  let s = '';
  rows.forEach((r, i) => {
    const x = i * gw + gw / 2;
    const ha = (H - pb - top) * r.a / max, hb = (H - pb - top) * r.b / max;
    s += `<rect x="${x - bw - 1}" y="${H - pb - ha}" width="${bw}" height="${Math.max(ha, 1)}" rx="3" fill="#3d9b6a"/>`;
    s += `<rect x="${x + 1}" y="${H - pb - hb}" width="${bw}" height="${Math.max(hb, 1)}" rx="3" fill="#e0574f"/>`;
    s += `<text x="${x}" y="${H - 4}" font-size="10.5" text-anchor="middle" fill="#a08877" ${r.on ? 'font-weight="800" fill="#3a2a20"' : ''}>${r.label}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" width="100%">${s}</svg>`;
}
/* cột đơn có nhãn giá trị */
function bars1(rows, hiIndex = -1) {
  const W = 320, H = 118, pb = 16, top = 16;
  const max = Math.max(1, ...rows.map(r => r.v));
  const gw = W / rows.length, bw = Math.min(40, gw * .62);
  let s = '';
  rows.forEach((r, i) => {
    const x = i * gw + gw / 2, h = (H - pb - top) * r.v / max;
    const hi = i === hiIndex || r.on;
    s += `<rect x="${x - bw / 2}" y="${H - pb - Math.max(h, 2)}" width="${bw}" height="${Math.max(h, 2)}" rx="6" fill="${r.v ? (hi ? '#f0843f' : '#f9c49b') : '#f3e1d1'}"/>`;
    if (r.v) s += `<text x="${x}" y="${H - pb - h - 4}" font-size="10.5" text-anchor="middle" font-weight="800" fill="#3a2a20">${short(r.v)}</text>`;
    s += `<text x="${x}" y="${H - 3}" font-size="10" text-anchor="middle" fill="#a08877">${r.label}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" width="100%">${s}</svg>`;
}
/* chi theo ngày trong tháng */
function dailyBars(vals, days, limit, todayIdx) {
  const W = 320, H = 96, pb = 14;
  const max = Math.max(1, limit || 0, ...vals);
  const gw = W / days, bw = Math.max(3, gw * .62);
  let s = '';
  for (let i = 0; i < days; i++) {
    const v = vals[i];
    const x = i * gw + (gw - bw) / 2;
    if (v == null) { s += `<rect x="${x}" y="${H - pb - 2}" width="${bw}" height="2" rx="1" fill="#f3e1d1"/>`; continue; }
    const h = Math.max(2, (H - pb - 8) * v / max);
    s += `<rect x="${x}" y="${H - pb - h}" width="${bw}" height="${h}" rx="2" fill="${limit && v > limit ? '#e0574f' : '#f7a76c'}"${i === todayIdx ? ' stroke="#3a2a20" stroke-width=".8"' : ''}/>`;
  }
  if (limit) {
    const y = H - pb - (H - pb - 8) * limit / max;
    s += `<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="#a08877" stroke-dasharray="3 3" stroke-width="1"/>`;
  }
  s += `<text x="2" y="${H - 2}" font-size="9" fill="#a08877">1</text><text x="${W / 2}" y="${H - 2}" font-size="9" text-anchor="middle" fill="#a08877">15</text><text x="${W - 2}" y="${H - 2}" font-size="9" text-anchor="end" fill="#a08877">${days}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%">${s}</svg>`;
}
/* đường tài sản */
function lineChart(pts) {
  const W = 320, H = 86;
  if (pts.length < 2) return '';
  const vs = pts.map(p => p.v), mn = Math.min(...vs), mx = Math.max(...vs), rg = (mx - mn) || 1;
  const xy = pts.map((p, i) => [6 + i * (W - 12) / (pts.length - 1), 8 + (H - 26) * (1 - (p.v - mn) / rg)]);
  const line = xy.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ');
  let s = `<path d="M${xy[0].join(',')} L${line} L${xy[xy.length - 1][0]},${H - 16} L${xy[0][0]},${H - 16}Z" fill="#3d9b6a22"/><polyline points="${line}" fill="none" stroke="#3d9b6a" stroke-width="2.2" stroke-linejoin="round"/>`;
  const step = Math.ceil(pts.length / 6);
  pts.forEach((p, i) => { if (i % step === 0 || i === pts.length - 1) s += `<text x="${xy[i][0]}" y="${H - 3}" font-size="9" text-anchor="middle" fill="#a08877">${p.label}</text>`; });
  return `<svg viewBox="0 0 ${W} ${H}" width="100%">${s}</svg>`;
}
/* thanh xếp hạng */
function rankBars(rows, opt = {}) {
  const max = Math.max(1, ...rows.map(r => r.v));
  return `<div class="top5">${rows.map((r, i) => `<button class="tr" ${r.act || ''}>${opt.rank !== false ? `<span class="rk ${i < 3 ? 'r' + (i + 1) : ''}">${i + 1}</span>` : ''}${r.icon ? `<span class="te">${r.icon}</span>` : ''}${r.wl ? `<span class="wl">${r.wl}</span>` : ''}<div class="tb ${opt.cls || ''}"><i style="width:${Math.max(3, r.v / max * 100)}%"></i><span>${esc(r.label || '')}</span></div><b class="${opt.amtCls || 'exp'}">${short(r.v)}</b></button>`).join('')}</div>`;
}
