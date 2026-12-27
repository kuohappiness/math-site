/* ---- 六上的圖 ---- */
/* 短除法：rows 每列 [除數, 數...]，last 是最下面一列；hl 是 'side'（左邊塗色）或 'all'（左邊和下面都塗色） */
BOARDS.sdiv = b => { const n = b.last.length, u = 64, X = 62, h = 44, W = X + n * u + 16; let s = '', y = 6; const cell = (x, Y, t, on) => (on ? `<rect x="${x - 23}" y="${Y + 4}" width="46" height="${h - 8}" rx="6" style="fill:var(--hit)"/>` : '') + T(x, Y + 31, t, 25);
  b.rows.forEach(([d, ...v]) => { s += cell(30, y, d, b.hl) + v.map((c, i) => cell(X + (i + .5) * u, y, c)).join('') + ln(`M${X - 6} ${y + 2}V${y + h}H${W - 6}`, 'ink', 2.5); y += h; });
  return svg(Math.max(W, 200), y + h + 6, s + b.last.map((c, i) => cell(X + (i + .5) * u, y, c, b.hl === 'all')).join('')); };
/* 因數樹：n 一直拆出最小的質因數；hide 是要遮起來的第幾個質因數 */
const primes6 = n => { const o = []; for (let p = 2; n > 1; p++) while (n % p === 0) { o.push(p); n /= p; } return o; };
BOARDS.ftree = b => { const P = primes6(b.n), leaf = (x, y, i) => `<circle cx="${x}" cy="${y - 8}" r="19" style="fill:var(--hit);stroke:var(--ink)" stroke-width="2"/>` + T(x, y, (b.hide || []).includes(i) ? '□' : P[i], 22); let s = '', x = 110, y = 26, m = b.n;
  for (let i = 0; i < P.length - 1; i++) { s += T(x, y, m, 23) + ln(`M${x - 8} ${y + 9}L${x - 40} ${y + 32}M${x + 8} ${y + 9}L${x + 40} ${y + 32}`, 'dim', 2.5) + leaf(x - 48, y + 58, i); m /= P[i]; x += 48; y += 58; }
  return svg(Math.max(300, x + 40), y + 24, s + leaf(x, y, P.length - 1)); };
/* 量量看：一共 n 份，每份 1/d，每 g 份圈成一段 */
BOARDS.meas = b => { const U = Math.ceil(b.n / b.d), N = U * b.d, W = 440, w = W / N, q = Math.floor(b.n / b.g); let s = '';
  for (let i = 0; i < N; i++) s += box(+(6 + i * w).toFixed(2), 34, +w.toFixed(2), 46, i < b.n ? (i < q * b.g ? (Math.floor(i / b.g) % 2 ? 'add' : 'keep') : 'cut') : 'board', 0, N > 24 ? 1 : 1.6);
  for (let i = 0; i <= U; i++) s += ln(`M${(6 + i * b.d * w).toFixed(1)} 26V88`, 'ink', 3) + T(Math.min(436, 8 + i * b.d * w), 20, i, 18);
  for (let i = 0; i < q; i++) { const x = 6 + i * b.g * w; s += ln(`M${(x + 3).toFixed(1)} 90v7H${(x + b.g * w - 3).toFixed(1)}v-7`, 'a', 2.5) + T(x + b.g * w / 2, 118, i + 1, b.g * w < 20 ? 13 : 18); }
  return svg(452, 128, s); };
/* 兩排刻度對照：top、bot 是 [位置 0 到 1, 文字, 顏色]，lt、lb 是兩排的名字 */
BOARDS.dnl = b => { const X = 100, W = 330, L = (y, a, nm, dn) => ln(`M${X} ${y}H${X + W + 12}`, 'ink', 3) + T(X - 14, y + 6, nm, 17, 'end') + a.map(([p, t, c]) => ln(`M${(X + p * W).toFixed(1)} ${y - 8}v16`, c || 'ink', c ? 4 : 2.5) + T(X + p * W, dn ? y + 32 : y - 16, t, 19, 'middle', c ? `fill:var(--${c})` : '')).join('');
  return svg(X + W + 44, 142, b.top.map(([p]) => ln(`M${(X + p * W).toFixed(1)} 50V96`, 'line', 1.5, DASH)).join('') + L(48, b.top, b.lt) + L(98, b.bot, b.lb, 1)); };
