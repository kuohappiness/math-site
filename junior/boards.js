/* 白板繪圖。area：長方形切塊；sub：代入算式；cross：十字交乘；line：數線上看兩個括號什麼時候變成 0。 */
const M = n => String(n).replace('-', '−');
const BOARDS = {};
let BK;
{
/* 有 √ 的標籤：字型裡的根號接不上橫線，所以自己畫 */
const wd = (t, s) => [...t].reduce((n, c) => n + (c === ' ' ? .23 : .58), 0) * s;
const T = (x, y, t, s = 19, a = 'middle', st = '') => {
  const m = /^(.*)√(\d+)$/.exec(t); if (!m) return T0(x, y, t, s, a, st);
  const p = m[1].replace(/ $/, '') + (/ $/.test(m[1]) ? ' ' : ''), P = wd(p, s), N = wd(m[2], s), R = s * .55, X = x - (a === 'middle' ? .5 : a === 'end' ? 1 : 0) * (P + R + N), z = X + P, h = y - s * .92;
  return (p ? T0(z - (/ $/.test(p) ? .23 * s : 0) - 1, y, p.trim(), s, 'end', st) : '') + `<path d="M${z + 1} ${y - s * .34}l${s * .13} ${-s * .07}L${z + s * .3} ${y + s * .06}L${z + R} ${h}H${z + R + N + 3}" style="fill:none;stroke:var(--ink)" stroke-width="${s * .085}"/>` + T0(z + R + 2, y, m[2], s, 'start', st); };
const T0 = (x, y, t, s, a, st) => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="${a}" style="${st}">${t}</text>`;
const box = (x, y, w, h, f, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" style="fill:${f};stroke:var(--ink)" stroke-width="2.5"/>`;
const FILL = { on: 'var(--hit)', cut: 'color-mix(in srgb,var(--a) 42%,var(--board))', add: 'color-mix(in srgb,var(--ok) 40%,var(--board))', keep: 'color-mix(in srgb,var(--b) 25%,var(--board))' };
const svg = (w, h, s) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${s}</svg>`;

/* cols、rows：[長度, 標籤]；cell：每格文字；look：每格顏色 */
BOARDS.area = b => {
  const X = 64, Y = 40; let y = Y, s = '';
  b.rows.forEach(([h, rl], j) => { let x = X; s += T(X - 12, y + h / 2 + 7, rl, 20, 'end');
    b.cols.forEach(([w, cl], i) => { const n = j * b.cols.length + i, t = b.cell?.[n] ?? '';
      if (!j) s += T(x + w / 2, Y - 13, cl, 20);
      s += box(x, y, w, h, FILL[b.look?.[n]] || 'var(--soft)') + T(x + w / 2, y + h / 2 + 7, t, t === '？' ? 28 : 21); x += w; }); y += h; });
  return svg(X * 2 + b.cols.reduce((t, c) => t + c[0], 0), y + 12, s);
};

/* p：[a, b, c]，畫出 ax² + bx + c 代入 x 之後每一項的值；ask：總和先寫問號 */
BOARDS.sub = b => {
  const [a, k, c] = b.p, x = b.x, sg = n => n < 0 ? '−' : '+', par = x < 0 ? `(${M(x)})` : x;
  const co = n => Math.abs(n) === 1 ? '' : Math.abs(n);
  const it = [[`${a < 0 ? '−' : ''}${co(a)}x²`, `${a === 1 ? '' : M(a) + ' × '}${par}²`, a * x * x]];
  if (k) it.push([`${sg(k)} ${co(k)}x`, `${sg(k)} ${Math.abs(k)} × ${par}`, k * x]);
  if (c) it.push([`${sg(c)} ${Math.abs(c)}`, '', c]);
  const sum = it.reduce((t, i) => t + i[2], 0), W = 126, g = 10, tot = it.length * (W + g) + 144;
  let s = T(10, 28, `x = ${M(x)}`, 24, 'start');
  it.forEach(([u, v, n], i) => { const X = 6 + i * (W + g);
    s += box(X, 48, W, 128, 'var(--soft)', 8) + T(X + W / 2, 80, u, 23) + T(X + W / 2, 112, v, 18, 'middle', 'font-weight:500') + T(X + W / 2, 156, b.ask && !b.show ? '' : (i && n >= 0 ? '+' : '') + M(n), 27); });
  const X = 6 + it.length * (W + g);
  s += T(X + 10, 121, '=', 26) + box(X + 26, 48, 104, 128, !b.ask && sum === 0 ? FILL.on : 'var(--board)', 8) + T(X + 78, 122, b.ask ? '？' : M(sum), 34);
  return svg(tot, 184, s);
};

/* l、r：十字左右兩排；mid：交叉相乘後的和 */
BOARDS.cross = b => {
  const s = T(120, 48, b.l[0], 28) + T(120, 138, b.l[1], 28) + T(300, 48, b.r[0], 28) + T(300, 138, b.r[1], 28)
    + `<path d="M152 46L262 122M152 122L262 46" style="stroke:var(--b)" stroke-width="3"/><path d="M60 164H360" style="stroke:var(--ink)" stroke-width="2.5"/>` + T(210, 202, b.mid, 25);
  return svg(420, 218, s);
};

/* 地毯：x² 的右邊和下面各 n 條；full：右下角補滿 */
BOARDS.carpet = b => {
  const X = 60, Y = 40, L = 150, u = 30, n = b.n, W = L + n * u; let s = T(X + L / 2, Y - 13, 'x', 20) + T(X - 14, Y + L / 2 + 7, 'x', 20, 'end') + box(X, Y, L, L, FILL.keep) + T(X + L / 2, Y + L / 2 + 8, 'x²', 25);
  for (let i = 0; i < n; i++) { const p = L + i * u; s += box(X + p, Y, u, L, FILL.on) + box(X, Y + p, L, u, FILL.on) + T(X + p + u / 2, Y - 13, '1', 17) + T(X - 14, Y + p + u / 2 + 6, '1', 17, 'end');
    for (let j = 0; j < n; j++) s += b.full ? box(X + p, Y + L + j * u, u, u, FILL.add) : `<rect x="${X + p}" y="${Y + L + j * u}" width="${u}" height="${u}" style="fill:none;stroke:var(--dim)" stroke-width="1.5" stroke-dasharray="4 4"/>`; }
  return svg(X * 2 + W, Y + W + 12, s);
};

/* 數線：從 c 出發，左右各走 d；lab：距離；ends：兩端的標籤 */
BOARDS.dist = b => {
  const W = 520, P = 30, m = Math.max(1.5, b.d * .45), lo = Math.floor(b.c - b.d - m), hi = Math.ceil(b.c + b.d + m), px = v => P + (v - lo) / (hi - lo) * (W - 2 * P), y = 110;
  const st = [1, 2, 5, 10, 20].find(k => (hi - lo) / k <= 14); let s = `<line x1="8" x2="${W - 8}" y1="${y}" y2="${y}" style="stroke:var(--ink)" stroke-width="3"/>`;
  for (let i = Math.ceil(lo / st) * st; i <= hi; i += st) s += `<line x1="${px(i)}" x2="${px(i)}" y1="${y - 7}" y2="${y + 7}" style="stroke:var(--ink)" stroke-width="2"/>` + T(px(i), y + 30, M(i), 16, 'middle', 'font-weight:500');
  [-1, 1].forEach((k, i) => { const e = px(b.c + k * b.d), c = px(b.c), z = (e + c) / 2; s += `<path d="M${c} ${y - 12}Q${z} ${y - 78} ${e} ${y - 12}" style="fill:none;stroke:var(--b)" stroke-width="3"/>` + T(z, y - 56, b.lab, 21)
    + `<circle cx="${e}" cy="${y}" r="10" style="fill:var(--c);stroke:var(--ink)" stroke-width="2.5"/>` + T(e, y + 62, b.ends[i], 21); });
  return svg(W, y + 74, s + `<circle cx="${px(b.c)}" cy="${y}" r="6" style="fill:var(--ink)"/>`);
};

/* p：[a, b, c]；ask：判別式先不算出來 */
BOARDS.abc = b => {
  const [a, k, c] = b.p, d = k * k - 4 * a * c, W = 118; let s = '';
  ['a', 'b', 'c'].forEach((n, i) => { const x = 6 + i * (W + 14); s += box(x, 6, W, 86, 'var(--soft)', 8) + T(x + W / 2, 34, n, 20) + T(x + W / 2, 76, M(b.p[i]), 32); });
  s += T(6, 134, 'b²', 21, 'start') + T(190, 134, `= ${b.ask ? '？' : k * k}`, 23, 'start') + T(6, 170, '4ac', 21, 'start') + T(190, 170, `= ${b.ask ? '？' : M(4 * a * c)}`, 23, 'start');
  if (!b.ask) s += `<rect x="0" y="184" width="394" height="42" rx="8" style="fill:var(--hit)"/>`;
  return svg(394, 230, s + T(6, 213, 'b² − 4ac', 21, 'start') + T(190, 213, `= ${b.ask ? '？' : M(d)}`, 26, 'start'));
};

/* 線段圖：第一列一段 x，第二列 n 段再多（少）k */
BOARDS.bars = b => {
  const X = 150, u = 88, m = Math.abs(b.k), e = 50, h = 50, row = (y, n) => Array.from({ length: n }, (_, i) => box(X + i * u, y, u, h, FILL.keep) + T(X + i * u + (b.k < 0 && n > 1 && i === n - 1 ? 24 : u / 2), y + 33, b.v || 'x', 22)).join('');
  const lab = (t, y) => T(X - 14, y + 32, t.length > 6 ? t.slice(0, 2) : t, 19, 'end'), z = X + b.n * u, y = 82;
  return svg(X + b.n * u + e + 14, 146, lab(b.a, 12) + row(12, 1) + lab(b.b, y) + row(y, b.n) + (b.k > 0 ? box(z, y, e, h, FILL.on) + T(z + e / 2, y + 33, '+' + m, 20)
    : `<rect x="${z - 40}" y="${y}" width="40" height="${h}" style="fill:var(--board);stroke:var(--ink)" stroke-width="2.5" stroke-dasharray="5 4"/>` + T(z - 20, y + 33, '−' + m, 20)));
};
/* 靠牆圍籬：side 是垂直邊，bot 是平行邊 */
BOARDS.wall = b => svg(440, 232, `<rect x="30" y="10" width="380" height="26" style="fill:var(--dim)"/><text x="220" y="29" font-size="17" text-anchor="middle" style="fill:var(--board)">牆</text><rect x="90" y="36" width="260" height="130" style="fill:var(--soft)"/><path d="M90 36V166H350V36" style="fill:none;stroke:var(--ink)" stroke-width="5"/>`
  + T(76, 108, b.side, 23, 'end') + T(364, 108, b.side, 23, 'start') + T(220, 200, b.bot, 23) + T(220, 108, b.inn, 22));
/* 十字通道：moved 時把四塊推在一起 */
BOARDS.path = b => {
  const X = 70, Y = 40, w = 320, k = w / b.W, h = b.H * k, s = Math.max(16, b.x * k), g = FILL.add, l = (w - s) * .42, t = (h - s) * .42, r = (x, y, a, c, f) => `<rect x="${x}" y="${y}" width="${a}" height="${c}" style="fill:${f};stroke:var(--ink)" stroke-width="1.5"/>`;
  let o = r(X, Y, w, h, FILL.on);
  if (b.moved) o += r(X, Y, w - s, h - s, g) + T(X + (w - s) / 2, Y + (h - s) / 2 + 8, b.lab, 24) + T(X + (w - s) / 2, Y - 13, `${b.W} − x`, 21) + T(X - 12, Y + (h - s) / 2 + 7, `${b.H} − x`, 19, 'end') + T(X + w - s / 2, Y - 13, 'x', 19) + T(X - 12, Y + h - s / 2 + 6, 'x', 19, 'end');
  else o += r(X, Y, l, t, g) + r(X + l + s, Y, w - l - s, t, g) + r(X, Y + t + s, l, h - t - s, g) + r(X + l + s, Y + t + s, w - l - s, h - t - s, g) + T(X + w / 2 + s, Y - 13, b.W, 21) + T(X - 12, Y + h * .8, b.H, 21, 'end') + T(X + l + s / 2, Y - 13, 'x', 19) + T(X - 12, Y + t + s / 2 + 6, 'x', 19, 'end');
  return svg(X + w + 24, Y + h + 14, o);
};
/* 四周等寬的花邊 */
BOARDS.frame = b => {
  const X = 50, Y = 40, w = 320, k = w / b.W, h = b.H * k, s = Math.max(26, b.x * k), iw = w - 2 * s, ih = h - 2 * s;
  return svg(X + w + 24, Y + h + 14, box(X, Y, w, h, FILL.on) + box(X + s, Y + s, iw, ih, 'var(--board)') + T(X + w / 2, Y - 13, b.W, 21) + T(X - 10, Y + h / 2 + 7, b.H, 21, 'end') + T(X + s / 2, Y + h / 2 + 6, 'x', 19) + T(X + w - s / 2, Y + h / 2 + 6, 'x', 19) + T(X + w / 2, Y + s / 2 + 6, 'x', 19) + T(X + w / 2, Y + h - s / 2 + 6, 'x', 19)
    + (b.lab ? T(X + w / 2, Y + h / 2 + 8, b.lab, 24) : T(X + w / 2, Y + h / 2 - 5, `長 ${b.W} − 2x`, 18) + T(X + w / 2, Y + h / 2 + 21, `寬 ${b.H} − 2x`, 18)));
};
BOARDS.tri = b => svg(420, 220, `<path d="M90 20V170H350Z" style="fill:${FILL.keep};stroke:var(--ink)" stroke-width="3" stroke-linejoin="round"/><path d="M90 150H110V170" style="fill:none;stroke:var(--ink)" stroke-width="2"/>` + T(76, 102, b.a, 23, 'end') + T(220, 204, b.b, 23) + T(236, 84, b.c, 23, 'start'));
/* 表格：最後一欄是重點 */
BOARDS.tab = b => {
  const ws = [70, 74, 74, 142], h = 50, W = 364; let s = `<rect x="${W - 142 - 2}" y="2" width="142" height="${h * 3}" style="fill:var(--hit)"/>`;
  b.rows.forEach((r, j) => { let x = 2; r.forEach((c, i) => { s += T(x + ws[i] / 2, 2 + j * h + 33, c, i ? 21 : 19, 'middle', i ? '' : 'font-weight:500'); x += ws[i]; }); if (j) s += `<path d="M2 ${2 + j * h}H${W - 2}" style="stroke:var(--line)" stroke-width="2"/>`; });
  return svg(W, h * 3 + 4, s + `<path d="M72 2V${h * 3 + 2}" style="stroke:var(--ink)" stroke-width="2"/>`);
};

/* 統計表：head 欄名，rows 每列，hi 要標出來的列 */
BOARDS.grid = b => {
  const n = b.head.length, big = b.rows.length < 4, h = big ? 48 : 40, tw = t => [...String(t)].reduce((a, c) => a + (c > '⺀' ? 21 : c === ' ' ? 6 : 12.5), 18), cw = i => Math.max(...b.rows.map(r => tw(r[i] ?? ''))), w0 = Math.max(104, b.head[0].length * 19 + 14, cw(0)), ws = b.head.map((c, i) => i ? Math.max(92, c.length * 18.5 + 18, cw(i)) : w0), W = ws.reduce((a, c) => a + c, 0), H = 44 + b.rows.length * h; let s = '', x = 0;
  (b.hi || []).forEach(j => { s += `<rect x="0" y="${44 + j * h}" width="${W}" height="${h}" style="fill:var(--hit)"/>`; });
  b.head.forEach((c, i) => { s += T(x + ws[i] / 2, 29, c, 18, 'middle', 'font-weight:500'); b.rows.forEach((r, j) => { s += T(x + ws[i] / 2, 44 + j * h + h / 2 + 7, r[i], i ? 21 : 19, 'middle', i ? '' : 'font-weight:500'); }); x += ws[i]; });
  for (let j = 1; j < b.rows.length; j++) s += `<path d="M0 ${44 + j * h}H${W}" style="stroke:var(--line)" stroke-width="1.5"/>`;
  return svg(W, H + 4, s + `<path d="M0 44H${W}M${ws[0]} 4V${H}" style="stroke:var(--ink)" stroke-width="2"/>`);
};
/* 統計圖。hist：直方圖；poly：點在組中點；cum：點在右端，從 0 開始。v2 是第二條線；hi 標點，seg 標一段 */
BOARDS.chart = b => {
  const g = b.v.length, L = 44, W = 450, Tp = b.v2 ? 78 : 50, PH = 210, B0 = Tp + PH, pw = W - L - 24, bw = pw / g, cum = b.type === 'cum', mx = Math.max(...b.v, ...(b.v2 || [])), st = cum ? mx / 5 : mx > 40 ? 20 : mx > 20 ? 10 : 5, top = cum ? mx : Math.ceil(mx / st) * st;
  const px = i => L + i * bw, py = v => B0 - v / top * PH, hot = i => (b.hi || []).includes(i); let s = '';
  for (let v = 0; v <= top + 1e-9; v += st) s += `<path d="M${L} ${py(v)}H${L + pw}" style="stroke:var(--line)" stroke-width="1"/>` + T(L - 8, py(v) + 6, +v.toFixed(1), 16, 'end', 'font-weight:500');
  s += T(4, 20, b.y, 17, 'start', 'font-weight:500');
  if (b.type === 'hist') b.v.forEach((v, i) => { const y = py(v), r = Math.min(4, B0 - y); s += `<path d="M${px(i) + 1} ${B0}V${y + r}q0 ${-r} ${r} ${-r}H${px(i + 1) - 1 - r}q${r} 0 ${r} ${r}V${B0}Z" style="fill:${hot(i) ? 'var(--c)' : 'var(--b)'}"/>` + T(px(i) + bw / 2, y - 8, v, 18); });
  for (let i = 0; i <= g; i++) s += `<path d="M${px(i)} ${B0}v6" style="stroke:var(--ink)" stroke-width="1.5"/>` + T(px(i), B0 + 25, b.lo + i * b.st, 17, 'middle', 'font-weight:500');
  s += `<path d="M${L} ${B0}H${L + pw}" style="stroke:var(--ink)" stroke-width="2"/>` + T(W - 2, B0 + 48, `（${b.x}）`, 16, 'end', 'font-weight:500');
  if (b.type !== 'hist') {
    const at = i => cum ? px(i + 1) : px(i) + bw / 2, mark = (x, y, k, on) => k ? `<rect x="${x - 6}" y="${y - 6}" width="12" height="12" style="fill:${on ? 'var(--c)' : 'var(--a)'};stroke:var(--board)" stroke-width="2"/>` : `<circle cx="${x}" cy="${y}" r="${on ? 8 : 6}" style="fill:${on ? 'var(--c)' : 'var(--b)'};stroke:var(--board)" stroke-width="2"/>`;
    b.v.forEach((v, i) => { if (hot(i)) s += `<path d="M${at(i)} ${B0}V${py(Math.max(v, b.v2 ? b.v2[i] : 0))}" style="stroke:var(--ink)" stroke-width="1.5" stroke-dasharray="4 4"/>`; });
    if (b.seg != null) s += `<path d="M${px(b.seg)} ${py(b.seg ? b.v[b.seg - 1] : 0)}H${px(b.seg + 1)}V${py(b.v[b.seg])}Z" style="fill:var(--hit);stroke:var(--ink)" stroke-width="1.5"/>`;
    [b.v, b.v2].forEach((v, k) => { if (!v) return; const o = k ? b.v : b.v2;
      s += `<path d="${cum ? `M${px(0)} ${B0}` : ''}${v.map((n, i) => (i || cum ? 'L' : 'M') + at(i) + ' ' + py(n)).join('')}" style="fill:none;stroke:var(--${k ? 'a' : 'b'})" stroke-width="3" stroke-linejoin="round"${k ? ' stroke-dasharray="9 5"' : ''}/>`;
      if (cum && !k) s += mark(px(0), B0, 0);
      v.forEach((n, i) => { s += mark(at(i), py(n), k, hot(i)); const lowr = o && (n < o[i]), same = o && n === o[i]; if (!(k && same)) s += T(at(i) + (o ? (lowr ? 15 : -6) : cum && i < g - 1 ? -9 : 0), lowr ? Math.min(py(n) + 23, B0 - 5) : py(n) - 12, n, 18, o || !cum || i === g - 1 ? 'middle' : 'end', 'paint-order:stroke;stroke:var(--board);stroke-width:5px'); }); });
    if (b.names) b.names.forEach((n, k) => { const x = L + 6 + k * 150; s += `<path d="M${x} 44h44" style="stroke:var(--${k ? 'a' : 'b'})" stroke-width="3"${k ? ' stroke-dasharray="9 5"' : ''}/>` + mark(x + 22, 44, k) + T(x + 54, 50, n, 18, 'start'); });
  }
  return svg(W, B0 + 56, s);
};

/* f：[[係數, 常數], …] 每個括號；x：目前位置；dots：要標出來的解 */
BOARDS.line = b => {
  const lo = b.lo ?? -8, hi = b.hi ?? 8, W = 520, P = 26, px = v => P + (v - lo) / (hi - lo) * (W - 2 * P);
  const val = ([m, c]) => m * b.x + c, name = b.names, v = b.f.map(val), pr = v.reduce((t, n) => t * n, 1);
  let s = '', y = 6;
  if (b.x != null) {
    v.forEach((n, i) => { const z = 330, u = Math.min(150, Math.abs(n) * 12), hit = n === 0;
      if (hit) s += `<rect x="2" y="${y}" width="${W - 4}" height="44" rx="8" style="fill:var(--hit)"/>`;
      s += T(14, y + 30, name[i], 22, 'start') + T(160, y + 30, '= ' + M(n), 24, 'end') + `<line x1="${z}" x2="${z}" y1="${y + 4}" y2="${y + 40}" style="stroke:var(--dim)" stroke-width="2"/>`
        + (n ? `<rect x="${n > 0 ? z : z - u}" y="${y + 10}" width="${u}" height="24" style="fill:${n > 0 ? 'var(--b)' : 'var(--a)'}"/>` : ''); y += 50; });
    s += T(14, y + 34, '乘起來', 22, 'start') + T(160, y + 34, '= ' + M(pr), 28, 'end') + (pr === 0 ? T(196, y + 34, '等於 0，找到解了', 21, 'start') : ''); y += 52;
  }
  y += 34; s += `<line x1="8" x2="${W - 8}" y1="${y}" y2="${y}" style="stroke:var(--ink)" stroke-width="3"/>`;
  for (let i = lo; i <= hi; i++) s += `<line x1="${px(i)}" x2="${px(i)}" y1="${y - 7}" y2="${y + 7}" style="stroke:var(--ink)" stroke-width="2"/>` + T(px(i), y + 30, M(i), 16, 'middle', 'font-weight:500');
  (b.dots || []).forEach(d => { s += `<circle cx="${px(d)}" cy="${y}" r="11" style="fill:var(--c);stroke:var(--ink)" stroke-width="2.5"/>`; });
  if (b.x != null) s += `<path d="M${px(b.x)} ${y - 10}l-11 -18h22z" style="fill:var(--a);stroke:var(--ink)" stroke-width="2"/>`;
  return svg(W, y + 40, s);
};
}

/* 第 1 到 3 章用的圖 */
{
const X0 = (x, y, t, s = 20, a = 'middle', st = '') => { const m = /^(.*?)√(\d+)$/.exec(String(t)); if (!m) return `<text x="${x}" y="${y}" font-size="${s}" text-anchor="${a}" style="${st}">${t}</text>`;
  const w = c => [...c].reduce((n, k) => n + (k === ' ' ? .23 : .58), 0) * s, P = w(m[1]), N = w(m[2]), R = s * .55, z = x - (a === 'middle' ? .5 : a === 'end' ? 1 : 0) * (P + R + N) + P, h = y - s * .92;
  return (m[1] ? X0(z - 1, y, m[1], s, 'end', st) : '') + `<path d="M${z + 1} ${y - s * .34}l${s * .13} ${-s * .07}L${z + s * .3} ${y + s * .06}L${z + R} ${h}H${z + R + N + 3}" style="fill:none;stroke:var(--ink)" stroke-width="${s * .085}"/>` + X0(z + R + 2, y, m[2], s, 'start', st); };
const wrap = (w, h, s) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${s}</svg>`;
const ln = (d, c = 'ink', w = 2.5, x = '') => `<path d="${d}" style="fill:none;stroke:var(--${c})" stroke-width="${w}" stroke-linejoin="round" ${x}/>`;

/* 直式除法：d 除式；q 商；n 被除式；rows 每一步（奇數列下面畫線）。三欄依序是 x²、x、常數 */
BOARDS.div = b => {
  const X = 130, W = 86, h = 38, at = i => X + 14 + i * W + W - 12; let s = X0(X - 14, 84, b.d, 22, 'end'), y = 84;
  s += `<rect x="${X}" y="14" width="${3 * W + 14}" height="38" style="fill:var(--hit)"/>` + ln(`M${X - 4} 102Q${X + 6} 78 ${X} 54H${X + 3 * W + 14}`);
  const row = (r, y) => r.map((c, i) => c === '' ? '' : X0(at(i), y, c, 22, 'end')).join('');
  s += row(b.q, 42) + row(b.n, 84);
  b.rows.forEach((r, i) => { y += h; s += row(r, y); if (i % 2 === 0) s += ln(`M${X + 6} ${y + 9}H${X + 3 * W + 14}`, 'ink', 1.8); });
  return wrap(X + 3 * W + 24, y + 16, s);
};
/* 放大的數線：lo 到 hi，每 st 一格；v 是點的位置 */
BOARDS.near = b => {
  const W = 520, P = 44, y = 92, px = v => P + (v - b.lo) / (b.hi - b.lo) * (W - 2 * P), n = Math.round((b.hi - b.lo) / b.st); let s = ln(`M8 ${y}H${W - 8}`, 'ink', 3);
  for (let i = 0; i <= n; i++) { const v = +(b.lo + i * b.st).toFixed(3), big = i === 0 || i === n || n < 6; s += ln(`M${px(v)} ${y - (big ? 12 : 7)}V${y + (big ? 12 : 7)}`, 'ink', 2) + (big || n <= 10 ? X0(px(v), y + 34, M(v), big ? 20 : 15, 'middle', big ? '' : 'font-weight:500') : ''); }
  if (b.sub) b.sub.forEach(([v, t]) => { s += X0(px(v), y + 60, t, 17, 'middle', 'font-weight:500'); });
  if (b.v != null) s += `<circle cx="${px(b.v)}" cy="${y}" r="9" style="fill:var(--c);stroke:var(--ink)" stroke-width="2.5"/>` + X0(px(b.v), y - 24, b.lab, 24);
  return wrap(W, y + (b.sub ? 72 : 46), s);
};
/* 坐標平面上的兩點和直角三角形 */
BOARDS.xy = b => {
  const [p, q] = [b.p, b.q], all = [0, p[0], q[0]], al2 = [0, p[1], q[1]], x0 = Math.min(...all) - 1, x1 = Math.max(...all) + 2, y0 = Math.min(...al2) - 1, y1 = Math.max(...al2) + 2, u = Math.min(440 / (x1 - x0), 300 / (y1 - y0)), X = v => 10 + (v - x0) * u, Y = v => 10 + (y1 - v) * u, W = (x1 - x0) * u + 20, H = (y1 - y0) * u + 20; let s = '';
  for (let i = x0; i <= x1; i++) s += ln(`M${X(i)} ${Y(y0)}V${Y(y1)}`, 'line', 1); for (let i = y0; i <= y1; i++) s += ln(`M${X(x0)} ${Y(i)}H${X(x1)}`, 'line', 1);
  s += ln(`M${X(x0)} ${Y(0)}H${X(x1)}M${X(0)} ${Y(y0)}V${Y(y1)}`, 'ink', 2) + X0(X(x1) - 4, Y(0) - 8, 'x', 17, 'end') + X0(X(0) + 8, Y(y1) + 15, 'y', 17, 'start');
  s += `<path d="M${X(p[0])} ${Y(p[1])}H${X(q[0])}V${Y(q[1])}Z" style="fill:var(--hit);stroke:none"/>` + ln(`M${X(p[0])} ${Y(p[1])}H${X(q[0])}V${Y(q[1])}`, 'b', 2.5, 'stroke-dasharray="6 4"') + ln(`M${X(p[0])} ${Y(p[1])}L${X(q[0])} ${Y(q[1])}`, 'a', 3.5);
  const hal = 'paint-order:stroke;stroke:var(--board);stroke-width:5px', up = q[1] > p[1], rt = q[0] > p[0];
  s += X0((X(p[0]) + X(q[0])) / 2, Y(p[1]) + (up ? 22 : -8), Math.abs(q[0] - p[0]), 19, 'middle', hal) + X0(X(q[0]) + (rt ? 9 : -9), (Y(p[1]) + Y(q[1])) / 2 + 6, Math.abs(q[1] - p[1]), 19, rt ? 'start' : 'end', hal);
  [[p, 'A', rt ? -1 : 1], [q, 'B', rt ? 1 : -1]].forEach(([c, n, k]) => { s += `<circle cx="${X(c[0])}" cy="${Y(c[1])}" r="6" style="fill:var(--c);stroke:var(--ink)" stroke-width="2"/>` + X0(X(c[0]) + k * 11, Y(c[1]) + (n === 'A' ? (up ? 20 : -8) : up ? -8 : 20), n, 20, k > 0 ? 'start' : 'end', hal); });
  return wrap(W, H, s);
};
/* 直角三角形，斜邊朝下，畫出斜邊上的高 */
BOARDS.alt = b => { const A = [178, 26], B = [40, 190], C = [390, 190], r = '';
  return wrap(430, 230, `<path d="M${A}L${B}L${C}Z" style="fill:color-mix(in srgb,var(--b) 25%,var(--board));stroke:var(--ink)" stroke-width="3" stroke-linejoin="round"/>` + ln(`M178 26V190`, 'a', 3, 'stroke-dasharray="7 5"') + ln('M178 174H194V190') + ln('M165 41L181 53L193 37') + r + X0(96, 100, b.a, 23, 'end') + X0(300, 98, b.b, 23, 'start') + X0(215, 220, b.c, 23) + X0(188, 132, b.h, 23, 'start')); };
/* 等腰三角形和底邊上的高 */
BOARDS.iso = b => wrap(420, 236, `<path d="M210 20L70 190H350Z" style="fill:color-mix(in srgb,var(--b) 25%,var(--board));stroke:var(--ink)" stroke-width="3" stroke-linejoin="round"/>` + ln('M210 20V190', 'a', 3, 'stroke-dasharray="7 5"') + ln('M210 174H226V190') + X0(128, 98, b.s, 23, 'end') + X0(292, 98, b.s, 23, 'start') + X0(210, 224, b.b, 23) + X0(222, 130, b.h, 23, 'start'));

/* 數線上的跳躍：from 出發，steps 每一步；ask：終點先寫問號；marks：[位置, 標籤] */
BOARDS.jump = b => {
  const W = 520, P = 30, y = 112, { lo, hi } = b, px = v => P + (v - lo) / (hi - lo) * (W - 2 * P), st = [1, 2, 5, 10, 20, 50].find(k => (hi - lo) / k <= 21), ls = [1, 2, 5, 10, 20, 50].find(k => (hi - lo) / k <= 13); let s = ln(`M8 ${y}H${W - 8}`, 'ink', 3), v = b.from;
  for (let i = Math.ceil(lo / st) * st; i <= hi; i += st) s += ln(`M${px(i)} ${y - 7}V${y + 7}`, 'ink', 2) + (i % ls ? '' : X0(px(i), y + 29, M(i), 16, 'middle', 'font-weight:500'));
  const dot = (x, c, r = 9) => `<circle cx="${px(x)}" cy="${y}" r="${r}" style="fill:var(--${c});stroke:var(--ink)" stroke-width="2.5"/>`; let ds = '';
  if (b.from != null) { ds += dot(v, 'ink', 6); (b.steps || []).forEach((d, i) => { const a = px(v), e = px(v + d), z = (a + e) / 2, h = 52 + i * 20, k = d > 0 ? 1 : -1, c = d > 0 ? 'b' : 'a'; s += ln(`M${a} ${y - 9}Q${z} ${y - h * 1.7} ${e} ${y - 11}`, c, 3) + `<path d="M${e} ${y - 9}l${-k * 13} -5l${k * 5} -9z" style="fill:var(--${c})"/>` + X0(z + (i ? 14 * k : 0), y - h * .88 - (i ? 16 : 6), d > 0 ? '+' + d : M(d), 20); v += d; }); if (b.steps?.length) ds += b.ask ? '' : dot(v, 'c'); }
  (b.marks || []).forEach(([x, t, up]) => { ds += dot(x, 'c') + X0(px(x), up ? y - 20 : y + 58, t, 21); });
  return wrap(W, y + 72, s + ds);
};
/* 天平：l、r 是兩邊的砝碼，含 x 的是藍色 */
BOARDS.bal = b => {
  const W = 480, box = (t, x, y) => { const v = /[a-z]/.test(t); return `<rect x="${x}" y="${y}" width="46" height="40" rx="6" style="fill:${v ? 'color-mix(in srgb,var(--b) 25%,var(--board))' : 'var(--hit)'};stroke:var(--ink)" stroke-width="2"/>` + X0(x + 23, y + 27, t, 20); };
  const side = (a, cx) => a.map((t, i) => { const r = Math.floor(i / 4), n = Math.min(4, a.length - r * 4); return box(t, cx - n * 25 + (i % 4) * 50 + 2, 104 - r * 44); }).join('') + ln(`M${cx - 104} 148H${cx + 104}`, 'ink', 4);
  return wrap(W, 214, side(b.l, 116) + side(b.r, 364) + ln('M116 148V166H364V148M240 166V200M190 200H290', 'ink', 4));
};
const vz = (t, w) => Math.min(23, w / (String(t).length * .47));
/* 兩個圈：L、M、R 是三塊的質因數 */
BOARDS.venn = b => wrap(480, 232, `<circle cx="180" cy="126" r="98" style="fill:color-mix(in srgb,var(--b) 25%,transparent);stroke:var(--ink)" stroke-width="2.5"/><circle cx="300" cy="126" r="98" style="fill:color-mix(in srgb,var(--c) 30%,transparent);stroke:var(--ink)" stroke-width="2.5"/>` + X0(70, 34, b.a, 24) + X0(410, 34, b.b, 24) + X0(132, 134, b.L, vz(b.L, 112)) + X0(240, 134, b.M, vz(b.M, 70)) + X0(348, 134, b.R, vz(b.R, 112)));
/* 長條切格：rows 每列 [總格數, 塗色格數, 標籤]；格數可以超過一條 */
BOARDS.strip = b => { const X = 96, w = 360, h = 44; let s = ''; b.rows.forEach(([n, k, t], j) => { const y = 10 + j * 62; s += X0(X - 12, y + 29, t, 21, 'end'); for (let i = 0; i < n; i++) s += `<rect x="${X + i * w / n}" y="${y}" width="${w / n}" height="${h}" style="fill:${i < k ? (j === b.rows.length - 1 && b.rows.length > 2 ? 'var(--hit)' : 'color-mix(in srgb,var(--b) 40%,var(--board))') : 'var(--board)'};stroke:var(--ink)" stroke-width="2"/>`; }); return wrap(X + w + 20, b.rows.length * 62 + 6, s); };
/* 坐標平面：r 是範圍；pts [x, y, 標籤, 位置]；lines [a, b, c, 標籤] 代表 ax + by = c；box 塗色的多邊形；seg 線段 [x1,y1,x2,y2]（虛線） */
BOARDS.cart = b => {
  const r = b.r || 6, W = 380, m = 26, u = (W - 2 * m) / (2 * r), X = x => W / 2 + x * u, Y = y => W / 2 - y * u, st = r > 8 ? 2 : 1; let s = '';
  for (let i = -r; i <= r; i++) if (i) s += `<path d="M${X(i)} ${m}V${W - m}M${m} ${Y(i)}H${W - m}" style="stroke:var(--dim);opacity:.45" stroke-width="1"/>`;
  if (b.box) s += `<path d="M${b.box.map(([x, y]) => X(x) + ' ' + Y(y)).join('L')}Z" style="fill:color-mix(in srgb,var(--c) 32%,transparent);stroke:var(--ink)" stroke-width="2"/>`;
  s += ln(`M10 ${W / 2}H${W - 10}M${W / 2} ${W - 10}V10M${W - 18} ${W / 2 - 6}L${W - 8} ${W / 2}L${W - 18} ${W / 2 + 6}M${W / 2 - 6} 18L${W / 2} 8L${W / 2 + 6} 18`, 'ink', 2.5) + X0(W - 14, W / 2 - 12, 'x', 19) + X0(W / 2 + 16, 20, 'y', 19);
  for (let i = -r + 1; i < r; i++) if (i && i % st === 0) s += X0(X(i), W / 2 + 18, M(i), 13, 'middle', 'font-weight:500') + X0(W / 2 - 8, Y(i) + 5, M(i), 13, 'end', 'font-weight:500');
  (b.quad || []).forEach((t, i) => { s += X0(X([.55, -.55, -.55, .55][i] * r), Y([.55, .55, -.55, -.55][i] * r) + 8, t, 21); });
  (b.lines || []).forEach(([A, B, C, t], i) => { const q = []; if (B) for (const x of [-r, r]) q.push([x, (C - A * x) / B]); if (A) for (const y of [-r, r]) q.push([(C - B * y) / A, y]); const k = q.filter(([x, y]) => Math.abs(x) <= r + 1e-9 && Math.abs(y) <= r + 1e-9).sort((a, c) => a[0] - c[0] || a[1] - c[1]); if (k.length < 2) return; const [x1, y1] = k[0], [x2, y2] = k[k.length - 1]; s += ln(`M${X(x1)} ${Y(y1)}L${X(x2)} ${Y(y2)}`, i ? 'a' : 'b', 3.5); if (t) { const n = y2 > r - .6 || Math.abs(x2 - x1) < 1e-9; s += X0(Math.min(X(x2) - 8, W - 34), n ? Math.max(Y(y2) + 16, 44) : Y(y2) + (Y(y2) > W / 2 ? 24 : -12), t, 17, 'end'); } });
  /* para：[a, h, k, 顏色] 代表 y = a(x − h)² + k */
  (b.para || []).forEach(([a, h, k, c]) => { const q = Math.min(...[r, -r].map(y => (y - k) / a).filter(z => z > 0).map(Math.sqrt), 2 * r), p = []; for (let i = -40; i <= 40; i++) { const x = h + q * i / 40; if (Math.abs(x) <= r) p.push(X(x) + ' ' + Y(a * (x - h) ** 2 + k)); } s += ln('M' + p.join('L'), c || 'b', 3.5); });
  (b.seg || []).forEach(([x1, y1, x2, y2, t]) => { s += `<path d="M${X(x1)} ${Y(y1)}L${X(x2)} ${Y(y2)}" style="fill:none;stroke:var(--a)" stroke-width="3" stroke-dasharray="6 5"/>` + (t ? X0((X(x1) + X(x2)) / 2 + (x1 === x2 ? 14 : 0), (Y(y1) + Y(y2)) / 2 + (x1 === x2 ? 6 : -9), t, 19) : ''); });
  (b.pts || []).forEach(([x, y, t]) => { s += `<circle cx="${X(x)}" cy="${Y(y)}" r="7" style="fill:var(--c);stroke:var(--ink)" stroke-width="2.5"/>` + (t ? X0(X(x) + (x > r - 2.5 ? -10 : 10), Y(y) - 11, t, 19, x > r - 2.5 ? 'end' : 'start') : ''); });
  return wrap(W, W, s);
};
/* 不等式的範圍：v 界點，dir 方向，inc 有沒有等號；v2 是右邊的界點 */
BOARDS.ray = b => {
  const W = 480, P = 30, y = 84, { lo, hi } = b, px = v => P + (v - lo) / (hi - lo) * (W - 2 * P), h = 40; let s = ln(`M8 ${y}H${W - 8}`, 'ink', 3);
  for (let i = lo; i <= hi; i++) s += ln(`M${px(i)} ${y - 7}V${y + 7}`, 'ink', 2) + ((hi - lo > 14 && i % 2) ? '' : X0(px(i), y + 29, M(i), 16, 'middle', 'font-weight:500'));
  const dot = (v, inc) => `<circle cx="${px(v)}" cy="${y}" r="8" style="fill:var(--${inc ? 'a' : 'board'});stroke:var(--a)" stroke-width="3.5"/>`;
  if (b.v2 != null) s += ln(`M${px(b.v)} ${y - 8}V${y - h}H${px(b.v2)}V${y - 8}`, 'a', 3.5) + dot(b.v, b.inc) + dot(b.v2, b.inc2);
  else if (b.dir) { const e = b.dir > 0 ? W - 14 : 14; s += ln(`M${px(b.v)} ${y - 8}V${y - h}H${e}M${e - b.dir * 11} ${y - h - 7}L${e} ${y - h}L${e - b.dir * 11} ${y - h + 7}`, 'a', 3.5) + dot(b.v, b.inc); }
  (b.marks || []).forEach(v => { s += `<circle cx="${px(v)}" cy="${y}" r="6" style="fill:var(--b)"/>`; });
  return wrap(W, 126, s);
};
/* 圓形圖：parts [名稱, 百分比, 顯示的字] */
BOARDS.pie = b => { let a = -Math.PI / 2, s = ''; const c = [150, 132], R = 112, F = ['b', 'c', 'a', 'dim', 'ink'];
  b.parts.forEach(([n, p, t], i) => { const e = a + p / 50 * Math.PI, P = z => `${c[0] + R * Math.cos(z)} ${c[1] + R * Math.sin(z)}`, m = (a + e) / 2; s += `<path d="M${c.join(' ')}L${P(a)}A${R} ${R} 0 ${p > 50 ? 1 : 0} 1 ${P(e)}Z" style="fill:color-mix(in srgb,var(--${F[i]}) 34%,var(--board));stroke:var(--ink)" stroke-width="2.5"/>` + X0(c[0] + R * .62 * Math.cos(m), c[1] + R * .62 * Math.sin(m) + 6, n, 18) + (t ? X0(290, 60 + i * 40, n + '　' + t, 19, 'start') : ''); a = e; });
  return wrap(480, 262, s); };
/* 疊方塊：h[列][行] 是高度，最後一列在最前面 */
BOARDS.cube = b => { const u = 44, d = 20, R = b.h.length, C = b.h[0].length, H = Math.max(...b.h.flat()), Y = H * u + (R - 1) * d + 34; let s = '';
  b.h.forEach((row, r) => row.forEach((n, c) => { for (let k = 0; k < n; k++) { const x = 60 + c * u + (R - 1 - r) * d, y = Y - (k + 1) * u - (R - 1 - r) * d, S = 'stroke:var(--ink)" stroke-width="2" stroke-linejoin="round'; s += `<path d="M${x} ${y}h${u}v${u}h${-u}z" style="fill:color-mix(in srgb,var(--b) 26%,var(--board));${S}"/><path d="M${x} ${y}l${d} ${-d}h${u}l${-d} ${d}z" style="fill:var(--board);${S}"/><path d="M${x + u} ${y}l${d} ${-d}v${u}l${-d} ${d}z" style="fill:color-mix(in srgb,var(--c) 45%,var(--board));${S}"/>`; } }));
  return wrap(130 + C * u + R * d, Y + 34, s + X0(60 + C * u / 2, Y + 24, '前', 18)); };
/* 方格圖：每個是 [標題, [[1,0],...]] 的塗色格 */
BOARDS.view = b => { const u = 34; let x = 14, s = '', H = 0; b.v.forEach(([t, g]) => { const w = g[0].length * u; s += X0(x + Math.max(w, 60) / 2, 24, t, 18); g.forEach((r, i) => r.forEach((v, j) => { if (v) s += `<rect x="${x + (Math.max(w, 60) - w) / 2 + j * u}" y="${38 + i * u}" width="${u}" height="${u}" style="fill:color-mix(in srgb,var(--b) 26%,var(--board));stroke:var(--ink)" stroke-width="2.5"/>` + (typeof v === 'string' ? X0(x + (Math.max(w, 60) - w) / 2 + j * u + u / 2, 38 + i * u + 24, v, 18) : ''); })); H = Math.max(H, g.length); x += Math.max(w, 60) + 30; }); const W = Math.max(x, 340); return wrap(W, 50 + H * u, `<g transform="translate(${(W - x + 16) / 2} 0)">${s}</g>`); };
/* 一般幾何圖：poly 多邊形 [[x,y]...]、seg [x1,y1,x2,y2,虛線?,顏色]、lab [x,y,字,大小]、ang [x,y,起,迄,字,半徑]（度，逆時針）、circ [x,y,r,塗色?]、dot [x,y]、rt 直角 [x,y,方向角]；座標向上為正 */
BOARDS.geo = b => { const W = b.w || 440, H = b.hh || 260, Y = y => H - y, g = Math.PI / 180; let s = '';
  (b.circ || []).filter(c => c[3]).forEach(([x, y, r, f]) => { s += `<circle cx="${x}" cy="${Y(y)}" r="${r}" style="fill:${f ? 'color-mix(in srgb,var(--b) 18%,var(--board))' : 'none'};stroke:var(--ink)" stroke-width="3"/>`; });
  (b.poly || []).forEach((p, i) => { const f = p.f ?? (i ? 'c' : 'b'), q = p.p || p; s += `<path d="M${q.map(([x, y]) => x + ' ' + Y(y)).join('L')}Z" style="fill:${f === 'no' ? 'none' : `color-mix(in srgb,var(--${f}) 26%,var(--board))`};stroke:var(--ink)" stroke-width="3" stroke-linejoin="round"/>`; });
  (b.circ || []).filter(c => !c[3]).forEach(([x, y, r, f]) => { s += `<circle cx="${x}" cy="${Y(y)}" r="${r}" style="fill:${f ? 'color-mix(in srgb,var(--b) 18%,var(--board))' : 'none'};stroke:var(--ink)" stroke-width="3"/>`; });
  (b.sec || []).forEach(([x, y, r, a, e, f]) => { s += `<path d="M${x} ${Y(y)}L${x + r * Math.cos(a * g)} ${Y(y + r * Math.sin(a * g))}A${r} ${r} 0 ${e - a > 180 ? 1 : 0} 0 ${x + r * Math.cos(e * g)} ${Y(y + r * Math.sin(e * g))}Z" style="fill:color-mix(in srgb,var(--${f || 'c'}) 40%,var(--board));stroke:var(--ink)" stroke-width="2.5"/>`; });
  (b.arc || []).forEach(([x, y, r, a, e, c]) => { s += `<path d="M${x + r * Math.cos(a * g)} ${Y(y + r * Math.sin(a * g))}A${r} ${r} 0 ${e - a > 180 ? 1 : 0} 0 ${x + r * Math.cos(e * g)} ${Y(y + r * Math.sin(e * g))}" style="fill:none;stroke:var(--${c || 'a'})" stroke-width="3.5"/>`; });
  (b.seg || []).forEach(([x1, y1, x2, y2, d, c]) => { s += `<path d="M${x1} ${Y(y1)}L${x2} ${Y(y2)}" style="fill:none;stroke:var(--${c || 'ink'})" stroke-width="3"${d ? ' stroke-dasharray="7 6"' : ''}/>`; });
  (b.tick || []).forEach(([x1, y1, x2, y2, n]) => { const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, mx = (x1 + x2) / 2, my = (y1 + y2) / 2; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 7, a = mx + ux * o, c = my + uy * o; s += `<path d="M${a - uy * 8} ${Y(c + ux * 8)}L${a + uy * 8} ${Y(c - ux * 8)}" style="stroke:var(--ink)" stroke-width="2.5"/>`; } });
  (b.ang || []).forEach(([x, y, a, e, t, r = 26, c]) => { const m = (a + e) / 2 * g, k = r + (String(t).length > 2 ? 20 : 15); s += `<path d="M${x + r * Math.cos(a * g)} ${Y(y + r * Math.sin(a * g))}A${r} ${r} 0 ${e - a > 180 ? 1 : 0} 0 ${x + r * Math.cos(e * g)} ${Y(y + r * Math.sin(e * g))}" style="fill:none;stroke:var(--${c || 'a'})" stroke-width="3"/>` + X0(x + k * Math.cos(m), Y(y + k * Math.sin(m)) + 6, t, 17); });
  (b.rt || []).forEach(([x, y, a, k = 14]) => { const p = z => [Math.cos(z * g) * k, Math.sin(z * g) * k], [u, v] = [p(a), p(a + 90)]; s += ln(`M${x + u[0]} ${Y(y + u[1])}L${x + u[0] + v[0]} ${Y(y + u[1] + v[1])}L${x + v[0]} ${Y(y + v[1])}`, 'ink', 2.5); });
  (b.dot || []).forEach(([x, y, c]) => { s += `<circle cx="${x}" cy="${Y(y)}" r="6" style="fill:var(--${c || 'c'});stroke:var(--ink)" stroke-width="2.5"/>`; });
  (b.lab || []).forEach(([x, y, t, z = 20]) => { s += X0(x, Y(y) + 7, t, z); });
  return wrap(W, H, s); };
