/* 共用工具。每個觀念用 add 登記：rnd 隨機產生數字，make 用這組數字做出題目，
   fix 是教學題固定用的數字，say 是教學題的開場白。
   pre 是答錯時要退回的前一步；sec 是預估作答秒數，用來安排考前複習。 */
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = a => a[R(0, a.length - 1)];
const shuf = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = R(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const key = v => typeof v === 'string' ? v : String(+(+v).toFixed(6));
/* 去掉小數計算的尾差：0.1 + 0.2 → 0.3 */
const dec = n => +(+n).toFixed(6);
const gcd = (a, b) => b ? gcd(b, a % b) : a, lcm = (a, b) => a / gcd(a, b) * b;
const LESSONS = [], SK = {}, TEACH = {}, UNITS = [];
/* 分數的寫法：fr 照原樣，mix 換成帶分數，low 先約分再換成帶分數 */
const fr = (n, d, w) => `${w || ''}\\f{${n}}{${d}}`;
const mix = (n, d) => n % d ? fr(n % d, d, Math.floor(n / d)) : String(n / d);
const low = (n, d) => { const g = gcd(n, d); return mix(n / g, d / g); };
/* 錯誤說明：先放的優先，跟正解一樣的自動拿掉 */
const no = (a, list) => { const o = {}; for (const [v, t] of list) { const k = key(v); if (k !== key(a) && !(k in o)) o[k] = t; } return o; };
const num = (p, a, wrong, ok, hint, x = {}) => ({ p, kind: 'num', a: dec(a), no: no(a, wrong), ok, hint, show: `${dec(a)}${x.unit ? ' ' + x.unit : ''}`, ...x });
/* 分數題。form：mix 要寫成帶分數，imp 要寫成假分數，den 指定分母，不寫就是值對即可 */
const frac = (p, n, d, wrong, ok, hint, x = {}) => ({ p, kind: 'frac', a: n / d, no: no(n / d, wrong), ok, hint, show: (x.form === 'imp' || x.form === 'den' ? fr(n, d) : x.raw ? mix(n, d) : low(n, d)) + (x.unit ? ' ' + x.unit : ''), ...x });
/* opts：[文字, 錯誤說明]，沒有說明的是正解 */
const opt = (p, opts, ok, hint, x = {}) => { const o = x.keep ? opts : shuf(opts), a = o.findIndex(i => !i[1]); return { p, kind: 'opt', opts: o.map(i => i[0]), a, no: Object.fromEntries(o.map((i, k) => [k, i[1]]).filter(i => i[1])), ok, hint, show: o[a][0], ...x }; };
/* 在圖上點答案：any 是所有可以接受的答案，每個答案是排序後用空白接起來的格點 */
const tapKey = a => [...a].sort().join(' ');
const tap = (p, any, show, ok, hint, x = {}) => ({ p, kind: 'tap', a: tapKey(any[0]), any: any.map(tapKey), no: {}, ok, hint, show, ...x });
const G = {}, FIX = {};
const add = (id, name, pre, sec, adv, rnd, make, fix, say, x = {}) => { SK[id] = { id, name, pre, sec, adv, gen: () => { const a = rnd(), q = make(...a), s = q.steps || G[id]?.(...a); return s ? { ...q, steps: s } : q; } }; FIX[id] = fix; TEACH[id] = { ...make(...fix), say, ...x }; };
/* 引導：把一題拆成幾個小問題，一次只想一件事，最後才回答原來的題目。
   f 收的數字和 make 一樣，回傳小問題的清單。ask 是選一個，cal 是填一個數。 */
const guide = (ids, f) => ids.split(' ').forEach(id => { G[id] = f; TEACH[id].steps = f(...FIX[id]); });
const ask = (p, right, wrong, ok, x) => opt(p, [[right], ...wrong], ok, [], x);
const cal = (p, a, ok, x = {}) => num(p, a, x.wrong || [], ok, x.tip ? [x.tip] : [], x);
/* 第一個小問題：題目要找什麼 */
const goal = (right, ...wrong) => ask('題目最後要找什麼？', right, wrong.map(w => [w, '題目問的不是這個。再看一次「要找的」那一句。']), '先記住要找什麼，再開始算。');
/* 數字的中文讀法，0 到 999 */
const cn = n => { const d = '零一二三四五六七八九', h = Math.floor(n / 100), t = Math.floor(n / 10) % 10, o = n % 10; if (!n) return '零'; return (h ? d[h] + '百' : '') + (t ? (t === 1 && !h ? '' : d[t]) + '十' : h && o ? '零' : '') + (o ? d[o] : ''); };
const unit = (id, name) => UNITS.push([id, name]);
const lesson = (id, ch, title, note, base, adv, thumb) => LESSONS.push({ id, ch, title, note, base, adv, thumb });

/* 題目的重點：n 已知的數、w 關鍵字、q 要找的。算式本身不標。回傳一段一段的文字，沒有重點就回傳 null */
const MK_NUM = /\d*\\f\{[^}]*\}\{[^}]*\}(?: ?(?:平方公分|平方公尺|公分|公尺|公升|公斤|公里|公噸|小時|[個條片張杯盒瓶包份倍]))?|\d+(?:\.\d+)?(?: ?(?:平方公分|平方公尺|平方公里|立方公分|立方公尺|公畝|公噸|%|公分|公尺|公里|公斤|公克|公升|毫升|公頃|小時|分鐘|[日時秒](?!刻)|分(?![之成給開])|[元張個顆枝盒包箱片條人份隻本天袋瓶杯塊度頂串組根頁題分堆排層件碗輛朵束桶位間種段籃班棵匙圈倍歲年度下]))?/g;
const MK_KEY = /順時針|逆時針|內圈|外圈|銳角(?!三角)|鈍角(?!三角)|直角(?!三角)|周角|平均速率|平均時速|相遇|追上|相反|相同方向|面對面|順流|逆流|船速|水速|底面積|柱高|挖通|基準量|比較量|相距|打折|公平|可能性|容積|表面積|水深|升高|滿出來|沉入水中|百分率|百分之幾|比率|原價|定價|成本|打[一二三四五六七八九]+折|加[一二三四五六七八九]成五?|服務費|漲價|降價|特價|來回|沒有蓋子|有蓋子|無蓋|有蓋|厚度|照這樣|幾倍|占全部|最簡單整數比|最簡分數|比例尺|放大圖|縮圖|質因數|質數|合數|互質|倒數|比值|前項|後項|圓周長|圓周率|弧長|時速|分速|秒速|每隔|兩端|一端|間隔|不變|無條件進入法?|無條件捨去法?|概數|大約|最接近|至少|不滿|裝滿|剛好|商(?![店場人品])|餘數|奇數|偶數|第二天|隔天|前一天|經過|開始|結束|出發|到達|體積|等值|鄰邊|對邊|最大公因數|最小公倍數|公因數|公倍數|因數|倍數|整除|分完|裝完|擴分|約分|通分|分子|分母|四捨五入法?|取概數|圓心角|內角和|對角|平角|多邊形|扇形|同時|一樣長|一樣大|一樣多|沒有剩下|每(?:一)?[個人天份盒包箱條張枝顆本袋瓶杯塊串組頂隻月次排邊件位]?|平分|平均|一共|總共|合起來|合買|合資|全部|各買|各|剩下|還剩|原來|相差|便宜|找回|送給|送人|又買|後來|壞掉|重疊|照這個價錢|剛好|周長|面積|直徑|半徑|球心|平行|垂直|對稱軸|對稱點|對稱邊|對稱角|對應邊|對應角|全等|底邊|頂角|底角|底面|側面|展開圖|上底|下底|由大到小|由小到大|最大|最小|最多|最少|最高|最低|不對|不能|用不到/g;
const marks = t => {
  const C = Array(t.length).fill(''), put = (i, n, k) => { for (let j = i; j < i + n; j++) if (!C[j]) C[j] = k; };
  if (!/[一-龥]{3}/.test(t)) return null;
  for (const m of t.matchAll(MK_NUM)) { const a = t.slice(0, m.index), z = t.slice(m.index + m[0].length); if (/([+−×÷=>(]|第|進) *$/.test(a) || /^ *[+−×÷=>)]/.test(z) || /[A-Za-z]$/.test(a)) { put(m.index, m[0].length, '-'); continue; } put(m.index, m[0].length, 'n'); }
  for (const m of t.matchAll(MK_KEY)) put(m.index, m[0].length, 'w');
  /* 比⋯⋯多、比⋯⋯短：兩個字要一起看 */
  for (const m of t.matchAll(/比(?!率)([^，。？]{1,14}?)(多(?!少)|(?<!多)少|長|短|重|輕|高|矮|貴|便宜|大|小)/g)) { put(m.index, 1, 'w'); put(m.index + 1 + m[1].length, m[2].length, 'w'); }
  /* 每一個問句都是「要找的」；整題只有一句、又沒有其他重點，就不用標 */
  const any = C.some(c => c === 'n' || c === 'w'), Q = Array(t.length).fill(false);
  for (let e = t.indexOf('？'); e > 0; e = t.indexOf('？', e + 1)) { const b = Math.max(...['，', '。', '！', '：', '\n', '？'].map(c => t.lastIndexOf(c, e - 1))) + 1; if (/[一-龥]{2}/.test(t.slice(b, e)) && (b > 0 || any)) Q.fill(true, b, e + 1); }
  if (!any && !Q.includes(true)) return null;
  const out = []; for (let i = 0; i < t.length; i++) { const k = C[i] === '-' ? '' : C[i], z = Q[i], l = out.at(-1); if (l && l.k === k && l.q === z && !(k && i && C[i - 1] !== C[i])) l.t += t[i]; else out.push({ t: t[i], k, q: z }); }
  return out; };
