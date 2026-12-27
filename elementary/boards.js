/* 白板繪圖。每個函式收一份資料，回傳 SVG（或 HTML）字串。有 drag 的圖，x 是拉桿的位置。 */
const BOARDS = {};
const T = (x, y, t, s = 19, a = 'middle', st = '') => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="${a}" style="${st}">${t}</text>`;
const HALO = 'paint-order:stroke;stroke:var(--board);stroke-width:5px', THIN = 'font-weight:500';
const FILL = { on: 'var(--hit)', cut: 'color-mix(in srgb,var(--a) 42%,var(--board))', add: 'color-mix(in srgb,var(--ok) 40%,var(--board))', keep: 'color-mix(in srgb,var(--b) 32%,var(--board))', soft: 'var(--soft)', none: 'none', board: 'var(--board)' };
const svg = (w, h, s) => `<svg viewBox="0 0 ${+w.toFixed(1)} ${+h.toFixed(1)}" aria-hidden="true">${s}</svg>`;
const box = (x, y, w, h, f, r = 0, sw = 2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" style="fill:${FILL[f] || f};stroke:var(--ink)" stroke-width="${sw}"/>`;
const ln = (d, c = 'ink', w = 2.5, x = '') => `<path d="${d}" style="fill:none;stroke:var(--${c})" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${x}/>`;
const DASH = 'stroke-dasharray="6 5"', RAD = Math.PI / 180;
const pg = (pts, f = 'keep', w = 3, op = 1) => `<path d="M${pts.map(p => p.map(n => +n.toFixed(1)).join(' ')).join('L')}Z" style="fill:${FILL[f] || f};stroke:var(--ink)" fill-opacity="${op}" stroke-width="${w}" stroke-linejoin="round"/>`;
const dot = (x, y, c = 'c', r = 7) => `<circle cx="${x}" cy="${y}" r="${r}" style="fill:var(--${c});stroke:var(--ink)" stroke-width="2"/>`;
/* 把一群點縮放到指定的框裡，回傳換算函式 */
const fit = (pts, w, h, px, py) => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), dx = Math.max(...xs) - x0, dy = Math.max(...ys) - y0, k = Math.min(w / dx, h / dy); return { k, w: dx * k + 2 * px, h: dy * k + 2 * py, f: ([x, y]) => [px + (x - x0) * k, py + (y - y0) * k] }; };