/* 盒狀圖：rows [名稱, [最小, Q1, 中位數, Q3, 最大]]；num 時標出五個數 */
BOARDS.boxp = b => { const X = b.rows.some(r => r[0]) ? 50 : 20, W = 480, px = v => X + 12 + (v - b.lo) / (b.hi - b.lo) * (W - X - 36), g = b.num ? 92 : 70, y0 = b.rows.length * g + 12; let s = '';
  for (let v = b.lo; v <= b.hi; v += b.st) s += `<path d="M${px(v)} 8V${y0 + 6}" style="stroke:var(--dim);opacity:.45" stroke-width="1"/>` + X0(px(v), y0 + 26, v, 16, 'middle', 'font-weight:500');
  b.rows.forEach(([n, v], i) => { const y = i * g + (b.num ? 58 : 40), p = v.map(px); s += X0(20, y + 7, n, 20) + ln(`M${p[0]} ${y}H${p[1]}M${p[3]} ${y}H${p[4]}M${p[0]} ${y - 11}V${y + 11}M${p[4]} ${y - 11}V${y + 11}`, 'ink', 2.5) + `<rect x="${p[1]}" y="${y - 21}" width="${p[3] - p[1]}" height="42" style="fill:color-mix(in srgb,var(--${i ? 'c' : 'b'}) 30%,var(--board));stroke:var(--ink)" stroke-width="2.5"/>` + ln(`M${p[2]} ${y - 21}V${y + 21}`, 'a', 4) + (b.num ? v.map((t, j) => X0(p[j], y - 29, t, 18)).join('') : ''); });
  return wrap(W, y0 + 36, s + ln(`M${X} ${y0}H${W - 8}`)); };
