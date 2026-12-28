/* 白板家教的流程。
   上課：每個觀念先教學題，再一題確認；答錯就退回前一步（stack），補練答對後才繼續；最後驗收。
   複習：依範圍、難度、出題方式和題數（或時間）排題。紀錄存在瀏覽器，登入時也同步到帳號。 */
{
const $ = i => document.getElementById(i), KEY = 'elem-math-v1';
/* 文字裡的 \f{分子}{分母} 換成直的分數 */
const put = (e, t) => { e.replaceChildren(); t = String(t ?? ''); let i = 0;
  for (const m of t.matchAll(/(\d*)\\f\{([^{}]*)\}\{([^{}]*)\}/g)) { e.append(t.slice(i, m.index) + m[1]); i = m.index + m[0].length;
    const f = el('span', 'fr'); f.setAttribute('role', 'img'); f.setAttribute('aria-label', `${m[1] ? '又 ' : ''}${m[3]} 分之 ${m[2]}`); f.append(el('span', '', m[2]), el('i'), el('span', '', m[3])); e.append(f); }
  e.append(t.slice(i)); return e; };
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) put(e, x); return e; };
const btn = (p, c, x, f) => { const b = el('button', c, x); b.type = 'button'; b.onclick = f; p.append(b); return b; };
const plain = s => String(s).replace(/\\f\{([^}]*)\}\{([^}]*)\}/g, '$1/$2');

