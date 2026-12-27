/* ---- 五下的圖 ---- */
{
/* 長方體（可以好幾塊）：b 每塊 { p: [x, y, z], s: [長, 寬, 高], f: 顏色, g: 1 畫出 1 單位的格線 }。x 往右、y 往後、z 往上。
   lab 每個 [x, y, z, 文字, 對齊, dx, dy]；dl 是第一塊的長、寬、高要寫什麼 */
const obl = ([x, y, z]) => [x + y * .5, -z - y * .38];
const behind = (a, b) => a.p[1] >= b.p[1] + b.s[1] - 1e-9 || a.p[0] + a.s[0] <= b.p[0] + 1e-9 || a.p[2] + a.s[2] <= b.p[2] + 1e-9;
const order3 = L => { L = [...L]; const o = []; while (L.length) { let i = L.findIndex(a => L.every(c => c === a || behind(a, c) && !(behind(c, a) && !behind(a, c)))); if (i < 0) i = 0; o.push(L.splice(i, 1)[0]); } return o; };
const cube8 = ({ p: [x, y, z], s: [l, w, h] }) => [[x, y, z], [x + l, y, z], [x + l, y, z + h], [x, y, z + h], [x, y + w, z], [x + l, y + w, z], [x + l, y + w, z + h], [x, y + w, z + h]];
const SHADE = { keep: ['keep', 'color-mix(in srgb,var(--b) 18%,var(--board))', 'color-mix(in srgb,var(--b) 50%,var(--board))'], add: ['add', 'color-mix(in srgb,var(--ok) 22%,var(--board))', 'color-mix(in srgb,var(--ok) 58%,var(--board))'], cut: ['cut', 'color-mix(in srgb,var(--a) 24%,var(--board))', 'color-mix(in srgb,var(--a) 60%,var(--board))'] };
const drawBox = (b, F) => { const c = cube8(b).map(p => F(obl(p))), S = SHADE[b.f || 'keep'], q = i => i.map(k => c[k]); let s = pg(q([0, 1, 2, 3]), S[0], 2.5) + pg(q([3, 2, 6, 7]), S[1], 2.5) + pg(q([1, 5, 6, 2]), S[2], 2.5);
  if (b.g) { const [x, y, z] = b.p, [l, w, h] = b.s, L = (a, e) => { s += ln(`M${F(obl(a))}L${F(obl(e))}`, 'ink', 1); };
    for (let i = 1; i < l; i++) { L([x + i, y, z], [x + i, y, z + h]); L([x + i, y, z + h], [x + i, y + w, z + h]); }
    for (let i = 1; i < h; i++) { L([x, y, z + i], [x + l, y, z + i]); L([x + l, y, z + i], [x + l, y + w, z + i]); }
    for (let i = 1; i < w; i++) { L([x, y + i, z + h], [x + l, y + i, z + h]); L([x + l, y + i, z], [x + l, y + i, z + h]); } } return s; };
const dims = (p, [l, w, h], [a, b, c] = []) => { const [x, y, z] = p; return [[x + l / 2, y, z, a, 'middle', 0, 20], [x + l, y + w / 2, z, b, 'start', 10, 12], [x, y, z + h / 2, c, 'end', -10, 0]].filter(t => t[3] != null); };
BOARDS.box3 = b => { const f = fit(b.b.flatMap(cube8).map(obl), b.W || 260, b.H || 170, 92, 34); let s = order3(b.b).map(z => drawBox(z, f.f)).join('');
  [...(b.dl ? dims(b.b[0].p, b.b[0].s, b.dl) : []), ...(b.lab || [])].forEach(([x, y, z, t, a = 'middle', dx = 0, dy = 0]) => { const p = f.f(obl([x, y, z])); s += T(p[0] + dx, p[1] + dy + 6, t, 18, a, HALO); }); return svg(f.w, f.h, s); };
/* 一層一層疊：x 是疊了幾層 */
BOARDS.layers = b => { const n = b.x ?? b.h, f = fit(cube8({ p: [0, 0, 0], s: [b.l, b.w, b.h] }).map(obl), 260, 165, 60, 14); return svg(f.w, f.h + 34, (n ? drawBox({ p: [0, 0, 0], s: [b.l, b.w, n], g: 1 }, f.f) : '') + T(f.w / 2, f.h + 22, b.q ? `一排 ${b.l} 個，一層 ${b.w} 排，疊 ${n} 層` : `一層 ${b.l * b.w} 個，${n} 層是 ${b.l * b.w * n} 個`, 19)); };
/* 透明的水箱：water 是水深，dl 是長、寬、高的標示，wl 是水深的標示 */
BOARDS.tank = b => { const f = fit(cube8({ p: [0, 0, 0], s: [b.l, b.w, b.h] }).map(obl), 250, 175, 92, 30), P = p => f.f(obl(p)), { l, w, h } = b, L = (...a) => 'M' + a.map(P).join('L'); let s = '';
  if (b.water) s += drawBox({ p: [0, 0, 0], s: [l, w, b.water] }, f.f); s += ln(L([0, 0, 0], [0, w, 0], [l, w, 0]) + L([0, w, 0], [0, w, h]), 'dim', 1.8, DASH);
  s += ln(L([0, 0, 0], [l, 0, 0], [l, 0, h], [0, 0, h], [0, 0, 0]) + L([0, 0, h], [0, w, h], [l, w, h], [l, 0, h]) + L([l, w, h], [l, w, 0], [l, 0, 0]), 'ink', 2.8);
  dims([0, 0, 0], [l, w, h], b.dl).forEach(([x, y, z, t, a, dx, dy]) => { const p = P([x, y, z]); s += T(p[0] + dx, p[1] + dy + 6, t, 18, a, HALO); }); if (b.wl) { const p = P([l / 2, 0, b.water / 2]); s += T(p[0], p[1] + 6, b.wl, 18, 'middle', HALO); } return svg(f.w, f.h, s); };
/* 放進石頭前後的水面：h 容器高，a 前、c 後，la、lc 標示；full 是滿出來的樣子 */
BOARDS.rise = b => { const H = 150, W = 130, Y = 22, one = (X, v, t, st, name) => { const y = Y + H * (1 - v / b.h); return `<rect x="${X}" y="${y}" width="${W}" height="${Y + H - y}" style="fill:${FILL.keep}"/>` + ln(`M${X} ${y}h${W}`, 'b', 3) + (st ? `<path d="M${X + 38} ${Y + H - 3}l6 -26l22 -14l26 12l8 28z" style="fill:${FILL.cut};stroke:var(--ink)" stroke-width="2.5"/>` : '') + ln(`M${X} ${Y - 8}V${Y + H}H${X + W}V${Y - 8}`, 'ink', 3.5) + T(X + W / 2, y - 7, t, 17, 'middle', HALO) + T(X + W / 2, Y + H + 26, name, 17, 'middle', THIN); };
  return svg(400, Y + H + 38, one(40, b.a, b.la, b.rev, b.n1 || '放進去以前') + one(230, b.c, b.lc, !b.rev, b.n2 || '放進去以後') + T(200, Y + H / 2 + 8, '→', 28)); };
/* 有厚度的箱子，從前面切開看：L 外面的長，H 外面的高，th 厚度，lid 有沒有蓋子 */
BOARDS.thick = b => { const k = Math.min(260 / b.L, 150 / b.H), X = 84, Y = 34, W = b.L * k, H = b.H * k, t = Math.max(9, b.th * k); let s = box(X, Y, W, H, 'cut', 0, 2.5) + (b.lid ? box(X + t, Y + t, W - 2 * t, H - 2 * t, 'board', 0, 2) : `<path d="M${X + t} ${Y - 2}V${Y + H - t}H${X + W - t}V${Y - 2}" style="fill:var(--board);stroke:var(--ink)" stroke-width="2"/>`);
  s += ln(`M${X} ${Y + H + 8}v8H${X + W}v-8`, 'dim', 2) + T(X + W / 2, Y + H + 38, b.ll, 18) + T(X - 10, Y + H / 2 + 6, b.lh, 18, 'end') + T(X + W / 2, Y + H / 2 + 6, b.in || '裡面', 18) + T(X + W + 10, Y + H / 2 + 6, b.lt, 18, 'start'); return svg(X * 2 + W + 30, Y + H + 48, s); };
/* 分數乘分數：正方形是 1，直的塗 b 分之 a，橫的再取 d 分之 c。step 1 只畫第一次 */
BOARDS.farea = b => { const S = 180, X = 70, Y = 10, { a, b: B, c, d } = b; let s = ''; for (let i = 0; i < B; i++) for (let j = 0; j < (b.one ? 1 : d); j++) { const w = S * 1.3 / B, h = S / (b.one ? 1 : d), on = i < a, r = j < c; s += box(+(X + i * w).toFixed(1), +(Y + j * h).toFixed(1), +w.toFixed(1), +h.toFixed(1), on && r && !b.one ? 'cut' : on ? 'keep' : 'board', 0, 1.4); } s += box(X, Y, S * 1.3, S, 'none', 0, 3); return svg(S * 1.3 + X * 2, S + 46, s + T(X + S * .65, S + 36, b.txt || (b.one ? '藍色是第一次分的' : `全部 ${B * d} 格，粉紅色 ${a * c} 格`), 18)); };
/* 一個數字一格的直式。right：每列靠右對齊，off 是往左移幾格 */
const cells = (str, X, y, u, st = '') => { let s = '', k = 0; [...String(str)].reverse().forEach(c => { if (c === '.') { s += T(X - k * u, y, '.', 30, 'middle', 'fill:var(--a)'); return; } s += T(X - k * u - u / 2, y, c, 27, 'middle', st); k++; }); return s; };
/* 乘法直式：a、b 是字串；ask 只畫題目 */
BOARDS.vm = b => { const u = 28, len = t => String(t).replace('.', '').length, dp = t => (String(t).split('.')[1] || '').length, A = +String(b.a).replace('.', ''), B = +String(b.b).replace('.', ''), D = dp(b.a) + dp(b.b), P = String(A * B).padStart(D + 1, '0'), r = D ? P.slice(0, -D) + '.' + P.slice(-D) : P, bd = String(B).split('').reverse(), parts = bd.length > 1 ? bd.map((c, i) => [A * +c, i]).filter(p => p[0]) : [], n = Math.max(len(r), len(b.a), len(b.b) + 1), W = Math.max(230, n * u + 60), X = (W + n * u) / 2; let y = 34, s = cells(b.a, X, y, u);
  y += 38; s += T(X - n * u - 4, y, '×', 26) + cells(b.b, X, y, u) + ln(`M${X - n * u - 18} ${y + 12}H${X + 8}`); if (b.ask) return svg(W, y + 26, s); if (parts.length > 1) { parts.forEach(([v, i]) => { y += 38; s += cells(v, X - i * u, y, u, THIN); }); s += ln(`M${X - n * u - 18} ${y + 12}H${X + 8}`); } y += 42; return svg(W, y + 18, s + cells(r, X, y, u)); };
/* 除法直式：n ÷ d，商算到小數點後 k 位；橘色的 0 是補上去的 */
const ldiv = (n, d, k) => { const [i, f = ''] = String(n).split('.'), g = i + f.padEnd(k, '0'), rows = []; let r = 0, q = '', go = 0; [...g].forEach((c, j) => { r = r * 10 + +c; const t = Math.floor(r / d); q += t; if (t) { rows.push([r, t * d, j]); go = 1; } r -= t * d; }); return { g, I: i.length, f: f.length, q, rows, r }; };
BOARDS.ld = b => { const u = 27, L = ldiv(b.n, b.d, b.k ?? (String(b.n).split('.')[1] || '').length), X = String(b.d).length * 17 + 34, end = j => X + (j + 1) * u, W = Math.max(230, end(L.g.length) + 10), dp = L.g.length > L.I; let y = 78, s = ln(`M${X - 8} 86Q${X + 2} 66 ${X - 6} 46H${end(L.g.length - 1) + 8}`) + T(X - 16, 78, b.d, 26, 'end');
  [...L.g].forEach((c, j) => { s += T(end(j) - u / 2, y, c, 27, 'middle', j >= L.I + L.f ? 'fill:var(--a)' : ''); }); if (dp) s += T(end(L.I - 1), y, '.', 30, 'middle', L.f ? '' : 'fill:var(--a)'); if (b.ask) return svg(W, 100, s);
  let lead = 1; [...L.q].forEach((c, j) => { if (c !== '0' || j >= L.I - 1) lead = 0; if (!lead) s += T(end(j) - u / 2, 34, c, 27); }); if (dp) s += T(end(L.I - 1), 34, '.', 30, 'middle', 'fill:var(--a)');
  L.rows.forEach(([r, p, j], i) => { if (i) { y += 34; s += cells(r, end(j), y, u); } y += 32; s += cells(p, end(j), y, u, THIN) + ln(`M${end(j) - String(r).length * u - 4} ${y + 9}H${end(j) + 4}`, 'ink', 2); }); y += 36; return svg(W, y + 14, s + cells(L.r, end(L.g.length - 1), y, u)); };
/* 長方體的展開圖，相對的面同一種顏色；no 不畫上面；hot 只有這些面塗色 */
BOARDS.net6 = b => { const { l, w, h } = b, k = Math.min(400 / (2 * l + 2 * w), 210 / (h + 2 * w)), X = 14, Y = 10, x1 = X + w * k, x2 = x1 + l * k, x3 = x2 + w * k, y1 = Y + w * k, y2 = y1 + h * k; let s = '';
  [['上', x1, Y, l, w, 'on'], ['下', x1, y2, l, w, 'on'], ['左', X, y1, w, h, 'add'], ['右', x2, y1, w, h, 'add'], ['前', x1, y1, l, h, 'keep'], ['後', x3, y1, l, h, 'keep']].forEach(([t, x, y, p, q, f]) => { if (b.no && t === '上') return; s += box(+x.toFixed(1), +y.toFixed(1), +(p * k).toFixed(1), +(q * k).toFixed(1), !b.hot || b.hot.includes(t) ? f : 'board', 0, 2.5) + T(x + p * k / 2, y + q * k / 2 + 7, t, 19); });
  return svg(X * 2 + (2 * l + 2 * w) * k, Y * 2 + (h + 2 * w) * k + 28, s + (b.txt ? T(X + (l + w) * k, Y + (h + 2 * w) * k + 32, b.txt, 18) : '')); };
/* 大數的位值表：v 是數字字串，hi 是從右邊數第幾位（0 是個位） */
BOARDS.big = b => { const v = String(b.v), n = v.length, u = 36, G = ['', '萬', '億', '兆'], N = ['個', '十', '百', '千']; let s = ''; const X = i => 6 + (n - 1 - i) * u + (Math.floor((n - 1) / 4) - Math.floor(i / 4)) * 8;
  for (let i = 0; i < n; i++) { const c = v[n - 1 - i], g = Math.floor(i / 4); s += box(X(i), 58, u, 50, i === b.hi || b.h2 === i ? 'on' : 'soft', 4, 1.6) + T(X(i) + u / 2, 93, c, 27) + T(X(i) + u / 2, 50, N[i % 4], 16, 'middle', THIN); if (i % 4 === 0) { const e = Math.min(n - 1, i + 3); s += T((X(e) + X(i) + u) / 2, 22, g ? G[g] : '', 20) + (g ? ln(`M${X(e) + 3} 30H${X(i) + u - 3}`, 'dim', 1.6) : ''); } } const w = X(0) + u + 6; return w < 300 ? svg(300, 116, `<g transform="translate(${(300 - w) / 2} 0)">${s}</g>`) : svg(w, 116, s); };
/* 土地面積：正方形，side 是邊長，in 是面積；g 畫成 10 × 10 */
BOARDS.land = b => { const S = 170, X = 95; let s = box(X, 8, S, S, 'add', 0, 3); if (b.g) { for (let i = 1; i < 10; i++) s += ln(`M${X + i * 17} 8v${S}M${X} ${8 + i * 17}h${S}`, 'line', 1.2); s += box(X, 8, 17, 17, 'cut', 0, 2); } return svg(360, 216, s + T(X + S / 2, 98, b.in, 19, 'middle', HALO) + T(X + S / 2, 206, b.side, 19) + T(X - 8, 98, b.side, 17, 'end')); };
/* 正方體切掉右上前方的一個小正方體：a 大的邊長，k 小的邊長 */
BOARDS.notch = ({ a, k }) => { const f = fit(cube8({ p: [0, 0, 0], s: [a, a, a] }).map(obl), 220, 180, 60, 14), m = a - k, P = (l, c) => pg(l.map(p => f.f(obl(p))), c, 2.5), [F, U, S] = SHADE.keep, [G, V, W] = SHADE.cut;
  return svg(f.w, f.h, P([[0, 0, 0], [a, 0, 0], [a, 0, m], [m, 0, m], [m, 0, a], [0, 0, a]], F) + P([[0, 0, a], [m, 0, a], [m, k, a], [a, k, a], [a, a, a], [0, a, a]], U) + P([[a, 0, 0], [a, a, 0], [a, a, a], [a, k, a], [a, k, m], [a, 0, m]], S) + P([[m, k, m], [a, k, m], [a, k, a], [m, k, a]], G) + P([[m, 0, m], [a, 0, m], [a, k, m], [m, k, m]], V) + P([[m, 0, m], [m, k, m], [m, k, a], [m, 0, a]], W)); };
}