/* 間隔：k 是 both 兩端都種、one 只種一端、none 兩端都不種、ring 圍一圈；n 是間隔數 */
BOARDS.gaps = b => { const n = b.n, tree = (x, y) => `<circle cx="${x.toFixed(1)}" cy="${(y - 24).toFixed(1)}" r="12" style="fill:${FILL.add};stroke:var(--ink)" stroke-width="2"/>` + ln(`M${x.toFixed(1)} ${(y - 12).toFixed(1)}v12`, 'ink', 3.5);
  if (b.k === 'ring') { let s = `<circle cx="130" cy="112" r="64" style="fill:${FILL.keep};stroke:var(--ink)" stroke-width="3"/>`; const at = (r, a) => [(130 + r * Math.sin(a)).toFixed(1), (112 - r * Math.cos(a)).toFixed(1)];
    for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, m = at(44, a + Math.PI / n), c = at(88, a); s += ln(`M${at(64, a)}L${at(78, a)}`, 'ink', 3.5) + `<circle cx="${c[0]}" cy="${c[1]}" r="12" style="fill:${FILL.add};stroke:var(--ink)" stroke-width="2"/>` + T(m[0], +m[1] + 6, i + 1, 17); } return svg(260, 224, s); }
  const w = 400 / n; let s = ln('M20 70H420', 'ink', 4); for (let i = 0; i <= n; i++) { const x = 20 + i * w, on = b.k === 'both' || b.k === 'one' && i > 0 || b.k === 'none' && i > 0 && i < n; s += on ? tree(x, 70) : ln(`M${x} 58v24`, 'dim', 3); if (i < n) s += ln(`M${x + 5} 80q${w / 2 - 5} 16 ${w - 10} 0`, 'a', 2.5) + T(x + w / 2, 110, i + 1, 18); } return svg(440, 122, s); };
/* 圖形規律：k 是 sq 方陣、tri 三角形排法、ms 小棒正方形、mt 小棒三角形；v 是要畫的第幾個；L 把一圈一圈分色 */
BOARDS.pat = b => { let s = '', X = 14; const u = b.k === 'ms' ? 36 : b.k === 'mt' ? 40 : 21, st = (d, c = 'ink') => ln(d, c, 5), h = { sq: k => k * u, tri: k => k * u, ms: () => u, mt: () => u * .87 }[b.k], H = Math.max(...b.v.map(h));
  b.v.forEach(k => { const Y = 10 + H - h(k); let w = k * u; X += Math.max(0, (56 - w) / 2);
    if (b.k === 'sq') for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) s += dot(X + (i + .5) * u, Y + (j + .5) * u, b.L ? ['b', 'c', 'a'][Math.max(i, k - 1 - j) % 3] : 'b', 7);
    if (b.k === 'tri') for (let j = 0; j < k; j++) for (let i = 0; i <= j; i++) s += dot(X + (k - 1 - j) * u / 2 + (i + .5) * u, Y + (j + .5) * u, 'b', 7);
    if (b.k === 'ms') { s += st(`M${X} ${Y + 3}v${u - 6}`, 'a'); for (let i = 0; i < k; i++) s += st(`M${X + i * u + 4} ${Y}h${u - 8}`) + st(`M${X + i * u + 4} ${Y + u}h${u - 8}`) + st(`M${X + (i + 1) * u} ${Y + 3}v${u - 6}`); }
    if (b.k === 'mt') { const p = i => [X + i * u / 2, i % 2 ? Y : Y + u * .87], e = (a, c, q) => { const z = t => `${(a[0] + (c[0] - a[0]) * t).toFixed(1)} ${(a[1] + (c[1] - a[1]) * t).toFixed(1)}`; return st(`M${z(.1)}L${z(.9)}`, q); }; s += e(p(0), p(1), 'a'); for (let i = 0; i < k; i++) s += e(p(i + 1), p(i + 2)) + e(p(i), p(i + 2)); w = (k + 1) * u / 2; }
    s += T(X + w / 2, H + 42, `第 ${k} 個`, 17); X += w + Math.max(0, (56 - w) / 2) + 26; });
  return svg(Math.max(X, 200), H + 52, s); };