/* ---- 三角形 ---- */
/* 由兩個底角或三邊長算出三個頂點，y 向下 */
const byAng = (A, B) => { const c = 100, C = 180 - A - B, b = c * Math.sin(B * RAD) / Math.sin(C * RAD); return [[0, 0], [c, 0], [b * Math.cos(A * RAD), -b * Math.sin(A * RAD)]]; };
const bySide = (a, b, c) => { const x = (b * b + c * c - a * a) / (2 * c); return [[0, 0], [c, 0], [x, -Math.sqrt(Math.max(0, b * b - x * x))]]; };
/* q 是畫面座標的三個頂點。side[i] 是頂點 i 到 i+1 的邊；ang、name 是頂點；tick 是等長記號；right 是直角頂點 */
const triDraw = (q, o = {}) => {
  const g = [0, 1].map(k => (q[0][k] + q[1][k] + q[2][k]) / 3); let s = pg(q, o.f || 'keep');
  q.forEach((p, i) => { const n = q[(i + 1) % 3], m = q[(i + 2) % 3], u = v => { const dx = v[0] - p[0], dy = v[1] - p[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; }, a = u(n), c = u(m), mid = [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2];
    let nx = -a[1], ny = a[0]; if (nx * (mid[0] - g[0]) + ny * (mid[1] - g[1]) < 0) { nx = -nx; ny = -ny; }
    if (o.side?.[i] != null) s += T(mid[0] + nx * 17, mid[1] + ny * 17 + 7, o.side[i], 19, nx > .5 ? 'start' : nx < -.5 ? 'end' : 'middle');
    if (o.tick?.includes(i)) s += ln(`M${mid[0] - nx * 8} ${mid[1] - ny * 8}L${mid[0] + nx * 8} ${mid[1] + ny * 8}`, 'a', 3.5);
    if (o.hot?.includes(i)) s += ln(`M${p}L${n}`, 'a', 6);
    if (o.right === i) s += ln(`M${p[0] + a[0] * 17} ${p[1] + a[1] * 17}l${c[0] * 17} ${c[1] * 17}L${p[0] + c[0] * 17} ${p[1] + c[1] * 17}`, 'ink', 2);
    const bx = a[0] + c[0], by = a[1] + c[1], bl = Math.hypot(bx, by) || 1;
    if (o.ang?.[i] != null) { const half = Math.acos(Math.max(-1, Math.min(1, a[0] * c[0] + a[1] * c[1]))) / 2, r = o.right === i ? 42 : Math.min(74, 14 + 16 / Math.sin(half)); if (o.right !== i) s += ln(`M${p[0] + a[0] * 20} ${p[1] + a[1] * 20}Q${p[0] + bx / bl * 25} ${p[1] + by / bl * 25} ${p[0] + c[0] * 20} ${p[1] + c[1] * 20}`, 'a', 2.5); s += T(p[0] + bx / bl * r, p[1] + by / bl * r + 7, o.ang[i], 17); }
    if (o.name?.[i]) s += T(p[0] - bx / bl * 17, p[1] - by / bl * 17 + 7, o.name[i], 19);
  }); return s; };
BOARDS.tri = b => { const f = fit(b.pts, 270, 165, 75, 36); return svg(f.w, f.h, triDraw(b.pts.map(f.f), b)); };
/* 拉動上面的頂點，看最大角怎麼變 */
BOARDS.apex = b => { const q = [[90, 200], [330, 200], [10 + b.x * 20, 60]], A = (p, m, n) => { const u = [m[0] - p[0], m[1] - p[1]], v = [n[0] - p[0], n[1] - p[1]]; return Math.round(Math.acos((u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v)) / RAD); };
  const a = [A(q[0], q[1], q[2]), A(q[1], q[0], q[2]), A(q[2], q[0], q[1])], m = Math.max(...a), i = a.indexOf(m), ang = [null, null, null]; ang[i] = m + '°';
  return svg(420, 262, triDraw(q, { ang, right: m === 90 ? i : null, f: m === 90 ? 'on' : m > 90 ? 'cut' : 'keep' }) + T(210, 248, `最大角 ${m}°，是${m === 90 ? '直' : m > 90 ? '鈍' : '銳'}角三角形`, 20)); };
/* 用圓規畫三角形：從底邊兩端各畫一段弧 */
BOARDS.arcs = b => { const p = bySide(b.r2, b.r1, b.c), f = fit([[0, 0], [b.c, 0], p[2]], 250, 150, 80, 44), q = p.map(f.f);
  const arc = (o, t, r) => { const a = Math.atan2(t[1] - o[1], t[0] - o[0]), e = z => `${(o[0] + r * Math.cos(z)).toFixed(1)} ${(o[1] + r * Math.sin(z)).toFixed(1)}`; return ln(`M${e(a - .3)}A${r} ${r} 0 0 1 ${e(a + .3)}`, 'a', 3); };
  return svg(f.w, f.h, (b.done ? pg(q, 'keep') : ln(`M${q[0]}L${q[1]}`, 'ink', 3.5)) + arc(q[0], q[2], b.r1 * f.k) + arc(q[1], q[2], b.r2 * f.k) + dot(...q[0], 'ink', 4) + dot(...q[1], 'ink', 4) + (b.done ? '' : ln(`M${q[0]}L${q[2]}L${q[1]}`, 'dim', 2, DASH)) + T((q[0][0] + q[1][0]) / 2, q[0][1] + 30, b.c + ' 公分') + T((q[0][0] + q[2][0]) / 2 - 12, (q[0][1] + q[2][1]) / 2, b.l1, 19, 'end') + T((q[1][0] + q[2][0]) / 2 + 12, (q[1][1] + q[2][1]) / 2, b.l2, 19, 'start')); };
/* 兩個全等三角形，右邊那個轉過或翻過 */
BOARDS.cong = b => { const base = byAng(b.A, b.B), f = fit(base, 165, 120, 0, 0), q = base.map(f.f), th = b.rot * RAD, r = q.map(([x, y]) => { x = b.flip ? -x : x; return [x * Math.cos(th) - y * Math.sin(th), x * Math.sin(th) + y * Math.cos(th)]; }), g = fit(r, 1e4, 1e4, 0, 0), X = Math.min(...r.map(p => p[0])), Y = Math.min(...r.map(p => p[1])), h = Math.max(f.h, g.h / g.k), w2 = g.w / g.k;
  const L = q.map(([x, y]) => [48 + x, 36 + y + (h - f.h) / 2]), Q = r.map(([x, y]) => [48 + f.w + 105 + x - X, 36 + y - Y + (h - g.h / g.k) / 2]);
  return svg(f.w + w2 + 201, h + 72, triDraw(L, b.l) + triDraw(Q, { f: 'add', ...b.r })); };
/* 方格點：tap 時每個格點都可以點 */
const lattice = (w, h, u, P, b) => { let s = ''; for (let i = 0; i <= w; i++) s += ln(`M${P + i * u} ${P}V${P + h * u}`, 'line', 1.2); for (let i = 0; i <= h; i++) s += ln(`M${P} ${P + i * u}H${P + w * u}`, 'line', 1.2); return s; };
const taps = (w, h, u, P, b, bad = () => 0) => { if (!b.tap) return ''; let s = ''; for (let x = 0; x <= w; x++) for (let y = 0; y <= h; y++) { if (bad(x, y)) continue; const k = `${x},${y}`, on = (b.sel || []).includes(k); s += `<g data-k="${k}" role="button" tabindex="0" aria-label="第 ${x} 直線、第 ${y} 橫線${on ? '，已選' : ''}"><rect x="${P + x * u - u / 2}" y="${P + y * u - u / 2}" width="${u}" height="${u}" style="fill:transparent"/><circle cx="${P + x * u}" cy="${P + y * u}" r="${on ? 9 : 3}" style="fill:var(--${on ? 'c' : 'dim'});stroke:var(--${on ? 'ink' : 'dim'})" stroke-width="${on ? 2.5 : 0}"/></g>`; } return s; };
BOARDS.geo = b => { const u = 32, P = 18, w = 10, h = 7, X = ([x, y]) => [P + x * u, P + y * u], all = b.c ? [...b.p, b.c] : (b.sel || []).length ? [...b.p, b.sel[0].split(',').map(Number)] : b.p;
  return svg(w * u + 2 * P, h * u + 2 * P, lattice(w, h, u, P) + (all.length > 2 ? pg(all.map(X), 'keep', 3) : ln(`M${X(all[0])}L${X(all[1])}`, 'ink', 4)) + b.p.map(p => dot(...X(p), 'b')).join('') + (b.c ? dot(...X(b.c)) : '') + taps(w, h, u, P, b, (x, y) => b.p.some(p => p[0] === x && p[1] === y))); };

/* ---- 小數 ---- */
/* 百格圖：一直排是 0.1，一小格是 0.01 */
BOARDS.h100 = b => { const n = b.x ?? b.n, k = Math.max(1, Math.ceil(n / 100), b.k || 1), u = k > 2 ? 14 : 18, g = 16; let s = '';
  for (let q = 0; q < k; q++) { const X = (k === 1 ? 115 - 5 * u : 4) + q * (10 * u + g), m = Math.min(100, Math.max(0, n - q * 100)), full = Math.floor(m / 10), r = m % 10;
    s += `<rect x="${X}" y="4" width="${full * u}" height="${10 * u}" style="fill:${FILL.keep}"/>` + (r ? `<rect x="${X + full * u}" y="4" width="${u}" height="${r * u}" style="fill:${FILL.cut}"/>` : '');
    for (let i = 1; i < 10; i++) s += ln(`M${X + i * u} 4v${10 * u}M${X} ${4 + i * u}h${10 * u}`, 'line', 1.2); s += box(X, 4, 10 * u, 10 * u, 'none', 0, 2.5); }
  const w = k * (10 * u + g) - g + 8; return svg(Math.max(w, 230), 10 * u + (b.x != null ? 44 : 10), s + (b.x != null ? T(Math.max(w, 230) / 2, 10 * u + 36, `${n} 個 0.01 是 ${dec(n / 100)}`, 20) : '')); };
/* 位值表 */
BOARDS.pv = b => { const c = [...String(b.v)], p = c.indexOf('.') < 0 ? c.length : c.indexOf('.'), W = 72, nm = i => i < p ? ['個位', '十位', '百位', '千位'][p - 1 - i] : ['十分位', '百分位', '千分位', '萬分位', '十萬分位'][i - p - 1]; let s = '', x = 4;
  c.forEach((d, i) => { if (d === '.') { s += T(x + 9, 100, '.', 42); x += 18; return; } s += box(x, 40, W, 74, i === b.hi ? 'on' : 'soft', 6) + T(x + W / 2, 27, nm(i), 18, 'middle', THIN) + T(x + W / 2, 92, d, 42); x += W + 4; }); return svg(x, 120, s); };
/* 數線：lab 要寫數字的位置，pts 是要標的點 */
BOARDS.nl = b => { const W = 500, P = 34, y = 66, px = v => +(P + (v - b.lo) / (b.hi - b.lo) * (W - 2 * P)).toFixed(1), n = Math.round((b.hi - b.lo) / b.st); let s = ln(`M10 ${y}H${W - 10}`, 'ink', 3);
  for (let i = 0; i <= n; i++) { const v = dec(b.lo + i * b.st), l = b.lab ? b.lab.includes(v) : 1; s += ln(`M${px(v)} ${y - (l ? 12 : 7)}V${y + (l ? 12 : 7)}`, 'ink', 2) + (l ? T(px(v), y + 35, v, 18, 'middle', THIN) : ''); }
  (b.pts || []).forEach(([v, t, c]) => { s += ln(`M${px(v)} ${y - 32}V${y - 8}`, c || 'a', 3) + `<path d="M${px(v)} ${y - 3}l-7 -13h14z" style="fill:var(--${c || 'a'})"/>` + T(px(v), y - 40, t, 20); }); return svg(W, y + 48, s); };
/* 直式：小數點對齊；pad 是補上去的 0 */
BOARDS.col = b => { const sp = v => { const [i, d = ''] = String(v).split('.'); return [i, d]; }, r = [b.a, b.b, b.r].map(sp), I = Math.max(...r.map(z => z[0].length)), Dn = Math.max(...r.map(z => z[1].length), sp(b.a)[1].length), u = 34, X = 50, W = X + (I + Dn) * u + (Dn ? 16 : 0) + 14; let s = '';
  const row = ([i, d], y, src) => { let o = ''; [...i].forEach((c, k) => { o += T(X + (I - i.length + k) * u + u / 2, y, c, 30); }); if (Dn) { if (d || src < 2) o += d || b.pad ? T(X + I * u + 8, y, '.', 30, 'middle', d ? '' : 'fill:var(--a)') : ''; const f = b.pad && src < 2 ? d.padEnd(Dn, '0') : d; [...f].forEach((c, k) => { o += T(X + I * u + 16 + k * u + u / 2, y, c, 30, 'middle', k >= d.length ? 'fill:var(--a)' : ''); }); } return o; };
  if (Dn) s += `<rect x="${X + I * u}" y="6" width="16" height="${b.ask ? 84 : 136}" style="fill:var(--hit)"/>`;
  s += row(r[0], 38, 0) + T(20, 82, b.op, 30) + row(r[1], 82, 1) + ln(`M8 98H${W - 6}`, 'ink', 2.5); if (!b.ask) s += row(r[2], 132, 2); return svg(Math.max(W, 200), 148, s); };

/* ---- 四則：一行一步，畫底線的是這一步要算的 ---- */
BOARDS.calc = b => `<div class="calc">${b.l.map(r => `<p>${r.map((t, i) => i % 2 ? `<b>${t}</b>` : t).join('')}</p>`).join('')}</div>`;
/* 線段圖：rows 每列 { lab, parts: [長度, 文字, 顏色], tot } */
BOARDS.seg = b => { const m = Math.max(...b.rows.map(r => r.parts.reduce((t, p) => t + p[0], 0))), L = Math.max(0, ...b.rows.map(r => (r.lab || '').length)) * 19 + 12, W = 400; let y = 6, s = '';
  b.rows.forEach(r => { let x = L; if (r.lab) s += T(L - 8, y + 31, r.lab, 18, 'end'); r.parts.forEach(([n, t, f]) => { const w = n / m * W; s += box(x, y, w, 46, f || 'keep') + T(x + w / 2, y + 30, t, String(t).length * 11 > w ? 13 : 19); x += w; }); y += 50; if (r.tot) { s += ln(`M${L} ${y + 4}v8H${x}v-8`, 'dim', 2) + T((L + x) / 2, y + 36, r.tot, 19); y += 44; } y += 10; }); return svg(L + W + 6, y, s); };
/* 長方形切塊 */
BOARDS.area = b => { const X = 54, Y = 34; let y = Y, s = ''; b.rows.forEach(([h, rl], j) => { let x = X; s += T(X - 10, y + h / 2 + 7, rl, 20, 'end'); b.cols.forEach(([w, cl], i) => { const n = j * b.cols.length + i; if (!j) s += T(x + w / 2, Y - 11, cl, 20); s += box(x, y, w, h, b.look?.[n] || 'keep') + T(x + w / 2, y + h / 2 + 7, b.cell?.[n] ?? '', 20); x += w; }); y += h; }); return svg(X + 20 + b.cols.reduce((t, c) => t + c[0], 0), y + 10, s); };
/* 平均：拉桿把高的移給低的 */
BOARDS.avg = b => { const n = b.v.length, m = b.v.reduce((a, c) => a + c) / n, t = (b.x ?? 0) / 10, mx = Math.max(...b.v), W = 440, bw = Math.min(70, W / n - 16), H = 170, Y = 200; let s = '';
  b.v.forEach((v, i) => { const c = v + (m - v) * t, h = c / mx * H, x = (i + .5) * W / n; s += box(x - bw / 2, Y - h, bw, h, 'keep') + T(x, Y - 12, b.x == null || t === 0 || t === 1 ? dec(c.toFixed(1)) : '', 20) + T(x, Y + 25, b.names?.[i] ?? `第 ${i + 1}`, 17, 'middle', THIN); });
  if (b.x != null || b.line) s += ln(`M4 ${Y - m / mx * H}H${W - 4}`, 'a', 3, DASH); return svg(W, Y + 34, s + ln(`M4 ${Y}H${W - 4}`)); };

/* ---- 分數 ---- */
const TF = (x, y, n, d, w, s = 20) => { const a = w ? String(w).length * s * .6 + 4 : 0, k = Math.max(String(n).length, String(d).length) * s * .6 + 4; return (w ? T(x - k / 2, y + s * .36, w, s * 1.2) : '') + T(x + a / 2, y - 6, n, s) + ln(`M${x + a / 2 - k / 2} ${y}h${k}`, 'ink', 2) + T(x + a / 2, y + s * .98, d, s); };
/* 分數條：rows 每列 { n, d, m, lab }，n 份藍色，再接 m 份綠色；每列的 1 一樣長 */
BOARDS.fb = b => { const rs = b.rows.map((r, i) => ({ m: 0, ...r, n: i === 0 && b.x != null ? b.x : r.n })), U = Math.max(b.units || 1, ...rs.map(r => Math.ceil((r.n + r.m) / r.d))), L = 74, g = 10, w = Math.min(260, (440 - (U - 1) * g) / U); let s = '', y = 8;
  rs.forEach((r, i) => { const h = 46, t = r.n + r.m; if (r.lab === undefined) s += TF(34, y + h / 2, t, r.d); else if (r.lab) s += Array.isArray(r.lab) ? TF(34, y + h / 2, ...r.lab) : T(34, y + h / 2 + 7, r.lab, 20);
    for (let q = 0; q < U; q++) { const X = L + q * (w + g); if (q && q * r.d >= t && !b.units) break; for (let k = 0; k < r.d; k++) { const j = q * r.d + k; s += box(+(X + k * w / r.d).toFixed(2), y, +(w / r.d).toFixed(2), h, j < r.n ? 'keep' : j < t ? 'add' : 'board', 0, r.d > 12 ? 1 : 1.6); } s += box(X, y, w, h, 'none', 0, 3); } y += h + 16; });
  if (b.x != null) { const r = rs[0], q = Math.floor(r.n / r.d), o = r.n % r.d; s += T(L, y + 18, `${r.n} 個 ${r.d} 分之 1：${q ? `${q} 個整條` : ''}${q && o ? '，' : ''}${o ? `${q ? '多 ' : ''}${o} 份` : ''}`, 19, 'start'); y += 30; }
  return svg(L + U * (w + g) - g + 6, y, s); };

/* ---- 統計圖 ---- */
BOARDS.chart = b => { const g = b.cats.length, W = 460, L = 50, Tp = b.v2 ? 74 : 44, lo = b.base || 0, n = Math.round((b.top - lo) / b.st), H = Math.max(170, n * (b.tap ? 24 : 20)), B1 = Tp + H, B0 = B1 + (lo ? 40 : 0), bw = (W - L - 10) / g, line = b.type === 'line', v = b.tap ? b.cats.map((_, i) => { const k = (b.sel || []).find(z => z.split(':')[0] == i); return k ? k.split(':')[1] * b.st : 0; }) : b.v, py = k => +(B1 - (k - lo) / (b.top - lo) * H).toFixed(1), cx = i => L + (i + .5) * bw, hot = i => (b.hi || []).includes(i); let s = T(4, 20, b.y, 17, 'start', THIN);
  for (let i = 0; i <= n; i++) { const big = !b.skip || i % b.skip === 0; s += ln(`M${L} ${py(lo + i * b.st)}H${W - 10}`, 'line', 1.3) + (big ? T(L - 8, py(lo + i * b.st) + 6, dec(lo + i * b.st), 16, 'end', THIN) : ''); }
  const S = b.v2 ? [v, b.v2] : [v];
  if (line) S.forEach((a, k) => { s += ln('M' + a.map((c, i) => `${cx(i)} ${py(c)}`).join('L'), k ? 'a' : 'b', 3.5, k ? 'stroke-dasharray="9 6"' : ''); if (b.seg != null) s += ln(`M${cx(b.seg)} ${py(a[b.seg])}L${cx(b.seg + 1)} ${py(a[b.seg + 1])}`, 'c', 7); a.forEach((c, i) => { s += k ? `<rect x="${cx(i) - 6}" y="${py(c) - 6}" width="12" height="12" style="fill:var(--${hot(i) ? 'c' : 'a'});stroke:var(--ink)" stroke-width="2"/>` : dot(cx(i), py(c), hot(i) ? 'c' : 'b', 7); }); });
  else if (b.stack) v.forEach((c, i) => { const w = bw * .5, x = +(cx(i) - w / 2).toFixed(1), e = hot(i) ? 3.5 : 1.5; s += box(x, py(c), w, +(B0 - py(c)).toFixed(1), 'var(--b)', 0, e) + box(x, py(c + b.v2[i]), w, +(py(c) - py(c + b.v2[i])).toFixed(1), 'var(--a)', 0, e); if (b.num && (!b.hi || hot(i))) s += T(cx(i), (py(c) + B0) / 2 + 6, c, 17, 'middle', HALO) + T(cx(i), (py(c) + py(c + b.v2[i])) / 2 + 6, b.v2[i], 17, 'middle', HALO) + T(cx(i), py(c + b.v2[i]) - 8, c + b.v2[i], 18); });
  else S.forEach((a, k) => a.forEach((c, i) => { const w = S.length > 1 ? bw * .36 : bw * .56, x = S.length > 1 ? cx(i) + (k - 1) * w : cx(i) - w / 2; if (c) s += box(+x.toFixed(1), py(c), +w.toFixed(1), +(B0 - py(c)).toFixed(1), hot(i) && !b.v2 ? 'var(--c)' : k ? 'var(--a)' : 'var(--b)', 0, hot(i) ? 3.5 : 1.5); }));
  if (b.num && !b.stack) S.forEach((a, k) => a.forEach((c, i) => { if (!b.hi || hot(i)) s += T(cx(i) + (S.length > 1 && !line ? (k - .5) * bw * .36 : 0), S.length > 1 && line && c < S[1 - k][i] && py(c) + 30 < B0 ? py(c) + 26 : py(c) - 11, c, 17, 'middle', HALO); }));
  b.cats.forEach((c, i) => { s += T(cx(i), B0 + 25, c, c.length > 3 ? 15 : 17, 'middle', THIN); }); s += ln(`M${L} ${Tp - 6}V${B0}H${W - 10}`);
  /* 省略記號：兩條波浪線，中間把軸切斷 */
  if (lo) { const wv = (y, r) => { let d = '', x = r ? W - 6 : L - 12; const e = r ? L - 12 : W - 6, q = r ? -21 : 21; for (let k = 0; Math.abs(e - x) > 10; k++) { d += `q${q / 2} ${k % 2 ? 9 : -9} ${q} 0`; x += q; } return d; }, y = B1 + 14; s += `<path d="M${L - 12} ${y}${wv(y)}v10${wv(y, 1)}z" style="fill:var(--board)"/>` + ln(`M${L - 12} ${y}${wv(y)}`, 'dim', 2) + ln(`M${L - 12} ${y + 10}${wv(y)}`, 'dim', 2) + T(L - 8, B0 + 5, 0, 16, 'end', THIN); }
  if (b.hide != null) s += `<rect x="${cx(b.hide) - bw * .62}" y="${Tp - 4}" width="${bw * 1.24}" height="${B0 - Tp - 2}" rx="26" style="fill:var(--soft);stroke:var(--dim)" stroke-width="2"/>` + T(cx(b.hide), (Tp + B0) / 2, '？', 30);
  if (b.names) b.names.forEach((t, k) => { const x = L + 6 + k * 150; s += box(x, 36, 24, 16, k ? 'var(--a)' : 'var(--b)', 0, 1.5) + T(x + 32, 50, t, 17, 'start'); });
  if (b.tap) b.cats.forEach((c, i) => { for (let j = 1; j <= n; j++) s += `<rect data-k="${i}:${j}" role="button" tabindex="0" aria-label="${c} ${dec(j * b.st)}" x="${(L + i * bw).toFixed(1)}" y="${(py(j * b.st) - (j === n ? H / n / 2 : H / n / 2)).toFixed(1)}" width="${bw.toFixed(1)}" height="${(H / n).toFixed(1)}" style="fill:transparent"/>`; });
  return svg(W, B0 + 36, s); };
BOARDS.grid = b => { const ws = b.head.map((c, i) => Math.max(i ? 74 : 92, ...[c, ...b.rows.map(r => String(r[i]))].map(t => [...t].reduce((n, k) => n + (k.charCodeAt(0) > 255 ? 18 : 11), 0) + 22))), W = ws.reduce((a, c) => a + c, 0), h = 44; let s = '', x = 0; b.rows.forEach((r, j) => { if (b.hi?.includes(j)) s += `<rect y="${h + j * h}" width="${W}" height="${h}" style="fill:var(--hit)"/>`; }); b.head.forEach((c, i) => { s += T(x + ws[i] / 2, 29, c, 18, 'middle', THIN); b.rows.forEach((r, j) => { s += T(x + ws[i] / 2, h + j * h + 29, r[i], i ? 20 : 18, 'middle', i ? '' : THIN); }); x += ws[i]; }); for (let j = 1; j < b.rows.length; j++) s += ln(`M0 ${h + j * h}H${W}`, 'line', 1.5); return svg(W, h + b.rows.length * h + 2, s + ln(`M0 ${h}H${W}`, 'ink', 2)); };

/* ---- 線對稱 ---- */
/* 對稱軸：v 直的、h 橫的、d 斜的（x = y） */
const mir = (ax, at, [x, y]) => ax === 'v' ? [2 * at - x, y] : ax === 'h' ? [x, 2 * at - y] : [y, x];
/* half：軸一側的頂點，頭尾在軸上；x 是對摺的程度（10 是摺好） */
BOARDS.sym = b => { const w = b.w || 10, h = b.h || 8, u = 30, P = 18, X = ([x, y]) => [P + x * u, P + y * u], M = b.half.map(p => mir(b.ax, b.at, p)); let s = lattice(w, h, u, P);
  s += pg(b.half.map(X), 'keep'); if (b.show) s += pg(M.map(X), 'add');
  if (b.x != null) { const c = Math.cos(Math.PI * b.x / 10); s += pg(b.half.map(p => { const m = mir(b.ax, b.at, p), a = [(p[0] + m[0]) / 2, (p[1] + m[1]) / 2]; return X([a[0] + (m[0] - a[0]) * c, a[1] + (m[1] - a[1]) * c]); }), 'add', 3, .75); }
  s += ln(b.ax === 'v' ? `M${X([b.at, -.3])}L${X([b.at, h + .3])}` : b.ax === 'h' ? `M${X([-.3, b.at])}L${X([w + .3, b.at])}` : `M${X([-.3, -.3])}L${X([w + .3, w + .3])}`, 'a', 3.5, 'stroke-dasharray="10 6"');
  (b.link || []).forEach(i => { s += ln(`M${X(b.half[i])}L${X(M[i])}`, 'b', 2.5, DASH); });
  s += taps(w, h, u, P, b);
  (b.pn || []).forEach(([p, t, k]) => { const q = X(p); s += `<g pointer-events="none">${dot(...q, k || 'b', b.tap ? 9 : 6)}</g>` + T(q[0] + (b.ax === 'v' ? (p[0] < b.at ? -15 : 15) : 0), q[1] + (b.ax === 'v' ? -9 : p[1] < b.at ? -14 : 27), t, 19, 'middle', HALO); });
  (b.txt || []).forEach(([p, t]) => { const q = X(p); s += T(q[0], q[1] + 7, t, 18, 'middle', HALO); });
  return svg(w * u + 2 * P, h * u + 2 * P, s); };
/* 對稱測試：形狀的頂點以中心為原點，沿著 x × 3° 的線對摺 */
const reg = n => Array.from({ length: n }, (_, i) => [Math.sin(i * 2 * Math.PI / n), -Math.cos(i * 2 * Math.PI / n)]);
const SHAPES = { 正三角形: reg(3), 正方形: [[-.75, -.75], [.75, -.75], [.75, .75], [-.75, .75]], 正五邊形: reg(5), 正六邊形: reg(6), 長方形: [[-1, -.6], [1, -.6], [1, .6], [-1, .6]], 平行四邊形: [[-.6, -.6], [1.1, -.6], [.6, .6], [-1.1, .6]], 菱形: [[0, -.95], [.62, 0], [0, .95], [-.62, 0]], 等腰三角形: [[0, -1], [.65, .6], [-.65, .6]], 等腰梯形: [[-.5, -.6], [.5, -.6], [1, .6], [-1, .6]], 箏形: [[0, -.75], [.6, -.2], [0, 1], [-.6, -.2]], 直角三角形: [[-.5, -.8], [.8, .7], [-.5, .7]] };
const refl = (p, a) => { const c = Math.cos(2 * a), s = Math.sin(2 * a); return [p[0] * c + p[1] * s, p[0] * s - p[1] * c]; };
const isAxis = (P, k) => P.every(p => { const q = refl(p, k * 3 * RAD); return P.some(z => Math.hypot(z[0] - q[0], z[1] - q[1]) < 1e-6); });
const axesOf = n => Array.from({ length: 60 }, (_, k) => k).filter(k => isAxis(SHAPES[n], k));
BOARDS.fold = b => { const P = SHAPES[b.s], R0 = 84, X = p => [120 + p[0] * R0, 112 + p[1] * R0], ray = (k, c, w) => { const a = k * 3 * RAD, d = 108; return ln(`M${120 - Math.cos(a) * d} ${112 - Math.sin(a) * d}L${120 + Math.cos(a) * d} ${112 + Math.sin(a) * d}`, c, w, 'stroke-dasharray="9 6"'); }; let s = pg(P.map(X), 'keep');
  if (b.x != null) { const hit = isAxis(P, b.x); s += pg(P.map(p => X(refl(p, b.x * 3 * RAD))), hit ? 'add' : 'cut', 2, .6) + ray(b.x, 'a', 3.5); return svg(240, 262, s + T(120, 252, hit ? '完全重疊，是對稱軸' : '沒有完全重疊', 20)); }
  if (b.axes) axesOf(b.s).forEach(k => { s += ray(k, 'a', 3); }); if (b.line != null) s += ray(b.line, 'a', 3.5); return svg(240, 226, s); };

/* ---- 面積 ---- */
/* 平行四邊形：x 從 0 到 10，把左邊的直角三角形搬到右邊 */
BOARDS.para = b => { const k = Math.min(260 / (b.b + b.s), 150 / b.h), t = (b.x ?? 0) / 10, X = 40, Y = 18, B = b.b * k, H = b.h * k, S = b.s * k, sh = b.b * k * t; let s = pg([[X + S, Y], [X + S + B, Y], [X + B, Y + H], [X + S, Y + H]], 'keep') + pg([[X + S + sh, Y], [X + S + sh, Y + H], [X + sh, Y + H]], 'cut');
  if (!b.nh) s += ln(`M${X + S} ${Y}V${Y + H}`, 'a', 3, DASH) + ln(`M${X + S + 13} ${Y + H}v-13h-13`, 'ink', 2) + T(X + S + 9, Y + H / 2 + 6, b.hl ?? b.h, 20, 'start');
  s += T(X + (t ? S : 0) + B / 2, Y + H + 28, b.bl ?? b.b, 20); if (b.sl) s += T(X + S / 2 - 12, Y + H / 2, b.sl, 20, 'end'); return svg(X * 2 + S + B, Y + H + 40, s); };
/* 三角形（a = 0）或梯形：x 從 0 到 10，複製一個轉半圈，拼成平行四邊形 */
BOARDS.dbl = b => { const w = b.a + b.b, k = Math.min(370 / (w + b.s), 130 / b.h), X = 30, Y = b.x != null ? 60 : 32, q = [[b.s, 0], ...(b.a ? [[b.s + b.a, 0]] : []), [b.b, b.h], [0, b.h]].map(([x, y]) => [X + x * k, Y + y * k]), rt = [X + (b.s + b.a) * k, Y], m = [(rt[0] + X + b.b * k) / 2, Y + b.h * k / 2]; let s = '';
  if (b.x) { const th = Math.PI * b.x / 10; s += pg(q.map(([x, y]) => { const dx = x - m[0], dy = y - m[1]; return [m[0] + dx * Math.cos(th) - dy * Math.sin(th), m[1] + dx * Math.sin(th) + dy * Math.cos(th)]; }), 'add', 2.5, .85); }
  s += pg(q, 'keep') + ln(`M${q[0][0]} ${Y}V${Y + b.h * k}`, 'a', 3, DASH) + ln(`M${q[0][0] + 12} ${Y + b.h * k}v-12h-12`, 'ink', 2) + T(q[0][0] + 8, Y + b.h * k * .62, b.hl ?? b.h, 20, 'start') + T(X + b.b * k / 2, Y + b.h * k + 27, b.bl ?? b.b, 20); if (b.a) s += T(X + (b.s + b.a / 2) * k, Y - 10, b.al ?? b.a, 20);
  if (b.x === 10) s += T(X + (b.b + b.a / 2) * k, Y + b.h * k + 27, b.a ? b.al ?? b.a : '', 20) + (b.a ? '' : ''); return svg(X * 2 + (w + b.s) * k, Y + b.h * k + (b.x != null ? 60 : 40), s); };
/* 一般圖形：p 每塊 { p: 頂點, f: 顏色 }；seg 虛線；lab [x, y, 文字, 對齊] */
BOARDS.shape = b => { const f = fit(b.p.flatMap(z => z.p), 320, 180, 58, 34); let s = b.p.map(z => pg(z.p.map(f.f), z.f || 'keep')).join(''); (b.seg || []).forEach(([p, q]) => { s += ln(`M${f.f(p)}L${f.f(q)}`, 'a', 3, DASH); }); if (b.rt) { const p = f.f(b.rt); s += ln(`M${p[0] + 13} ${p[1]}v-13h-13`, 'ink', 2); } (b.lab || []).forEach(([x, y, t, a = 'middle', dx = 0, dy = 0]) => { const p = f.f([x, y]); s += T(p[0] + dx, p[1] + 7 + dy, t, 19, a, HALO); }); return svg(f.w, f.h, s); };

/* ---- 立體 ---- */
/* k：prism 角柱、pyr 角錐；x 從 0（合起來）到 10（攤平） */
const cam = (yaw, pit) => { const a = yaw * RAD, p = pit * RAD; return ([x, y, z]) => { const u = x * Math.cos(a) - y * Math.sin(a), d = x * Math.sin(a) + y * Math.cos(a); return [u, d * Math.sin(p) - z * Math.cos(p), d * Math.cos(p) + z * Math.sin(p)]; }; };
const faces = (k, n, H, x = 0) => { const V = Array.from({ length: n }, (_, i) => { const t = (i + .5) * 2 * Math.PI / n - Math.PI / 2; return [Math.cos(t), Math.sin(t), 0]; }), ap = Math.cos(Math.PI / n), t = 1 - x / 10, F = [{ v: V, f: 'on', base: 1 }];
  V.forEach((p, i) => { const q = V[(i + 1) % n], mx = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], o = mx.map(c => c / ap), mv = (c, l, a) => [c[0] + o[0] * l * Math.cos(a), c[1] + o[1] * l * Math.cos(a), c[2] + l * Math.sin(a)];
    if (k === 'pyr') { const sl = Math.hypot(ap, H), a = (Math.PI - Math.atan2(H, ap)) * t; F.push({ v: [p, q, mv([...mx, 0], sl, a)], f: 'keep' }); return; }
    const a = Math.PI / 2 * t, P = mv(p, H, a), Q = mv(q, H, a); F.push({ v: [p, q, Q, P], f: 'keep' });
    if (i === 0) F.push({ v: V.map(c => { const d = ap - (c[0] * o[0] + c[1] * o[1]), e = [c[0] + o[0] * d, c[1] + o[1] * d, 0]; return mv(mv(e, H, a), d, 2 * a); }), f: 'on', base: 1 }); }); return F; };