/* ---- 紀錄 ---- */
let D = { sk: {}, log: [], done: {}, fun: {} }, cloud = null, saving = 0, again = 0;
try { D = { ...D, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
const merge = (a, b) => { const o = { sk: { ...a.sk }, done: { ...a.done }, log: [], fun: { ...b.fun, ...a.fun } };
  for (const k in b.sk || {}) if (!o.sk[k] || b.sk[k].n > o.sk[k].n) o.sk[k] = b.sk[k];
  for (const k in b.done || {}) o.done[k] = Math.max(o.done[k] || 0, b.done[k]);
  const m = new Map([...(a.log || []), ...(b.log || [])].map(r => [r.t + r.p, r])); o.log = [...m.values()].sort((x, y) => y.t - x.t).slice(0, 200); return o; };
async function push() { if (!cloud) return; if (saving) { again = 1; return; } saving = 1; try { await cloud.set(JSON.parse(JSON.stringify(D))); $('sync').textContent = '紀錄已存到你的帳號'; } catch { $('sync').textContent = '紀錄存在這台裝置'; } saving = 0; if (again) { again = 0; push(); } }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch {} push(); };
const stat = id => D.sk[id] ||= { n: 0, ok: 0, miss: 0, sec: 0 };
function record(q, right, mine) {
  const s = stat(q.sk), sec = Math.min(240, (Date.now() - st.t0) / 1000);
  s.n++; s.sec += Math.round(sec);
  if (right) { s.ok++; s.miss = Math.max(0, s.miss - 1); } else { s.miss = Math.min(4, s.miss + 2); D.log.unshift({ t: Date.now(), sk: q.sk, p: q.p, you: mine, ans: q.show }); D.log.length = Math.min(200, D.log.length); }
  save();
}

/* ---- 外觀：每個年級各記一種。燈籠一課一盞，基礎過關就亮 ---- */
const isFun = () => ((D.fun ||= {})['look' + book1(ch)] ?? D.fun['look' + ch[0]]) === 1, lit = c => inCh(c).map(i => !!D.done[i + 'base']);
const dress = () => { const f = isFun(), S = $('stage'), on = lit(ch); document.body.classList.toggle('fun', f); S.setAttribute('aria-label', `這個單元有 ${on.length} 課，亮了 ${on.filter(Boolean).length} 盞燈籠`); if (f) FUN.stage(S, on, st.v === 'work'); };
addEventListener('resize', () => dress());

/* ---- 共用畫面 ---- */
let st = { v: 'home' }, clock;
const show = v => { for (const i of ['home', 'review', 'book', 'work', 'end']) $(i).hidden = i !== v; document.body.classList.toggle('work', v === 'work'); $('back').hidden = v === 'home'; $('look').hidden = v !== 'home'; clearInterval(clock); $('left').textContent = ''; };
/* 題目：mark 是要不要標出重點（已知的數、關鍵字、要找的） */
const head = (a, b, mark) => { const P = $('prob'), m = mark && marks(b); $('src').textContent = a; P.classList.toggle('long', plain(b).length > 30); $('mkey').hidden = !m; if (!m) return put(P, b);
  P.replaceChildren(); let w = null; m.forEach(s => { if (s.q && !w) { w = el('span', 'mq'); P.append(w); } if (!s.q) w = null; (w || P).append(s.k ? el('span', 'm' + s.k, s.t) : put(document.createDocumentFragment(), s.t)); });
  ['mn', 'mw', 'mq'].forEach(c => $('mkey').querySelector('.' + c).hidden = !P.querySelector('.' + c)); };
const top = () => scrollTo(0, 0);
function board(b, cap, eq) {
  put($('cap'), cap || ''); put($('eq'), eq || ''); const P = $('pic'); P.replaceChildren();
  if (!b) { P.className = 'none'; return; } P.className = '';
  const pic = el('div'), draw = () => { pic.innerHTML = BOARDS[b.t](b.tap ? { ...b, sel: st.sel } : b); }; draw(); P.append(pic);
  if (b.tap) { const hit = e => { const g = e.target.closest?.('[data-k]'); if (!g) return; e.preventDefault(); const k = g.dataset.k, q = st.q; let s = st.sel;
      if (s.includes(k)) s = s.filter(x => x !== k); else if (q.col) s = [...s.filter(x => x.split(':')[0] !== k.split(':')[0]), k]; else s = [...s, k].slice(-q.max);
      st.sel = s; draw(); if (e.type === 'keydown') pic.querySelector(`[data-k="${k}"]`)?.focus(); talk.sel?.(); };
    pic.onclick = hit; pic.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') hit(e); }; }
  if (b.drag) { const [lo, hi] = b.drag, row = el('div', 'drag'), r = el('input'); Object.assign(r, { type: 'range', min: lo, max: hi, step: 1, value: b.x, id: 'dragx' }); r.setAttribute('aria-label', '拉動圖形');
    const set = n => { r.value = n; pic.innerHTML = BOARDS[b.t]({ ...b, x: +r.value }); };
    r.oninput = () => set(+r.value); const L = btn(row, '', '−', () => set(+r.value - 1)); row.append(r); btn(row, '', '+', () => set(+r.value + 1)); L.setAttribute('aria-label', '往左一格'); row.lastChild.setAttribute('aria-label', '往右一格'); P.append(row); }
}
const weak = () => Object.keys(SK).filter(k => D.sk[k]?.miss > 0).sort((a, b) => D.sk[b].miss - D.sk[a].miss);

/* 首頁先選年級，再選單元；考前複習預設也是這個單元。單元的 id 是「冊-單元」：4-6 是四上第 6 單元，4b-6 是四下第 6 單元 */
const GR = { 4: '四年級上學期', '4b': '四年級下學期', 5: '五年級上學期', '5b': '五年級下學期', 6: '六年級上學期', '6b': '六年級下學期' }, book1 = id => id.split('-')[0], uNo = id => id.split('-')[1], uName = id => `第 ${uNo(id)} 單元　${UNITS.find(u => u[0] === id)[1]}`;
let ch = '4-1'; try { const c = localStorage.getItem(KEY + '-ch'); if (UNITS.some(u => u[0] === c)) ch = c; } catch {}
const units = () => UNITS.filter(u => book1(u[0]) === book1(ch)), inCh = c => LESSONS.filter(l => l.ch === c).map(l => l.id);
const setCh = c => { if (c === ch) return; ch = c; F.les = inCh(c); try { localStorage.setItem(KEY + '-ch', c); } catch {} };
function home() {
  st = { v: 'home' }; show('home'); head('國小數學　康軒版', uName(ch)); dress();
  const chip = (box, items, on, go) => $(box).replaceChildren(...items.map(([v, x], i) => { const b = el('button', 'chip', x); b.type = 'button'; b.setAttribute('aria-pressed', on(v)); b.onclick = () => { go(v); home(); $(box).children[i].focus({ preventScroll: true }); }; return b; }));
  chip('grades', Object.entries(GR).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([g, x]) => [g, x[0] + x[3]]), g => g === book1(ch), g => { if (g !== book1(ch)) setCh(UNITS.find(u => book1(u[0]) === g)[0]); });
  chip('look', [[0, '素面版'], [1, '活潑版']], v => +isFun() === v, v => { D.fun['look' + book1(ch)] = v; save(); });
  chip('chaps', units().map(([id, n]) => [id, `${uNo(id)} ${n}`]), c => c === ch, setCh);
  $('cards').replaceChildren(...LESSONS.filter(l => l.ch === ch).map((l, i) => { const c = el('article'), t = el('div'), th = el('div', 'th'); th.innerHTML = BOARDS[l.thumb.t](l.thumb);
    t.append(th, el('h2', '', `${i + 1}. ${l.title}`), el('p', '', l.note)); const r = el('div', 'two');
    btn(r, 'go', D.done[l.id + 'base'] ? '基礎　已過關' : '基礎', () => start(l.id, 'base')); btn(r, 'line', D.done[l.id + 'adv'] ? '進階　已過關' : '進階', () => start(l.id, 'adv')); c.append(t, r); return c; }));
  const w = weak(); $('weak').textContent = w.length ? `還不穩的觀念：${w.slice(0, 3).map(k => SK[k].name).join('、')}` : D.log.length ? '錯過的觀念都補起來了。' : '還沒有錯題。'; top();
}

/* ---- 上課 ---- */
const les = () => LESSONS.find(l => l.id === st.les), track = () => les()[st.lv];
/* 出題時避開最近出過的題目 */
const make = (id, seen = []) => { let q; for (let i = 0; i < 12; i++) { q = SK[id].gen(); if (!seen.includes(q.p)) break; } return { ...q, sk: id }; };
function start(id, lv) { setCh(LESSONS.find(l => l.id === id).ch); st = { v: 'work', mode: 'learn', les: id, lv, pos: 0, taught: false, exam: 0, stack: [], seen: [] }; next(); }
function next() {
  let q, kind;
  if (st.mode === 'review') { if (st.i >= st.plan.length || st.end && Date.now() >= st.end) return finish(); q = make(st.plan[st.i], st.seen); kind = 'review'; }
  else {
    while (st.stack.length && !st.stack.at(-1).need) st.stack.pop();
    const T = track(), s = st.stack.at(-1);
    if (s) { q = make(s.sk, st.seen); kind = 'fix'; }
    else if (st.pos < T.length) { const k = T[st.pos]; if (!st.taught) { q = { ...TEACH[k], sk: k }; kind = 'teach'; } else { q = make(k, st.seen); kind = 'check'; } }
    else if (st.exam < T.length) { q = make(T[st.exam], st.seen); kind = 'exam'; }
    else return finish();
  }
  st.seen = [q.p, ...st.seen].slice(0, 12);
  const say = kind === 'teach' ? q.say : [{ fix: st.stack.at(-1)?.back ? `先退回一步，把「${SK[q.sk].name}」弄穩。` : `再練一題「${SK[q.sk].name}」。`, check: '換一題，這次自己算。答對就到下一步。', exam: `驗收第 ${st.exam + 1} 題，沒有提示。`, review: '先自己算，卡住了可以按提示。' }[kind]];
  const pos = st.mode === 'learn' ? { teach: `第 ${st.pos + 1} 步，共 ${track().length} 步`, check: `第 ${st.pos + 1} 步的確認題`, fix: '補練，答對就回到剛才的地方', exam: `驗收 ${st.exam + 1}／${track().length}` }[kind] : SK[q.sk].adv ? '進階' : '基礎';
  Object.assign(st, { q, kind, posText: pos, ok: null, alt: 0, sel: [], t0: Date.now(), log: say.map(x => ['say', x]) });
  /* 教學題和補練會一小步一小步帶；確認題和複習要按了才帶 */
  Object.assign(st, { mark: kind === 'teach' || kind === 'fix', guide: 0, walk: 0, si: 0, tries: 0, eq: '' });
  if (q.steps?.length && st.mark) lead(); else if (kind === 'fix' && !SK[q.sk].pre) { st.log.push(['say', q.hint[0]]); st.alt = 1; }
  paint(1); top();
}
/* 引導：一次問一個小問題 */
function lead() { const S = st.q.steps, s = S[st.si]; st.guide = s ? 1 : 0; st.mark = true; st.tries = 0; st.log.push(['say step', s ? `小步 ${st.si + 1}／${S.length}　${s.p}` : '小步都走完了。現在回答上面的題目。']); }
function step(v, text) {
  const s = st.q.steps[st.si], right = v !== null && key(v) === key(s.a), why = v === null ? '' : s.no[key(v)]; st.log.push(['me', text]);
  if (!right && v !== null && !st.tries) { st.tries = 1; st.log.push(['say no', why || '還不對，再想一次。']); return talk(); }
  st.log.push(right ? ['say ok', '對。' + s.ok] : ['say', `${v === null ? '沒關係，' : ''}這一步是「${s.show}」。\n${s.ok}`]);
  st.walk++; if (s.eq) { st.eq = s.eq; put($('eq'), s.eq); } st.si++; lead(); talk();
}
function paint(fresh) {
  const q = st.q; show('work'); dress(); FUN.cat($('cat'), st.ok == null ? '' : st.ok ? 'joy' : 'think', isFun());
  head(st.mode === 'review' ? `考前複習　第 ${st.i + 1} 題，共 ${st.plan.length} 題` : `${les().title}　${st.lv === 'base' ? '基礎' : '進階'}`, q.p, st.mark || st.ok != null);
  const shown = st.ok != null; board(shown ? q.b2 || q.b : q.b, shown ? q.cap2 || (q.b2 ? '看圖對一次' : '正解') : q.cap || (q.kind === 'tap' ? '在圖上點出答案' : q.b ? '看圖想一想' : '先在紙上算'), shown ? q.eq2 || (q.kind === 'tap' ? '' : `答案：${q.show}`) : st.eq || q.eq || '');
  $('name').textContent = SK[q.sk].name;
  const T = st.mode === 'learn' ? track() : null;
  $('pos').textContent = st.posText;
  $('steps').replaceChildren(...(T ? [...T.map((k, i) => el('span', i < st.pos ? 'd' : i === st.pos ? 'n' : '', SK[k].name)), el('span', st.pos >= T.length ? 'n' : '', '驗收')] : []));
  if (st.end) { const tick = () => { const s = Math.max(0, Math.round((st.end - Date.now()) / 1000)); $('left').textContent = s ? `剩 ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '時間到，做完這題就好'; }; tick(); clock = setInterval(tick, 1000); }
  talk(fresh);
}
/* 標出重點以後，題目要重寫一次 */
const redraw = () => { head($('src').textContent, st.q.p, st.mark); talk(); };
function talk(fresh) {
  const q = st.q, A = $('ask'), H = $('help'), old = fresh ? 0 : $('log').children.length; A.replaceChildren(); H.replaceChildren(); A.className = ''; talk.sel = null;
  $('log').replaceChildren(...st.log.map(([c, x], k) => { const e = el('div', c, x); if (k < old) e.style.animation = 'none'; return e; }));
  let first; const sub = st.ok == null && st.guide ? q.steps[st.si] : null;
  if (st.ok != null) {
    const p = st.stack.at(-1), label = st.mode === 'review' ? st.i >= st.plan.length ? '看結果' : '下一題' : st.ok ? '繼續' : p?.back ? `退回一步：${SK[p.sk].name}` : '再練一題';
    first = btn(A, 'go', label, next);
  } else if (sub) {
    if (sub.kind === 'opt') { if (sub.opts.every(x => plain(x).length < 9)) A.className = 'short'; sub.opts.forEach((x, k) => btn(A, 'opt', x, () => step(k, x))); } else first = form(A, sub, step);
    if (sub.hint?.length && st.tries < 2) btn(H, '', '給我提示', () => { st.tries = 2; st.log.push(['say', sub.hint[0]]); talk(); });
    btn(H, '', '這一步我不會', () => step(null, '這一步我不會')); btn(H, '', '我會了，直接回答', () => { st.guide = 0; st.si = q.steps.length; st.log.push(['say', '好，現在回答上面的題目。']); talk(); });
  } else if (q.kind === 'opt') { if (q.opts.every(x => plain(x).length < 9)) A.className = 'short'; q.opts.forEach((x, k) => btn(A, 'opt', x, () => answer(k, x))); }
  else if (q.kind === 'tap') { const n = q.col ? q.b.cats.length : q.max, r = el('div', 'two'), g = btn(r, 'go', '好了，送出', () => answer(tapKey(st.sel), '我點好了')); const c = btn(r, 'line', '清除重點', () => { st.sel = []; board(q.b, $('cap').textContent, ''); talk.sel(); }); A.append(r);
    talk.sel = () => { g.disabled = st.sel.length !== n; c.disabled = !st.sel.length; }; talk.sel(); }
  else first = form(A, q);
  if (st.ok == null && !sub) {
    if (st.kind !== 'exam' && q.steps && st.si < q.steps.length) btn(H, 'lead', '一步一步帶我做', () => { lead(); redraw(); });
    if (st.kind !== 'exam' && st.alt < q.hint.length) btn(H, '', st.alt ? '還是不懂，再換一種' : st.kind === 'teach' ? '看不懂，換個講法' : '給我提示', () => { st.log.push(['say', q.hint[st.alt++]]); st.mark = true; redraw(); });
    btn(H, '', '我不會，教我', () => answer(null, '我不會'));
  }
  H.hidden = !H.children.length;
  document.body.style.setProperty('--hh', document.querySelector('header').offsetHeight + 'px');
  first?.focus({ preventScroll: true });
  /* 新的對話要看得到：不要被上面的題目或下面的作答區蓋住。要在圖上點答案時，改成讓圖看得到 */
  if (!fresh && q.kind === 'tap' && st.ok == null && !sub) { const e = $('pic'); e.style.scrollMargin = `${document.querySelector('header').offsetHeight + 8}px 0 ${A.offsetHeight + 10}px`; e.scrollIntoView({ block: 'nearest' }); }
  else if (!fresh) { const n = $('log').children[Math.min(old, st.log.length - 1)], m = $('log').lastChild, up = document.querySelector('header').offsetHeight + 8, dn = A.offsetHeight + 10; for (const e of [m, n]) if (e) { e.style.scrollMargin = `${up}px 0 ${dn}px`; e.scrollIntoView({ block: 'nearest' }); } }
}
/* 填數字：畫面上有數字鍵，手機不會跳出鍵盤；電腦可以直接打字 */
function form(A, q, send = answer) {
  const f = el('form'), row = el('div', 'fld'), tip = el('p', 'tip'), isF = q.kind === 'frac', I = {}; let cur;
  const field = (id, name, c) => { const n = el('input', c); Object.assign(n, { id, autocomplete: 'off', inputMode: 'none', maxLength: 8 }); n.setAttribute('aria-label', name); n.onfocus = () => cur = n; I[id] = n; return n; };
  row.append(el('span', '', '答案'));
  if (isF) { if (q.form !== 'imp') row.append(field('answ', '整數部分', 'w')); const b = el('span', 'frin'); b.append(field('ansn', '分子'), el('i'), field('ansd', '分母')); row.append(b); } else row.append(field('ans1', '你的答案'));
  if (q.unit) row.append(el('span', '', q.unit)); const go = el('button', 'go', '送出'); row.append(go);
  tip.textContent = !isF || q.form === 'imp' || q.form === 'mix' ? '' : q.form === 'low' ? '用最簡分數回答。滿 1 要換成帶分數或整數，沒有的格子就空著。' : q.form === 'simp' ? '滿 1 要換成帶分數或整數。沒有的格子就空著。' : '沒有整數部分，前面那格就空著。';
  const pad = el('div', 'pad'), key1 = (t, name, fn) => { const b = btn(pad, '', t, fn); b.tabIndex = -1; b.onpointerdown = e => e.preventDefault(); if (name) b.setAttribute('aria-label', name); };
  const type = c => { const n = cur, a = n.selectionStart ?? n.value.length, z = n.selectionEnd ?? a; if (c) { if (n.value.length - (z - a) >= 8) return; n.setRangeText(c, a, z, 'end'); } else if (n.value) n.setRangeText('', a === z ? Math.max(0, a - 1) : a, z, 'end'); n.focus({ preventScroll: true }); };
  for (const c of ['1', '2', '3', '4', '5', '⌫', '6', '7', '8', '9', '0']) key1(c, c === '⌫' ? '刪除' : '', () => type(c === '⌫' ? '' : c));
  if (isF) key1('→', '下一格', () => { const L = Object.values(I); L[(L.indexOf(cur) + 1) % L.length].focus({ preventScroll: true }); }); else key1('.', '小數點', () => type('.'));
  f.append(row, tip, pad);
  const hey = (t, n) => { tip.textContent = t; tip.classList.add('hey'); (n || Object.values(I)[0]).focus({ preventScroll: true }); }, val = n => n ? n.value.normalize('NFKC').replace(/[\s,]/g, '') : '';
  f.onsubmit = e => { e.preventDefault();
    if (!isF) { const s = val(I.ans1); if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return hey('請填數字，例如 12 或 0.5。'); return send(+s, s); }
    const [w, n, d] = [val(I.answ), val(I.ansn), val(I.ansd)], bad = [['answ', w], ['ansn', n], ['ansd', d]].find(([, s]) => s && !/^\d+$/.test(s));
    if (bad) return hey('每一格都填整數。', I[bad[0]]); if (!w && !n && !d) return hey('先把答案填進去。'); if (!!n !== !!d) return hey(n ? '還沒填分母。' : '還沒填分子。', n ? I.ansd : I.ansn); if (d && !+d) return hey('分母不能是 0。', I.ansd);
    const v = +(w || 0) + (d ? n / d : 0);
    if (['mix', 'simp', 'low'].includes(q.form) && Math.abs(v - q.a) < 1e-9 && n && +n >= +d) return hey(`大小是對的，再換成${Number.isInteger(+q.a.toFixed(9)) ? '整數' : '帶分數：分子要比分母小'}。`, I.answ);
    if (q.form === 'low' && d && gcd(+n, +d) > 1 && Math.abs(v - q.a) < 1e-9) return hey('大小是對的，再約成最簡分數。', I.ansn);
    send(v, d ? fr(+n, +d, +w || '') : w); };
  A.append(f); return cur = Object.values(I)[0];
}
function answer(v, text) {
  const q = st.q, right = v !== null && (q.any ? q.any.includes(v) : key(v) === key(q.a)); st.log.push(['me', text]); st.ok = right; const sec = (Date.now() - st.t0) / 1000; record(q, right, text); const word = FUN.cheer(st, q, right, v, sec);
  if (right) st.log.push(['say ok', `${word}\n${q.ok}`]);
  else st.log.push(['say no', v !== null && q.no[key(v)] ? `${word}\n${q.no[key(v)]}` : word], ['say', q.kind === 'tap' ? `白板上是正確的樣子。\n${q.ok}` : `答案是 ${q.show}。\n${q.ok}`]);
  if (st.mode === 'review') { st.res.push([q.sk, right]); if (!right && st.res.filter(r => r[0] === q.sk && !r[1]).length < 3) { if (st.end && st.plan.length > st.i + 2) st.plan.pop(); st.plan.splice(Math.min(st.plan.length, st.i + 3), 0, q.sk); st.log.push(['say', '等一下會再出一題類似的。']); } }
  else if (right) { const s = st.stack.at(-1); if (st.kind === 'fix') s.need--; else if (st.kind === 'teach') st.taught = true; else if (st.kind === 'check') { st.pos++; st.taught = false; } else st.exam++; }
  else { if (st.kind === 'fix') st.stack.at(-1).need = 2; else { if (st.kind === 'teach') st.taught = true; st.stack.push({ sk: q.sk, need: 1 }); }
    const pre = SK[q.sk].pre; if (pre) st.stack.push({ sk: pre, need: 1, back: 1 }); }
  /* 圖換成解答時，標題還是這一題的題號，所以先畫圖再把題號往後移 */
  paint(); if (st.mode === 'review') { st.i++; talk(); }
}
function finish() {
  const E = $('end'); show('end'); E.replaceChildren();
  if (st.mode === 'review') {
    const ok = st.res.filter(r => r[1]).length, bad = [...new Set(st.res.filter(r => !r[1]).map(r => r[0]))]; head('考前複習', '今天的複習完成了');
    E.append(el('p', 'big', `${st.res.length} 題，答對 ${ok} 題`), el('p', '', bad.length ? '這些觀念還要再練：' : '這次沒有錯題。')); const u = el('ul'); bad.forEach(k => u.append(el('li', '', SK[k].name))); if (bad.length) E.append(u);
    const r = el('div', 'two'); if (bad.length) btn(r, 'go', '再練剛才錯的', () => run(bad.flatMap(k => [k, k]))); btn(r, 'line', '回首頁', home); E.append(r);
  } else {
    const first = st.lv === 'base' && !D.done[st.les + 'base']; D.done[st.les + st.lv] = Date.now(); save(); const l = les(), nx = LESSONS[LESSONS.indexOf(l) + 1], same = nx && book1(nx.ch) === book1(l.ch); head(l.title, `${st.lv === 'base' ? '基礎' : '進階'}過關`);
    E.append(el('p', 'big', isFun() && first ? '這一課的燈籠亮了' : '每一步都確認過了')); if (isFun()) FUN.gift(E, l, first, lit(l.ch).every(Boolean), D.fun, save); E.append(el('p', '', '這一段學會了：')); const u = el('ul'); track().forEach(k => u.append(el('li', '', SK[k].name))); E.append(u);
    const r = el('div', 'two'), id = st.les; if (st.lv === 'base') btn(r, 'go', '挑戰進階', () => start(id, 'adv')); if (same) btn(r, st.lv === 'base' ? 'line' : 'go', '下一課：' + nx.title, () => start(nx.id, 'base')); btn(r, 'line', '回首頁', home); E.append(r);
  }
  st = { v: 'home' }; dress(); top();
}

/* ---- 考前複習 ---- */
const F = { les: inCh(ch), lv: 'mix', src: 'mix', by: 'time', n: 10, min: 15 };
const cost = id => { const s = D.sk[id]; return 12 + (s?.n >= 3 ? Math.min(SK[id].sec * 2, Math.max(SK[id].sec / 2, s.sec / s.n)) : SK[id].sec); };
function plan() {
  let pool = LESSONS.filter(l => F.les.includes(l.id)).flatMap(l => [...(F.lv !== 'adv' ? l.base : []), ...(F.lv !== 'base' ? l.adv : [])]), note = '';
  if (F.src === 'miss') { const w = pool.filter(k => D.sk[k]?.miss > 0); if (w.length) pool = w; else note = '這個範圍目前沒有待補的錯題，先用混合題。'; }
  if (!pool.length) return { list: [], note: '請至少選一課。' };
  const cnt = {}, list = []; let sec = 0;
  while (list.length < 60) { let k;
    if (F.src === 'rand') k = pick(pool); else { const w = i => (1 + 1.5 * (D.sk[i]?.miss || 0) + (D.sk[i]?.n ? 0 : .5)) / ((cnt[i] || 0) + 1), m = Math.max(...pool.map(w)); k = pick(pool.filter(i => w(i) > m - 1e-9)); }
    if (F.by === 'n' ? list.length >= F.n : list.length && sec + cost(k) > F.min * 60) break;
    list.push(k); cnt[k] = (cnt[k] || 0) + 1; sec += cost(k); }
  const s = shuf(list); return { list: [...s.filter(k => !SK[k].adv), ...s.filter(k => SK[k].adv)], sec, note };
}
let cur;
function review() {
  st = { v: 'review' }; show('review'); F.les = F.les.filter(x => book1(LESSONS.find(l => l.id === x).ch) === book1(ch)); if (!F.les.length) F.les = inCh(ch); head(`考前複習　${GR[book1(ch)]}`, '選範圍，再選題數或時間');
  const chips = (id, items, on, set) => (id.replaceChildren ? id : $(id)).replaceChildren(...items.map(([v, x]) => { const b = el('button', 'chip', x); b.type = 'button'; b.setAttribute('aria-pressed', on(v)); b.onclick = () => { set(v); review.draw(); }; return b; }));
  review.draw = () => {
    const U = units(), all = U.flatMap(u => inCh(u[0])), full = a => a.every(x => F.les.includes(x)), some = a => a.some(x => F.les.includes(x)), tog = (a, on) => { F.les = on ? F.les.filter(x => !a.includes(x)) : [...new Set([...F.les, ...a])]; };
    chips('f-chap', [['all', '全部單元'], ...U.map(([id, n]) => [id, `${uNo(id)} ${n}`])], v => v === 'all' ? full(all) : some(inCh(v)), v => { const a = v === 'all' ? all : inCh(v); tog(a, v === 'all' ? full(all) : some(a)); });
    $('f-les').replaceChildren(...U.filter(([id]) => some(inCh(id))).map(([id]) => { const d = el('div'); chips(d, LESSONS.filter(l => l.ch === id).map(l => [l.id, l.title]), v => F.les.includes(v), v => tog([v], F.les.includes(v))); return d; }));
    chips('f-lv', [['base', '基礎'], ['adv', '進階'], ['mix', '都要']], v => F.lv === v, v => F.lv = v);
    chips('f-src', [['miss', '只練錯過的'], ['mix', '錯過的多一點'], ['rand', '隨機']], v => F.src === v, v => F.src = v);
    chips('f-by', [['time', '看我有多少時間'], ['n', '自己選題數']], v => F.by === v, v => F.by = v);
    chips('f-n', F.by === 'n' ? [5, 10, 15, 20].map(n => [n, n + ' 題']) : [5, 10, 15, 20, 30].map(n => [n, n + ' 分鐘']), v => (F.by === 'n' ? F.n : F.min) === v, v => F.by === 'n' ? F.n = v : F.min = v);
    cur = plan(); const c = {}; cur.list.forEach(k => c[k] = (c[k] || 0) + 1);
    $('p-sum').textContent = cur.list.length ? `今天 ${cur.list.length} 題，大約 ${Math.max(1, Math.round(cur.sec / 60))} 分鐘` : ''; $('p-note').textContent = cur.note;
    const mx = Math.max(...Object.values(c)); $('p-list').replaceChildren(...Object.keys(SK).filter(k => c[k]).map(k => { const r = el('li'), b = el('i'); b.style.width = c[k] / mx * 100 + '%'; const w = el('span', 'bar'); w.append(b); r.append(el('span', '', SK[k].name + (D.sk[k]?.miss ? '（錯過）' : '')), w, el('b', '', c[k] + ' 題')); return r; }));
    $('p-go').disabled = !cur.list.length;
  }; review.draw(); top();
}
$('p-go').onclick = () => run(cur.list, F.by === 'time' ? F.min : 0);
function run(list, min) { st = { v: 'work', mode: 'review', plan: [...list], i: 0, res: [], seen: [], stack: [], end: min ? Date.now() + min * 6e4 : 0 }; next(); }

/* ---- 錯題紀錄 ---- */
function book() {
  st = { v: 'book' }; show('book'); head('錯題紀錄', D.log.length ? '點「練類似題」，會換數字再出三題' : '還沒有錯題'); const B = $('book'); B.replaceChildren();
  const g = {}; D.log.forEach(r => SK[r.sk] && (g[r.sk] ||= []).push(r));
  Object.keys(g).sort((a, b) => (D.sk[b]?.miss || 0) - (D.sk[a]?.miss || 0)).forEach(k => { const s = el('section'), h = el('div', 'bh'), t = el('div'), m = D.sk[k]?.miss || 0;
    t.append(el('h2', '', SK[k].name), el('small', '', `錯 ${g[k].length} 次　${m ? `再答對 ${m} 題就算補好` : '已經補好了'}`)); h.append(t); btn(h, 'go', '練類似題', () => run([k, k, k])); s.append(h);
    g[k].slice(0, 5).forEach(r => { const d = new Date(r.t), e = el('div', 'rec'); e.append(el('p', '', r.p), el('small', '', `${d.getMonth() + 1}/${d.getDate()}　你答：${r.you}　正解：${r.ans}`)); s.append(e); }); B.append(s); });
  if (!D.log.length) B.append(el('p', '', '上課或複習時答錯的題目，會自動記在這裡。')); top();
}
/* 底色：學生選過就記住，沒選過就跟著 App 或系統 */
const root = document.documentElement, night = matchMedia('(prefers-color-scheme:dark)');
const isDark = () => (root.dataset.mode || root.dataset.theme || (night.matches ? 'dark' : 'light')) === 'dark';
const label = () => $('mode').textContent = isDark() ? '換淺底' : '換深底';
try { const m = localStorage.getItem(KEY + '-mode'); if (m === 'dark' || m === 'light') root.dataset.mode = m; } catch {}
$('mode').onclick = () => { const m = isDark() ? 'light' : 'dark'; root.dataset.mode = m; label(); try { localStorage.setItem(KEY + '-mode', m); } catch {} };
night.onchange = label; new MutationObserver(label).observe(root, { attributeFilter: ['data-theme'] }); label();
$('back').onclick = home; $('to-review').onclick = review; $('to-book').onclick = book;

const boot = d => { if (d?.v === 'work' && d.q) { st = d; paint(1); } else if (d?.v === 'review') review(); else if (d?.v === 'book') book(); else home(); };
const h = window.claude?.hot; h?.snapshot?.(() => JSON.parse(JSON.stringify(st))); h?.ready ? h.ready(boot) : boot(h?.data);
/* 搜尋結果要打開的地方，由 ../search-board.js 使用。每一步都要答對、最後要驗收，所以從中間開始上也不會提早過關 */
{ const go = (id, lv, k) => { start(id, lv); const i = les()[lv].indexOf(k); if (i >= 0) { st.pos = i; st.taught = false; st.exam = 0; next(); } };
  const card = id => { const l = LESSONS.find(l => l.id === id); setCh(l.ch); home(); const c = $('cards').children[LESSONS.filter(x => x.ch === l.ch).indexOf(l)]; c.scrollIntoView({ block: 'center' }); c.querySelector('.go').focus({ preventScroll: true }); };
  window.FIND = { card, step: go }; }
/* 網站版的存檔接口，由 ../google.js 使用。
   同一個觀念，取做得比較多的那一筆；一樣多時用固定規則選，兩台裝置才會得到相同結果 */
{ const more = (a, b) => !a ? b : !b ? a : a.n !== b.n ? (a.n > b.n ? a : b) : str(a) >= str(b) ? a : b;
  const str = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);
  const isLook = k => k.startsWith('look'), noLook = f => Object.fromEntries(Object.entries(f || {}).filter(([k]) => !isLook(k)));
  const each = (a = {}, b = {}, f) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, f(a[k], b[k])]));
  const join = (a, b) => { const m = new Map([...(b.log || []), ...(a.log || [])].map(r => [r.t + r.p, r])), n = k => Math.max(a.fun?.[k] || 0, b.fun?.[k] || 0), fun = { ...b.fun, ...a.fun };
    for (const k of Object.keys(fun)) if (!isLook(k) && n(k)) fun[k] = n(k);
    return { ...b, ...a, sk: each(a.sk, b.sk, more), done: each(a.done, b.done, (x, y) => Math.max(x || 0, y || 0)), log: [...m.values()].sort((x, y) => y.t - x.t || (x.p < y.p ? -1 : 1)).slice(0, 200), fun }; };
  const copy = o => JSON.parse(JSON.stringify(o)), GW = window.GW = { snapshot: () => copy(D), merge: join, onSave: null };
  cloud = { set: async () => GW.onSave?.() };
  /* 外觀跟著最近一次存到雲端的選擇，所以比對時不看 look（每冊各一個），兩台裝置才不會一直互相改。
     沒有新東西就不重畫；過關畫面（#end）也不重畫。D.fun 要保留同一個物件，過關卡片還拿著它 */
  const bare = o => str({ sk: o.sk || {}, done: o.done || {}, log: join(o, {}).log, fun: noLook(o.fun) });
  GW.receive = c => { const was = str(D), n = copy(join(D, c)); for (const k in c.fun || {}) if (isLook(k)) n.fun[k] = c.fun[k];
    if (str(n) !== was) { const fun = Object.assign(D.fun ||= {}, n.fun); D = n; D.fun = fun; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch {}
      dress(); if (!$('home').hidden) home(); else if (!$('book').hidden) book(); }
    return bare(D) !== bare(c); }; }
}