/* 一排重複的珠子：v 是一組的樣子，n 是畫幾個 */
BOARDS.beads = b => { const c = { 紅: 'a', 藍: 'b', 黃: 'c' }, per = 12; let s = ''; for (let i = 0; i < b.n; i++) { const x = 24 + i % per * 35, y = 24 + Math.floor(i / per) * 56, k = b.v[i % b.v.length]; s += dot(x, y, c[k], 14) + T(x, y + 6, k, 15, 'middle', 'fill:#fff;font-weight:500') + T(x, y + 32, i + 1, 14, 'middle', THIN); } return svg(436, Math.ceil(b.n / per) * 56 + 8, s); };
/* 圓：r 半徑的字、d 直徑的字、c 圓周的字 */
BOARDS.circ = b => { let s = `<circle cx="130" cy="106" r="90" style="fill:${FILL[b.f || 'keep']};stroke:var(--${b.c ? 'a' : 'ink'})" stroke-width="${b.c ? 5 : 3}"/>`; if (b.d) s += ln('M40 106H220', 'a', 3.5) + T(130, 98, b.d, 20, 'middle', HALO); if (b.r) s += ln('M130 106H220', 'a', 3.5) + T(175, 98, b.r, 20, 'middle', HALO); if (b.c) s += T(130, 162, b.c, 19, 'middle', HALO); return svg(260, 212, s + dot(130, 106, 'ink', 4)); };
/* 滾一圈：x 從 0 到 10 */
BOARDS.roll = b => { const r = 40, L = 2 * Math.PI * r, t = b.x / 10, x = 70 + L * t, a = 2 * Math.PI * t + Math.PI / 2, P = [+(x + r * Math.cos(a)).toFixed(1), +(60 + r * Math.sin(a)).toFixed(1)]; let s = ln('M20 100H420', 'ink', 3); for (let i = 0; i < 4; i++) { const w = i < 3 ? 2 * r : L - 6 * r; s += box(+(70 + i * 2 * r).toFixed(1), 108, +w.toFixed(1), 26, i % 2 ? 'add' : 'keep', 0, 1.5) + (i < 3 ? T(70 + i * 2 * r + r, 127, '直徑', 15) : ''); }
  s += ln(`M70 100H${x.toFixed(1)}`, 'a', 6) + `<circle cx="${x.toFixed(1)}" cy="60" r="${r}" style="fill:${FILL.keep};stroke:var(--ink)" stroke-width="3"/>` + ln(`M${x.toFixed(1)} 60L${P}`, 'a', 3.5) + dot(...P, 'c', 6);
  return svg(440, 172, s + T(220, 162, b.x === 10 ? '滾一圈：3 個直徑，再多一點點' : '往右拉，讓圓滾一圈', 19)); };
/* 把圓切成 n 塊，一上一下排起來，切得越多越像長方形。x 是第幾種切法 */
BOARDS.slices = b => { const n = [6, 8, 12, 16, 24, 32][b.x], r = 100, th = Math.PI / n, wd = 2 * r * Math.sin(th), hh = r * Math.cos(th), X = 16, Y = 16; let s = '';
  for (let i = 0; i < n; i++) { const dn = i % 2 === 0, cx = X + wd / 2 + i * wd / 2, y0 = dn ? Y : Y + hh, y1 = dn ? Y + hh : Y; s += `<path d="M${cx.toFixed(1)} ${y0.toFixed(1)}L${(cx - wd / 2).toFixed(1)} ${y1.toFixed(1)}A${r} ${r} 0 0 ${dn ? 0 : 1} ${(cx + wd / 2).toFixed(1)} ${y1.toFixed(1)}Z" style="fill:${FILL[dn ? 'keep' : 'add']};stroke:var(--ink)" stroke-width="${n > 16 ? 1 : 1.8}"/>`; }
  const R1 = X + (n + 1) * wd / 2, m = X + (n + 1) * wd / 4; return svg(440, 186, s + T(m, 146, '圓周長的一半', 19) + T(R1 + 10, Y + 58, '半徑', 19, 'start') + T(m, 174, `切成 ${n} 塊`, 17, 'middle', THIN)); };
/* 扇形：g 圓心角，r 半徑的字，arc、rad 是要描粗的部分 */
BOARDS.sect = b => { const R0 = 92, C = [130, 104], at = (d, r) => { const a = (d - 90) * RAD; return [C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)].map(n => +n.toFixed(1)); }, p = at(0, R0), q = at(b.g, R0), big = b.g > 180 ? 1 : 0, m = at(b.g / 2, b.g < 60 ? 62 : 46);
  let s = `<circle cx="${C[0]}" cy="${C[1]}" r="${R0}" style="fill:none;stroke:var(--dim)" stroke-width="1.8" ${DASH}/><path d="M${C}L${p}A${R0} ${R0} 0 ${big} 1 ${q}Z" style="fill:${FILL.keep};stroke:var(--ink)" stroke-width="3" stroke-linejoin="round"/>`;
  if (b.arc) s += ln(`M${p}A${R0} ${R0} 0 ${big} 1 ${q}`, 'a', 6); if (b.rad) s += ln(`M${p}L${C}L${q}`, 'c', 6); s += T(m[0], m[1] + 7, b.g + '°', 18, 'middle', HALO); if (b.r) s += T(C[0] - 8, C[1] - R0 / 2 + 6, b.r, 18, 'end', HALO); return svg(260, 208, s); };