const poly3 = (F, yaw, pit, W, Hh, mxk, hi) => { const c = cam(yaw, pit), Q = F.map((f, i) => ({ ...f, i, q: f.v.map(c) })), f = fit(Q.flatMap(z => z.q), W, Hh, 14, 12), k = Math.min(1, mxk / f.k); const g = k < 1 ? fit(Q.flatMap(z => z.q), W * k, Hh * k, 14, 12) : f;
  Q.sort((a, b) => a.q.reduce((t, p) => t + p[2], 0) / a.q.length - b.q.reduce((t, p) => t + p[2], 0) / b.q.length); return { w: g.w, h: g.h, s: Q.map(z => pg(z.q.map(p => g.f(p)), hi ? (hi.includes(z.i) ? 'cut' : 'keep') : z.f, 2.6, .72)).join('') }; };
BOARDS.solid = b => { const W = 300, H = 210;
  if (b.k === 'prism' || b.k === 'pyr') { const x = b.x || 0, r = poly3(faces(b.k, b.n, b.H || 1.8, x), 17 - 1.7 * x, 24 + 6.6 * x, W + 60, b.x != null ? 240 : H, 95, b.hi), w = Math.max(r.w, 200), dx = (w - r.w) / 2; return svg(w, r.h, `<g transform="translate(${dx} 0)">${r.s}</g>`); }
  const st = f => `style="fill:${FILL[f]};stroke:var(--ink)" stroke-width="3"`;
  if (b.k === 'cyl') return svg(240, 220, `<path d="M50 45V175A70 24 0 0 0 190 175V45" ${st('keep')}/><ellipse cx="120" cy="45" rx="70" ry="24" ${st('on')}/>` + ln('M50 175A70 24 0 0 1 190 175', 'ink', 2, DASH));
  if (b.k === 'cone') return svg(240, 220, `<path d="M120 14L48 172A72 25 0 0 0 192 172Z" ${st('keep')}/>` + ln('M48 172A72 25 0 0 1 192 172', 'ink', 2, DASH));
  const z = b.x ?? 0, R0 = 92, r = Math.sqrt(Math.max(0, R0 * R0 - (z * 9) ** 2)), y = 104 - z * 9;
  return svg(300, b.x != null ? 236 : 212, `<circle cx="150" cy="104" r="${R0}" ${st('keep')}/>` + (b.x != null || b.r ? `<ellipse cx="150" cy="${y}" rx="${r}" ry="${r * .26}" ${st('cut')}/>` : `<path d="M58 104A92 26 0 0 0 242 104" style="fill:none;stroke:var(--ink)" stroke-width="2"/>`) + (b.r ? ln('M150 104H242', 'a', 4) + dot(150, 104, 'c', 5) + T(196, 96, b.r, 20, 'middle', HALO) + T(140, 98, '球心', 17, 'end', HALO) : '') + (b.x != null ? T(150, 228, `切面是圓形${z === 0 ? '，通過球心時最大' : ''}`, 19) : '')); };
