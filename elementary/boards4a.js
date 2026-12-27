/* 四上前半（第 1 到第 5 單元）的圖和共用工具 */
/* 一億以內的數怎麼讀：每 4 個數字一組 */
const PN = ['個', '十', '百', '千', '萬', '十萬', '百萬', '千萬', '億'];
const grp4 = (n, first) => { const d = '零一二三四五六七八九', c = [...String(n).padStart(4, '0')].map(Number); let s = '', z = 0; c.forEach((v, i) => { if (!v) { z = 1; return; } if (z && (s || !first)) s += '零'; z = 0; s += (v === 1 && i === 2 && first && !s ? '' : d[v]) + ['千', '百', '十', ''][i]; }); return s; };
const readN = n => { const a = Math.floor(n / 10000), b = n % 10000; return (a ? grp4(a, 1) + '萬' : '') + (b ? grp4(b, !a) : '') || '零'; };
/* 定位板：hi 是要塗色的位（0 是個位），cut 會在萬和千之間畫線，v 可以有 ？ */
BOARDS.a4pb = b => { const c = [...String(b.v)], N = Math.max(b.n || 0, c.length), u = N > 7 ? 50 : 60, W = N * u, X = Math.max(4, (300 - W) / 2); let s = '';
  for (let i = 0; i < N; i++) { const p = N - 1 - i, x = X + i * u, ch = c[i - (N - c.length)] ?? '', on = (b.hi || []).includes(p); s += box(x, 6, u, 44, 'soft', 0, 1.5) + T(x + u / 2, 34, PN[p], PN[p].length > 1 ? 18 : 20, 'middle', THIN) + box(x, 50, u, 58, on ? 'on' : 'board', 0, on ? 3.2 : 1.5) + T(x + u / 2, 90, ch, 30); }
  if (N > 4) s += ln(`M${X + (N - 4) * u} 0V118`, 'a', 4);
  if (b.lab) s += T(X + W / 2, 142, b.lab, 20); return svg(Math.max(300, W + 8), b.lab ? 152 : 120, s); };

/* ---- 角度 ---- */
const rayAt = (x, y, r, a) => [+(x + r * Math.cos(a * RAD)).toFixed(1), +(y - r * Math.sin(a * RAD)).toFixed(1)];
const arcOf = (x, y, r, a, z, c = 'a', w = 3) => { const [p, q] = [rayAt(x, y, r, a), rayAt(x, y, r, z)]; return ln(`M${p}A${r} ${r} 0 ${Math.abs(z - a) > 180 ? 1 : 0} ${z > a ? 0 : 1} ${q}`, c, w); };
/* 量角器。角度都用內圈的刻度（右邊是 0）。a、z 是兩條邊；dx、dy 是頂點偏掉多少；tilt 是整個角歪掉幾度；ring 是要塗色的圈；tap 時每 10 度可以點 */
BOARDS.a4prot = b => { const X = 230, Y = 218, R0 = 200, vx = X + (b.dx || 0), vy = Y + (b.dy || 0), t = b.tilt || 0; let s = `<path d="M${X - R0} ${Y}A${R0} ${R0} 0 0 1 ${X + R0} ${Y}v16H${X - R0}z" style="fill:var(--soft);stroke:var(--ink)" stroke-width="2.5"/>`;
  if (b.ring) { const r = b.ring === 'in' ? 137 : 169; s += `<path d="M${X - r} ${Y}A${r} ${r} 0 0 1 ${X + r} ${Y}" style="fill:none;stroke:var(--hit)" stroke-width="30"/>`; }
  for (let i = 0; i <= 180; i++) { const l = i % 10 ? i % 5 ? 7 : 11 : 15; s += ln(`M${rayAt(X, Y, R0, i)}L${rayAt(X, Y, R0 - l, i)}`, i % 10 ? 'dim' : 'ink', i % 10 ? .8 : 2); }
  for (let i = 0; i <= 180; i += 10) { const e = i === 0 || i === 180 ? -5 : 5, p = rayAt(X, Y, 169, i), q = rayAt(X, Y, 137, i); s += T(p[0], p[1] + e, 180 - i, 15, 'middle', THIN) + T(q[0], q[1] + e, i, 15, 'middle', 'font-weight:700;fill:var(--a)'); }
  s += ln(`M${X - 124} ${Y}H${X + 124}`, 'dim', 1.5) + dot(X, Y, 'ink', 4);
  const side = (a, c) => a == null ? '' : ln(`M${vx} ${vy}L${rayAt(vx, vy, b.len || 214, a + t)}`, c, 4.5);
  if (b.a != null && b.z != null) s += arcOf(vx, vy, 46, b.a + t, b.z + t, 'a', 3) ; s += side(b.a, 'b') + side(b.z, 'b'); if (b.a != null) s += dot(vx, vy, 'c', 6);
  const sel = b.tap ? b.sel || [] : b.show != null ? [String(b.show)] : []; sel.forEach(k => { s += ln(`M${X} ${Y}L${rayAt(X, Y, 206, +k)}`, 'c', 5, DASH) + dot(...rayAt(X, Y, 206, +k), 'c', 9); });
  if (b.tap) for (let i = 0; i <= 180; i += 10) { if (i === b.a) continue; const h = 4.9, p = [[212, i - h], [212, i + h], [92, i + h], [92, i - h]].map(([r, a]) => rayAt(X, Y, r, a)); s += `<path data-k="${i}" role="button" tabindex="0" aria-label="內圈 ${i}，外圈 ${180 - i}" d="M${p.join('L')}Z" style="fill:transparent"/>`; }
  return svg(460, 250, `<g>${s}</g>`); };