/* 樹狀圖：a 第一層，b 第二層（每枝不同時給陣列的陣列）；hi 是塗色的結果；hide 不寫結果 */
BOARDS.tree = b => { const B = b.a.map((_, i) => Array.isArray(b.b[0]) ? b.b[i] : b.b), n = B.flat().length, h = n > 6 ? 32 : 40, W = 420; let s = '', k = 0; const H = n * h + 34, y0 = 34 + n * h / 2;
  s += X0(150, 18, '第一個', 16, 'middle', 'font-weight:500') + X0(276, 18, '第二個', 16, 'middle', 'font-weight:500') + (b.hide ? '' : X0(372, 18, '結果', 16, 'middle', 'font-weight:500'));
  b.a.forEach((t, i) => { const ys = B[i].map((_, j) => 34 + (k + j + .5) * h), m = (ys[0] + ys[ys.length - 1]) / 2; s += ln(`M44 ${y0}L126 ${m}`, 'ink', 2.5) + X0(150, m + 7, t, 20); B[i].forEach((u, j) => { const y = ys[j]; if ((b.hi || []).includes(k)) s += `<rect x="332" y="${y - h / 2 + 3}" width="80" height="${h - 6}" rx="6" style="fill:var(--hit)"/>`; s += ln(`M174 ${m}L252 ${y}`, 'b', 2.5) + X0(276, y + 7, u, 20) + (b.hide ? '' : X0(372, y + 7, t + u, 19)); k++; }); });
  return wrap(W, H, s + `<circle cx="44" cy="${y0}" r="6" style="fill:var(--c);stroke:var(--ink)" stroke-width="2.5"/>`); };