/* 圓柱和圓錐的展開圖 */
BOARDS.cnet = b => { const st = f => `style="fill:${FILL[f]};stroke:var(--ink)" stroke-width="3"`; return b.k === 'cyl' ? svg(320, 250, `<circle cx="160" cy="38" r="32" ${st('on')}/><rect x="60" y="70" width="200" height="108" ${st('keep')}/><circle cx="160" cy="210" r="32" ${st('on')}/>` + T(272, 130, b.h || '', 19, 'start')) : svg(300, 250, `<path d="M150 14L62 150A162 162 0 0 0 238 150Z" ${st('keep')}/><circle cx="150" cy="210" r="33" ${st('on')}/>`); };
/* 長方體盒子裡的球 */
BOARDS.balls = b => { const r = 34; let s = box(20, 20, b.n * 2 * r, 2 * r, 'soft', 0, 3); for (let i = 0; i < b.n; i++) s += `<circle cx="${20 + r + i * 2 * r}" cy="${20 + r}" r="${r - 1.5}" style="fill:${FILL.keep};stroke:var(--ink)" stroke-width="2.5"/>`; s += ln(`M${20 + r} ${20 + r}h${r}`, 'a', 3.5) + dot(20 + r, 20 + r, 'c', 4) + T(20 + 1.5 * r, 12 + r, b.r, 17, 'middle', HALO) + ln(`M20 ${2 * r + 32}v8h${b.n * 2 * r}v-8`, 'dim', 2) + T(20 + b.n * r, 2 * r + 62, b.lab, 20); return svg(40 + b.n * 2 * r, 2 * r + 74, s); };

