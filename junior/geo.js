/* 幾何題共用的小工具：點是 [x, y]，y 向上。 */
let GE;
{
const D = 180 / Math.PI, dir = (V, P) => (Math.atan2(P[1] - V[1], P[0] - V[0]) * D + 360) % 360;
/* 角 PVQ 的弧和標籤；t 空字串就只畫弧 */
const ag = (V, P, Q, t = '', r = 30, c) => { let a = dir(V, P), e = dir(V, Q), s = (e - a + 360) % 360; if (s > 180) { [a, e] = [e, a]; s = 360 - s; } return [...V, a, a + s, t, r, c]; };
const rt = (V, P, Q, k = 14) => { const a = dir(V, P), e = dir(V, Q); return [...V, (e - a + 360) % 360 < 180 ? a : e, k]; };
/* 線段 PQ 旁邊的標籤，離 O 遠的那一側 */
const sl = (P, Q, t, O, d = 20, z = 20) => { const mx = (P[0] + Q[0]) / 2, my = (P[1] + Q[1]) / 2, L = Math.hypot(Q[0] - P[0], Q[1] - P[1]); let nx = -(Q[1] - P[1]) / L, ny = (Q[0] - P[0]) / L; if (O && (mx + nx - O[0]) ** 2 + (my + ny - O[1]) ** 2 < (mx - O[0]) ** 2 + (my - O[1]) ** 2) { nx = -nx; ny = -ny; } const w = d + Math.abs(nx) * Math.max(0, String(t).length - 2) * 5; return [mx + nx * w, my + ny * w, t, z]; };
const vl = (P, t, O, d = 20, z = 20) => { const L = Math.hypot(P[0] - O[0], P[1] - O[1]) || 1; return [P[0] + (P[0] - O[0]) / L * d, P[1] + (P[1] - O[1]) / L * d, t, z]; };
const mid = (P, Q, k = .5) => [P[0] + (Q[0] - P[0]) * k, P[1] + (Q[1] - P[1]) * k], cen = ps => [ps.reduce((a, p) => a + p[0], 0) / ps.length, ps.reduce((a, p) => a + p[1], 0) / ps.length];
const foot = (P, A, B) => { const ux = B[0] - A[0], uy = B[1] - A[1], k = ((P[0] - A[0]) * ux + (P[1] - A[1]) * uy) / (ux * ux + uy * uy); return [A[0] + ux * k, A[1] + uy * k]; };
/* 由兩個底角畫三角形，回傳 [A, B, C]：A 在上面 */
const tri = (b, c, w = 300, H = 180, x0 = 220, y0 = 45) => { const tb = Math.tan(b / D), tc = Math.tan(c / D), h1 = w / (1 / tb + 1 / tc), k = Math.min(1, H / h1), W = w * k, h = h1 * k, ax = h / tb; const lo = Math.min(0, ax), hi = Math.max(W, ax), s = x0 - (lo + hi) / 2; return [[s + ax, y0 + h], [s, y0], [s + W, y0]]; };
/* 由三邊長畫三角形：a = BC、b = CA、c = AB */
const tri3 = (a, b, c, ...r) => { const g = (o, p, q) => Math.acos((p * p + q * q - o * o) / (2 * p * q)) * D; return tri(g(b, a, c), g(c, a, b), ...r); };
const G = x => ({ t: 'geo', ...x }), sg = (P, Q, d, c) => [...P, ...Q, d, c], tk = (P, Q, n) => [...P, ...Q, n];
/* 有頂點名稱的多邊形 */
const pol = (ps, names, x = {}) => { const O = cen(ps); return G({ poly: [ps], ...x, lab: [...ps.map((p, i) => vl(p, names[i] || '', O)).filter(l => l[2]), ...(x.lab || [])] }); };
GE = { dir, ag, rt, sl, vl, mid, cen, foot, tri, tri3, G, sg, tk, pol };
}