/* 直線和弧組成的圖：k 是哪一種；lab 是要寫的字；塗紅色的是要算的部分 */
BOARDS.mixc = b => { const F = (d, f = 'cut') => `<path d="${d}" style="fill:${FILL[f]};stroke:var(--ink)" stroke-width="3" stroke-linejoin="round" fill-rule="evenodd"/>`, L = b.lab || [], t = (x, y, k, a) => T(x, y, L[k] ?? '', 19, a, HALO), Q = 'M30 14H210V194H30Z', A = 'M30 194V14A180 180 0 0 1 210 194Z';
  const O = { ring: [220, 214, () => F('M20 104A90 90 0 1 0 200 104A90 90 0 1 0 20 104ZM60 104A50 50 0 1 0 160 104A50 50 0 1 0 60 104Z') + ln('M110 104H160', 'b', 3.5) + ln('M110 104L46.4 40.4', 'a', 3.5) + dot(110, 104, 'ink', 4) + t(135, 96, 1) + t(70, 50, 0, 'start')],
    incirc: [240, 226, () => F(Q + 'M30 104A90 90 0 1 0 210 104A90 90 0 1 0 30 104Z') + t(120, 219, 0)],
    corner: [240, 226, () => F(Q, 'board') + F(A) + t(120, 219, 0)],
    cornerout: [240, 226, () => F(Q) + F(A, 'board') + t(120, 219, 0)],
    leaf: [240, 226, () => F(Q, 'board') + F('M30 14A180 180 0 0 1 210 194A180 180 0 0 1 30 14Z') + t(120, 219, 0)],
    track: [370, 176, () => F('M85 20H285A60 60 0 0 1 285 140H85A60 60 0 0 1 85 20Z', 'keep') + ln('M85 20V140M285 20V140', 'dim', 2, DASH) + t(185, 168, 0) + t(95, 86, 1, 'start')],
    half: [240, 150, () => F('M30 114A90 90 0 0 1 210 114Z', 'keep') + t(120, 141, 0)],
    ice: [290, 236, () => F('M40 110A80 80 0 0 1 200 110V200H40Z', 'keep') + ln('M40 110H200', 'dim', 2, DASH) + t(120, 226, 0) + t(208, 160, 1, 'start')],
    bite: [370, 200, () => F('M30 20H280V160H225A70 70 0 0 0 85 160H30Z', 'keep') + ln('M85 160H225', 'dim', 2, DASH) + t(155, 188, 2) + t(290, 96, 1, 'start') + t(155, 50, 0)] }[b.k]; return svg(O[0], O[1], O[2]()); };
/* 方格上的原圖 p 和放大或縮小的圖 q；open 是新圖已經畫好的頂點，tap 時點出其他頂點 */
BOARDS.zoom = b => { const w = b.w || 14, h = b.h || 8, u = 30, P = 18, X = ([x, y]) => [P + x * u, P + y * u], S = (b.sel || []).map(k => k.split(',').map(Number)); let s = lattice(w, h, u, P) + pg(b.p.map(X), 'keep');
  if (b.q) s += pg(b.q.map(X), b.bad ? 'cut' : 'add'); if (b.open) { const A = [...b.open, ...S]; s += (A.length > 2 ? pg(A.map(X), 'add') : A.length > 1 ? ln('M' + A.map(X).join('L'), 'ink', 4) : '') + b.open.map(p => dot(...X(p), 'b')).join(''); }
  s += taps(w, h, u, P, b, (x, y) => (b.open || []).some(p => p[0] === x && p[1] === y)); (b.txt || []).forEach(([x, y, t]) => { const q = X([x, y]); s += T(q[0], q[1] + 7, t, 19, 'middle', HALO); }); return svg(w * u + 2 * P, h * u + 2 * P, s); };
/* 地圖：兩個地點和比例尺 */
BOARDS.map6 = b => svg(400, 200, box(6, 6, 388, 188, 'soft', 8) + ln('M12 150Q120 90 210 140T388 116', 'b', 9) + ln('M70 60L300 82', 'a', 3.5, DASH) + dot(70, 60, 'c', 8) + dot(300, 82, 'c', 8) + T(70, 42, b.a, 19, 'middle', HALO) + T(300, 112, b.b, 19, 'middle', HALO) + T(186, 56, b.l || '', 19, 'middle', HALO) + T(200, 184, b.s, 19, 'middle', HALO));