/* ---- 四上補充的圖 ---- */
/* 是不是三角形 */
BOARDS.fig = b => { const d = { tri: 'M60 180L250 180L110 40Z', tri2: 'M50 60L250 40L170 185Z', open: 'M215 180L60 180L130 40L240 150', curve: 'M60 60Q155 10 250 60L150 190Z', wave: 'M60 180L110 40L240 180Q225 165 210 180T180 180T150 180T120 180T90 180T60 180Z', quad: 'M60 180L250 180L200 50L100 50Z' }[b.f]; return svg(310, 215, `<path d="${d}" style="fill:${b.f === 'open' ? 'none' : FILL.keep};stroke:var(--ink)" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>`); };
/* 小方格拼成的圖形，可以並排放兩個 */
BOARDS.poly = b => { const u = 38; let X = 16, s = '', H = 0; const S = b.s.map(c => { const x0 = Math.min(...c.map(p => p[0])), y0 = Math.min(...c.map(p => p[1])); return c.map(([x, y]) => [x - x0, y - y0]); }); H = Math.max(...S.flatMap(c => c.map(p => p[1] + 1)));
  S.forEach((c, k) => { const w = Math.max(...c.map(p => p[0])) + 1, h = Math.max(...c.map(p => p[1])) + 1, Y = 12 + (H - h) * u / 2; c.forEach(([x, y]) => { s += `<rect x="${X + x * u}" y="${Y + y * u}" width="${u}" height="${u}" style="fill:${FILL[k ? 'add' : 'keep']};stroke:var(--dim)" stroke-width="1.2"/>`; }); const on = (x, y) => c.some(p => p[0] === x && p[1] === y); c.forEach(([x, y]) => { const a = X + x * u, t = Y + y * u; if (!on(x, y - 1)) s += ln(`M${a} ${t}h${u}`, 'ink', 3.5); if (!on(x, y + 1)) s += ln(`M${a} ${t + u}h${u}`, 'ink', 3.5); if (!on(x - 1, y)) s += ln(`M${a} ${t}v${u}`, 'ink', 3.5); if (!on(x + 1, y)) s += ln(`M${a + u} ${t}v${u}`, 'ink', 3.5); }); X += w * u + 60; });
  return svg(X - 44, H * u + 24, s); };
