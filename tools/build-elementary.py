#!/usr/bin/env python3
"""把白板家教的原始檔轉成網站版的 elementary/。用法：python3 tools/build-elementary.py <原始檔資料夾>
原始檔和 claude.ai 版共用；這裡只換掉 app.js 最後面的存檔段落、加上搜尋，並改成登入後才載入程式。"""
import json, pathlib, re, shutil, sys
if len(sys.argv) != 2: sys.exit(__doc__)
src, out = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parent.parent / 'elementary'
html, app = (src/'index.html').read_text(), (src/'app.js').read_text()
tags = re.findall(r'<script src="([\w.]+)"></script>', html)
assert tags and tags[-1] == 'app.js'
block = ''.join(f'<script src="{t}"></script>' for t in tags)
assert html.count(block) == 1
site = {'id': 'elementary', 'label': '國小數學　白板家教', 'keys': ['elem-math-v1*'], 'scripts': tags + ['../search.js', '../search-board.js'], 'links': [['../', '選國小／國中']]}
html = html.replace(block, f'<script>window.SITE={json.dumps(site, ensure_ascii=False)}</script>\n<script src="../config.js"></script><script src="../google.js"></script>')
for a, b in (('</style></head>', '</style><link rel="icon" href="../icon/favicon-32.png" sizes="32x32" type="image/png"><link rel="icon" href="../icon/favicon.svg" sizes="any" type="image/svg+xml"><link rel="apple-touch-icon" href="../icon/apple-touch-icon.png"><link rel="stylesheet" href="../google.css">' + ''.join(f'<link rel="preload" as="script" href="{t}">' for t in tags) + '</head>'),
             ('<section id="home">', '<section id="home"><div id="acct"></div>'),
             ('<small id="sync">紀錄存在這台裝置</small>', '<small id="sync" hidden></small>')):
    assert html.count(a) == 1, a
    html = html.replace(a, b)
start = "(async () => { try {\n  const [db, user] = await Promise.all([window.claude?.use?.('db')"
assert app.count(start) == 1 and app.rstrip().endswith("})();\n}")
hook = r'''/* 搜尋結果要打開的地方，由 ../search-board.js 使用。每一步都要答對、最後要驗收，所以從中間開始上也不會提早過關 */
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
'''
app = app[:app.index(start)] + hook
if out.exists(): shutil.rmtree(out)
out.mkdir()
(out/'index.html').write_text(html); (out/'app.js').write_text(app)
for t in tags[:-1]: shutil.copyfile(src/t, out/t)
print('elementary ok', len(tags), '個程式')