/* 從一個點畫出去的角。parts 是每一塊幾度，lab 是每一塊的標示，from 是第一條邊的方向；tot 是整個角的標示；right 是哪幾塊要畫直角記號 */
BOARDS.a4ang = b => { const X = 0, Y = 0, L = b.len || 150, f = b.from || 0, P = [[0, 0]], tot = b.parts.reduce((x, y) => x + y, 0); let a = f, s = ''; const ends = [f]; b.parts.forEach(p => { a += p; ends.push(a); });
  const see = (x, y, m = 16) => { P.push([x - m, y - m], [x + m, y + m]); };
  b.parts.forEach((p, i) => { const m = ends[i] + p / 2, r = p < 30 ? 92 : p < 55 ? 72 : 52, q = rayAt(X, Y, r + (p < 30 ? 16 : 10), m), z = b.right?.includes(i); if (b.lab?.[i] === '★' || b.fill?.includes(i)) { const e = [rayAt(X, Y, 40, ends[i]), rayAt(X, Y, 40, ends[i + 1])]; s += `<path d="M0 0L${e[0]}A40 40 0 ${p > 180 ? 1 : 0} 0 ${e[1]}Z" style="fill:${FILL.on}"/>`; }
    if (z) { const u = rayAt(X, Y, 22, ends[i]), v = rayAt(X, Y, 22, ends[i + 1]); s += ln(`M${u}L${[u[0] + v[0], u[1] + v[1]]}L${v}`, 'ink', 2.2); } else s += arcOf(X, Y, 34 + i % 2 * 7, ends[i], ends[i + 1], i % 2 ? 'b' : 'a', 3);
    if (b.lab?.[i]) { s += T(q[0], q[1] + 7, b.lab[i], 19, 'middle', HALO); see(q[0], q[1], 24); } });
  if (b.tot) { const r = L + 12; s += arcOf(X, Y, r, f, f + tot, 'dim', 2); const q = rayAt(X, Y, r + 26, f + tot / 2); s += T(q[0], q[1] + 7, b.tot, 19, 'middle', HALO); see(q[0], q[1], 30); for (let k = 0; k <= tot; k += 15) see(...rayAt(X, Y, r, f + k), 4); }
  ends.forEach((e, i) => { const p = rayAt(X, Y, b.lens?.[i] || L, e); see(...p, 6); s += ln(`M0 0L${p}`, 'ink', 3.5); }); s += dot(0, 0, 'c', 5);
  const x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0])), y0 = Math.min(...P.map(p => p[1])), y1 = Math.max(...P.map(p => p[1])), W = Math.max(300, x1 - x0 + 16), H = y1 - y0 + 16; return svg(W, H, `<g transform="translate(${((W - x1 - x0) / 2).toFixed(1)} ${(8 - y0).toFixed(1)})">${s}</g>`); };
/* 鐘面：長針從 a 轉到 z（1 到 12），dir 是 1 順時針、-1 逆時針；no 不畫箭頭 */
BOARDS.a4clk = b => { const X = 130, Y = 130, A = n => 90 - n * 30; let s = `<circle cx="${X}" cy="${Y}" r="120" style="fill:var(--soft);stroke:var(--ink)" stroke-width="3"/>`; for (let i = 1; i <= 12; i++) { const p = rayAt(X, Y, 100, A(i)); s += T(p[0], p[1] + 7, i, 20) + ln(`M${rayAt(X, Y, 120, A(i))}L${rayAt(X, Y, 113, A(i))}`, 'ink', 2); }
  const st = b.dir > 0 ? ((b.z - b.a + 12) % 12 || 12) : ((b.a - b.z + 12) % 12 || 12), g = st * 30, a = A(b.a), z = a - b.dir * g;
  if (b.fan) for (let i = 0; i < st; i++) { const p = rayAt(X, Y, 84, a - b.dir * i * 30), q = rayAt(X, Y, 84, a - b.dir * (i + 1) * 30); s += `<path d="M${X} ${Y}L${p}A84 84 0 0 ${b.dir > 0 ? 1 : 0} ${q}Z" style="fill:${FILL.on};stroke:var(--dim)" stroke-width="1.5"/>`; }
  if (!b.no) { const m = b.dir > 0 ? a - Math.min(g, 359) : a + Math.min(g, 359), r = 54, e = rayAt(X, Y, r, m), t = (m + (b.dir > 0 ? -90 : 90)), w = [rayAt(...e, 13, t + 145), rayAt(...e, 13, t - 145)]; s += (g > 359 ? `<circle cx="${X}" cy="${Y}" r="${r}" style="fill:none;stroke:var(--a)" stroke-width="4"/>` : arcOf(X, Y, r, a, m, 'a', 4)) + ln(`M${w[0]}L${e}L${w[1]}`, 'a', 4); }
  s += ln(`M${X} ${Y}L${rayAt(X, Y, 80, a)}`, 'b', 5, b.no ? '' : DASH); if (!b.no) s += ln(`M${X} ${Y}L${rayAt(X, Y, 80, z)}`, 'b', 6); return svg(260, 260, s + dot(X, Y, 'c', 7)); };