/* 對摺的紙：左邊是摺線，沿虛線剪；a 是上面的角，g 是下面的角 */
BOARDS.cut = b => { const X = 90, Y = 34, k = Math.min(150 / Math.cos(b.a * RAD), 170 / Math.sin(b.a * RAD), 175), h = k * Math.cos(b.a * RAD), w = k * Math.sin(b.a * RAD), W = Math.max(w + 40, 120), t = Y + 160 - h, B = Y + 160, r = b.a / 2 * RAD, q = b.g / 2 * RAD;
  let s = `<path d="M${X} ${Y - 14}h${W}v174h-${W}z" transform="translate(-6 -6)" style="fill:var(--soft);stroke:var(--ink)" stroke-width="2"/>` + `<path d="M${X} ${Y - 14}h${W}v174h-${W}z" style="fill:${FILL.keep};stroke:var(--ink)" stroke-width="2.5"/>` + ln(`M${X} ${Y - 14}V${B}`, 'b', 6) + ln(`M${X} ${t}L${X + w} ${B}`, 'a', 3.5, 'stroke-dasharray="9 6"') + T(X - 14, Y + 74, '摺線', 18, 'end') + T(X + W + 10, Y + 74, `剪開 ${b.l} 公分`, 18, 'start', THIN);
  if (b.g != null) { const d = Math.min(h * .55, 30 / Math.sin(r)); s += T(X + Math.sin(r) * d + 4, t + Math.cos(r) * d + 12, b.a + '°', 17, 'middle', HALO) + T(X + w - Math.cos(q) * Math.min(w * .6, 24 / Math.sin(q)) - 2, B - 9, b.g + '°', 17, 'middle', HALO); }
  return svg(X + W + 130, B + 14, s); };