/* 圓柱（cyl）和圓錐（cone）：r 半徑、h 高、l 母線 */
BOARDS.round = b => { const F = 'fill:color-mix(in srgb,var(--b) 26%,var(--board));stroke:var(--ink)" stroke-width="3" stroke-linejoin="round', dash = 'stroke-dasharray="7 6"', L3 = (x, y, t, a = 'middle') => t == null ? '' : X0(x, y, t, 20, a); let s = '';
  if (b.k === 'cyl') s = `<path d="M120 50V180A90 26 0 0 0 300 180V50" style="${F}"/><ellipse cx="210" cy="50" rx="90" ry="26" style="fill:color-mix(in srgb,var(--c) 30%,var(--board));stroke:var(--ink)" stroke-width="3"/>` + ln('M120 180A90 26 0 0 1 300 180', 'ink', 2, dash) + ln('M210 50H300', 'a', 3) + `<circle cx="210" cy="50" r="4" style="fill:var(--ink)"/>` + L3(252, 69, b.r) + L3(314, 122, b.h, 'start');
  else s = `<path d="M210 16L110 182A100 27 0 0 0 310 182Z" style="${F}"/>` + ln('M110 182A100 27 0 0 1 310 182', 'ink', 2, dash) + ln('M210 182H310', 'a', 3) + `<circle cx="210" cy="182" r="4" style="fill:var(--ink)"/>` + L3(256, 201, b.r) + (b.h == null ? '' : ln('M210 16V182', 'b', 3, dash) + ln('M210 168H224V182', 'ink', 2) + L3(196, 122, b.h, 'end')) + L3(274, 92, b.l, 'start');
  return wrap(420, 220, s); };
BK = { X0, ln, wrap };
}