/* ---- 公里 ---- */
/* 公里和公尺的定位板：km 幾公里，m 幾公尺；公尺一定占三格 */
BOARDS.a4km = b => { const k = [...String(b.km)], m = [...String(b.m).padStart(3, '0')], u = 58, X = 60 + (3 - k.length) * u / 2, z = 3 - String(b.m || 0).length; let s = ''; k.forEach((c, i) => { s += box(X + i * u, 38, u, 58, 'keep', 0, 2) + T(X + i * u + u / 2, 78, c, 30); }); const M = X + k.length * u; m.forEach((c, i) => { s += box(M + i * u, 38, u, 58, i < z ? 'on' : 'board', 0, 2) + T(M + i * u + u / 2, 78, b.ask ? '' : c, 30); }); return svg(460, 104, s + T(X + k.length * u / 2, 26, '公里', 19) + T(M + 1.5 * u, 26, '公尺（要有三位）', 19) + ln(`M${M} 32V102`, 'a', 4)); };
/* 公里和公尺的直式：a、b、r 都是 [公里, 公尺]；top 是退位或進位後的寫法 */
BOARDS.a4kv = b => { const y = b.top ? 74 : 40; let s = T(120, y - 16 - (b.top ? 34 : 0) + 6, '公里', 17, 'middle', THIN) + T(250, y - 16 - (b.top ? 34 : 0) + 6, '公尺', 17, 'middle', THIN); const Y = y + 26; if (b.top) s += T(150, Y - 34, b.top[0], 21, 'end', 'fill:var(--a)') + T(290, Y - 34, b.top[1], 21, 'end', 'fill:var(--a)'); const row = ([k, m], q) => T(150, q, k, 28, 'end') + T(290, q, m, 28, 'end'); s += row(b.a, Y) + T(40, Y + 42, b.op, 28) + row(b.b, Y + 42) + ln(`M20 ${Y + 56}H310`, 'ink', 2.5); let h = Y + 70; if (b.mid) { s += T(150, Y + 90, b.mid[0], 21, 'end', 'fill:var(--a)') + T(290, Y + 90, b.mid[1], 21, 'end', 'fill:var(--a)'); h += 34; } s += row(b.r, h + 24); return svg(330, h + 38, s); };
/* 一條路上的幾個地點：stop 地點，d 每段的長度（畫圖用），lab 每段的標示；span 是 [從, 到, 標示, 上或下] */
BOARDS.a4rt = b => { const W = 440, X = 40, sum = b.d.reduce((p, q) => p + q, 0), x = [X]; const w0 = (W - 2 * X) * .35 / b.d.length; b.d.forEach(d => x.push(x.at(-1) + w0 + (W - 2 * X) * .65 * d / sum)); const up = (b.span || []).filter(p => p[3] !== 'dn').length, Y = 40 + up * 40; let s = ln(`M${x[0]} ${Y}H${x.at(-1)}`, 'b', 6), u = 0, n = 0, H = Y + 44; b.stop.forEach((t, i) => { s += dot(x[i], Y, 'c', 8) + T(x[i], Y + 32, t, 18); }); (b.lab || []).forEach((t, i) => { if (t) s += T((x[i] + x[i + 1]) / 2, Y - 14, t, 16); });
  (b.span || []).forEach(([i, j, t, k]) => { const dn = k === 'dn', y = dn ? Y + 54 + n++ * 40 : Y - 42 - u++ * 40, e = dn ? -8 : 8; s += ln(`M${x[i]} ${y + e}V${y}H${x[j]}v${e}`, dn ? 'b' : 'a', 2.5) + T((x[i] + x[j]) / 2, dn ? y + 22 : y - 7, t, 17); if (dn) H = y + 34; }); return svg(W, H, s); };