/* 兩條紙帶重疊 */
BOARDS.lap = b => { const k = 420 / (b.a + b.b - b.c), X = 14, A = b.a * k, C = b.c * k, Bw = b.b * k, x = X + A - C; return svg(448, 152, box(X, 50, A, 34, 'keep') + box(x, 62, Bw, 34, 'add') + box(x, 62, C, 22, 'cut') + ln(`M${X} 42v-8H${X + A}v8`, 'dim', 2) + T(X + A / 2, 26, b.la + ' 公尺') + ln(`M${x} 104v8H${x + Bw}v-8`, 'dim', 2) + T(x + Bw / 2 + 20, 137, b.lb + ' 公尺') + ln(`M${x + C / 2} 88V122`, 'a', 2.5) + T(x + C / 2 - 4, 142, `重疊 ${b.lc}`, 17, 'end')); };
/* 圖案統計圖：v 每列 [大圖案個數, 小圖案個數] */
BOARDS.picto = b => { const L = 66, u = 36; let s = '', y = 52; const star = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" style="fill:${c};stroke:var(--ink)" stroke-width="2"/>`, big = (x, y) => star(x, y, 15, FILL.on), sm = (x, y) => star(x, y, 8, FILL.add);
  s += big(L + 26, 22) + T(L + 48, 28, `${b.B} ${b.u}`, 17, 'start') + sm(L + 190, 22) + T(L + 206, 28, `${b.S} ${b.u}`, 17, 'start');
  b.v.forEach(([m, n], i) => { s += T(L - 10, y + 25, b.cats[i], 18, 'end'); let x = L + 24; for (let j = 0; j < m; j++, x += u) s += big(x, y + 19); x -= 4; for (let j = 0; j < n; j++, x += 23) s += sm(x, y + 19); if (b.num) s += T(x + 10, y + 26, m * b.B + n * b.S, 19, 'start'); y += 40; });
  return svg(430, y + 10, s + ln(`M${L} 46V${y + 2}H424`)); };
/* 橫的長條圖 */
BOARDS.hbar = b => { const L = 74, W = 380, n = Math.round(b.top / b.st), h = 38, B0 = 14 + b.cats.length * h, px = v => +(L + v / b.top * W).toFixed(1); let s = '';
  for (let i = 0; i <= n; i++) { const big = i % (b.skip || 1) === 0; s += ln(`M${px(i * b.st)} 8V${B0}`, big ? 'dim' : 'line', big ? 1.3 : 1); if (big) s += T(px(i * b.st), B0 + 22, i * b.st, 16, 'middle', THIN); }
  b.cats.forEach((c, i) => { const y = 14 + i * h, on = b.hi?.includes(i); s += box(L, y + 5, px(b.v[i]) - L, h - 14, on ? 'var(--c)' : 'var(--b)', 0, on ? 3.5 : 1.5) + T(L - 9, y + 23, c, 17, 'end', THIN); if (b.num && (!b.hi || on)) s += T(px(b.v[i]) + 8, y + 24, b.v[i], 18, 'start', HALO); });
  return svg(L + W + 24, B0 + 50, s + ln(`M${L} 6V${B0}H${L + W}`) + T(L + W + 18, B0 + 45, b.y, 16, 'end', THIN)); };

/* ---- 五上第 1 到第 5 單元的圖 ---- */
/* 數字卡：tap 時可以點；hi 是要塗色的數 */
BOARDS.cards = b => { const c = b.c || 6, w = b.c === 7 ? 56 : 66, h = 46, g = 8, hi = (b.hi || []).map(String), rows = Math.ceil(b.v.length / c); let s = '';
  b.v.forEach((v, i) => { const x = 4 + i % c * (w + g), y = 4 + Math.floor(i / c) * (h + g), k = String(v), on = (b.sel || []).includes(k) || hi.includes(k), z = box(x, y, w, h, on ? 'on' : 'board', 8, on ? 3.5 : 1.8) + T(x + w / 2, y + 31, k, k.length > 4 ? 18 : 22); s += b.tap ? `<g data-k="${k}" role="button" tabindex="0" aria-label="${k}${on ? '，已選' : ''}">${z}</g>` : z; });
  const W = 8 + Math.min(c, b.v.length) * (w + g) - g, X = Math.max(0, 300 - W) / 2; return svg(Math.max(W, 300), 8 + rows * (h + g) - g, X ? `<g transform="translate(${X} 0)">${s}</g>` : s); };
/* 幾排數字，共同的塗色：rows 每列 { lab, v, more } */
BOARDS.lists = b => { let y = 4, s = ''; const w = 50, h = 38, c = 8; b.rows.forEach(r => { s += T(4, y + 20, r.lab, 18, 'start', THIN); y += 30; const v = r.more ? [...r.v, '⋯'] : r.v; v.forEach((n, i) => { const x = 4 + i % c * (w + 4), Y = y + Math.floor(i / c) * (h + 4), on = (b.hi || []).includes(n); s += (n === '⋯' ? '' : box(x, Y, w, h, on ? 'on' : 'board', 6, on ? 3.2 : 1.4)) + T(x + w / 2, Y + 26, n, 19); }); y += Math.ceil(v.length / c) * (h + 4) + 10; }); return svg(c * (w + 4) + 4, y, s); };
/* 兩排一樣長的木條，排到一樣長為止 */
BOARDS.strips = b => { const W = 420, k = W / b.L; let s = ''; [[b.a, 'keep'], [b.b, 'add']].forEach(([n, f], j) => { for (let i = 0; i < b.L / n; i++) s += box(+(6 + i * n * k).toFixed(1), 8 + j * 54, +(n * k).toFixed(1), 44, f) + (n * k > 26 || i === 0 ? T(6 + (i + .5) * n * k, 37 + j * 54, n, n * k < 24 ? 14 : 19) : ''); }); return svg(W + 12, 152, s + ln(`M6 116v8H${W + 6}v-8`, 'dim', 2) + T(W / 2 + 6, 146, b.lab || b.L, 19)); };
/* 大長方形切成（或排成）一格一格：W、H 全部的長和寬，w、h 一格的長和寬 */
BOARDS.tile = b => { const k = Math.min(300 / b.W, 190 / b.H), X = Math.max(66, String(b.lh || "").length * 15 + 10), Y = 8, W = b.W * k, H = b.H * k; let s = box(X, Y, W, H, 'keep', 0, 3); if (b.w) { for (let i = b.w; i < b.W - 1e-6; i += b.w) s += ln(`M${(X + i * k).toFixed(1)} ${Y}v${H.toFixed(1)}`, 'ink', 1.6); for (let i = b.h; i < b.H - 1e-6; i += b.h) s += ln(`M${X} ${(Y + i * k).toFixed(1)}h${W.toFixed(1)}`, 'ink', 1.6); s += box(X, Y, b.w * k, b.h * k, 'cut', 0, 3); } return svg(X * 2 + W, Y + H + 36, s + T(X + W / 2, Y + H + 26, b.lw || b.W, 19) + T(X - 8, Y + H / 2 + 7, b.lh || b.H, 19, 'end')); };
/* 凸多邊形：ang 角的標示，name 頂點，side 邊長，right 直角，tick 等長記號；ext 是 [頂點, 文字]，把前一條邊延長 */
BOARDS.ngon = b => { const f = fit(b.pts, 270, 180, 62, 38), q = b.pts.map(f.f), n = q.length, g = [0, 1].map(k => q.reduce((t, p) => t + p[k], 0) / n), un = (p, v) => { const dx = v[0] - p[0], dy = v[1] - p[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; }; let s = pg(q, 'keep'), wx = 0;
  (b.diag || []).forEach(([i, j]) => { s += ln(`M${q[i]}L${q[j]}`, 'a', 3, DASH); });
  q.forEach((p, i) => { const a = un(p, q[(i + 1) % n]), c = un(p, q[(i + n - 1) % n]), m = q[(i + 1) % n], mid = [(p[0] + m[0]) / 2, (p[1] + m[1]) / 2]; let nx = -a[1], ny = a[0]; if (nx * (mid[0] - g[0]) + ny * (mid[1] - g[1]) < 0) { nx = -nx; ny = -ny; }
    if (b.side?.[i] != null) s += T(mid[0] + nx * 17, mid[1] + ny * 17 + 7, b.side[i], 19, nx > .5 ? 'start' : nx < -.5 ? 'end' : 'middle');
    if (b.tick?.includes(i)) s += ln(`M${mid[0] - nx * 8} ${mid[1] - ny * 8}L${mid[0] + nx * 8} ${mid[1] + ny * 8}`, 'a', 3.5);
    const bx = a[0] + c[0], by = a[1] + c[1], bl = Math.hypot(bx, by) || 1, half = Math.acos(Math.max(-1, Math.min(1, a[0] * c[0] + a[1] * c[1]))) / 2;
    if (b.right?.includes(i)) s += ln(`M${p[0] + a[0] * 17} ${p[1] + a[1] * 17}l${c[0] * 17} ${c[1] * 17}L${p[0] + c[0] * 17} ${p[1] + c[1] * 17}`, 'ink', 2);
    if (b.ang?.[i] != null) { const r = Math.min(76, 17 + 17 / Math.sin(half)), e = 22 / Math.cos(half * .55); if (!b.right?.includes(i)) s += ln(`M${p[0] + a[0] * 20} ${p[1] + a[1] * 20}Q${p[0] + bx / bl * e} ${p[1] + by / bl * e} ${p[0] + c[0] * 20} ${p[1] + c[1] * 20}`, 'a', 2.5); s += T(p[0] + bx / bl * r, p[1] + by / bl * r + 7, b.ang[i], 17, 'middle', HALO); }
    if (b.name?.[i]) s += T(p[0] - bx / bl * 17, p[1] - by / bl * 17 + 7, b.name[i], 19); });
  if (b.ext) { const [i, t] = b.ext, p = q[i], c = un(q[(i + n - 1) % n], p), a = un(p, q[(i + 1) % n]); s += ln(`M${p}L${p[0] + c[0] * 74} ${p[1] + c[1] * 74}`, 'ink', 3); const bx = c[0] + a[0], by = c[1] + a[1], bl = Math.hypot(bx, by) || 1; s += ln(`M${p[0] + c[0] * 20} ${p[1] + c[1] * 20}Q${p[0] + bx / bl * 25} ${p[1] + by / bl * 25} ${p[0] + a[0] * 20} ${p[1] + a[1] * 20}`, 'c', 2.5) + T(p[0] + bx / bl * 42, p[1] + by / bl * 42 + 7, t, 20, 'middle', HALO); wx = 30; }
  return svg(f.w + wx, f.h, s); };
/* 正多邊形和一般多邊形的頂點；j 是每個頂點的遠近，全部是 1 就是正多邊形 */
const ngon = (n, j) => reg(n).map(([x, y], i) => [x * (j?.[i] ?? 1), y * (j?.[i] ?? 1)]);
/* 圓分成幾塊扇形：p 每塊 [度數, 顏色, 文字] */
BOARDS.pie = b => { const R0 = 92, C = [130, 104], at = (d, r) => { const a = (d - 90) * RAD; return [C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)].map(n => n.toFixed(1)); }; let s = `<circle cx="${C[0]}" cy="${C[1]}" r="${R0}" style="fill:${FILL.board};stroke:var(--ink)" stroke-width="3"/>`, d = b.from || 0;
  b.p.forEach(([g, f, t]) => { if (f && g < 360) s += `<path d="M${C}L${at(d, R0)}A${R0} ${R0} 0 ${g > 180 ? 1 : 0} 1 ${at(d + g, R0)}Z" style="fill:${FILL[f] || f};stroke:var(--ink)" stroke-width="3" stroke-linejoin="round"/>`; else s += ln(`M${C}L${at(d, R0)}M${C}L${at(d + g, R0)}`, 'ink', 2.5);
    if (g === 90 && t) { const u = at(d, 15), v = at(d + 45, 21.2), z = at(d + 90, 15); s += ln(`M${u}L${v}L${z}`, 'ink', 2); } else if (t) { s += ln(`M${at(d, 20)}A20 20 0 ${g > 180 ? 1 : 0} 1 ${at(d + g, 20)}`, 'a', 2.5); }
    if (t) { const [x, y] = at(d + g / 2, g < 50 ? 66 : 50); s += T(x, +y + 7, t, g < 40 ? 16 : 19, 'middle', HALO); } d += g; });
  return svg(260, 208, s + dot(...C, 'ink', 4)); };
/* 是不是扇形、是不是多邊形 */
BOARDS.like = b => { const c = (d, f = 'cut') => `<path d="${d}" style="fill:${FILL[f]};stroke:var(--ink)" stroke-width="3" stroke-linejoin="round"/>`, o = `<circle cx="130" cy="104" r="92" style="fill:${FILL.board};stroke:var(--ink)" stroke-width="3"/>`, D = dot(130, 104, 'ink', 4);
  return svg(260, 208, { s1: o + c('M130 104L130 12A92 92 0 0 1 209.7 150Z') + D, s2: o + c('M130 104L50.3 58A92 92 0 1 0 130 12Z') + D, s3: o + c('M130 104L176 24.3A92 92 0 0 1 222 104Z') + D,
    chord: o + c('M65 39A92 92 0 0 1 195 39Z') + D, off: o + c('M130 150L57 48A92 92 0 0 1 203 48Z') + D, band: o + c('M50.3 58A92 92 0 0 1 209.7 58L170 81A46 46 0 0 0 90 81Z') + D,
    hexa: c('M40 60L120 20L220 70L200 170L90 190Z', 'keep'), conc: c('M40 40L130 90L220 40L190 180L70 180Z', 'keep'), arc: c('M50 180V90A80 70 0 0 1 210 90V180Z', 'keep'), open: ln('M200 180H60L40 80L130 30L210 90', 'ink', 3.5), cross: c('M130 24L230 104L130 184L30 104Z', 'keep'), oval: `<ellipse cx="130" cy="104" rx="104" ry="66" style="fill:${FILL.keep};stroke:var(--ink)" stroke-width="3"/>` }[b.k]); };
/* 從家到公園的三條路，v 是由上到下的名字，中間那條是直的 */
BOARDS.path3 = b => svg(420, 210, ln('M50 105L190 24L370 105', b.on ? 'dim' : 'a', 4) + ln('M50 105H370', b.on ? 'c' : 'a', b.on ? 7 : 4) + ln('M50 105L250 186L370 105', b.on ? 'dim' : 'a', 4) + dot(50, 105, 'b', 9) + dot(370, 105, 'b', 9) + T(50, 142, b.x || '家', 19) + T(372, 142, b.y || '公園', 19) + T(150, 30, b.v[0], 20) + T(210, 96, b.v[1], 20) + T(160, 176, b.v[2], 20));
