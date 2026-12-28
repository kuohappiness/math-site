// 用假的登入和資料庫走一遍：NODE_PATH=$(npm root -g) node test/ui.js [截圖資料夾]
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.join(__dirname,'..'),shots=process.argv[2];
const srv=http.createServer((q,r)=>{let p=path.join(root,decodeURIComponent(q.url.split(/[?#]/)[0]));if(p.endsWith('/'))p+='index.html';
  fs.readFile(p,(e,b)=>{r.writeHead(e?404:200,{'content-type':{'.html':'text/html','.js':'text/javascript','.css':'text/css'}[path.extname(p)]||'text/plain'});r.end(b)})}).listen(0);
const store={};let writes=0,deny=false,down=false;
const db=(op,r,v,ver)=>{if(deny)return{err:'permission-denied'};if(down)return{err:'unavailable'};const c=store[r]||{ver:0};if(op=='get')return c;if(c.ver!==ver)return{};store[r]={v,ver:c.ver+1};writes++;return{ok:1}};
const cloud=u=>JSON.parse(store['mathRecords/'+u].v.data),sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),U=`http://localhost:${srv.address().port}/`,errs=[];
  const device=async(next,o={})=>{const c=await b.newContext({viewport:{width:1100,height:800},...o});await c.exposeFunction('__db',db);
    await c.addInitScript(n=>{window.FIREBASE_SDK=location.origin+'/test/fake/';if(!localStorage.getItem('__next'))localStorage.setItem('__next',n)},next);
    await c.route(/fonts\.g/,r=>r.abort());const p=await c.newPage();p.on('pageerror',e=>errs.push(String(e)));return p};
  const login=async p=>{await p.click('.gate .go:enabled');await p.waitForSelector('#gate',{state:'hidden'})};
  const saved=p=>p.waitForSelector('.acct-s[data-s=cloud]',{state:'attached'});
  const wrong=async p=>{await p.click('#cards .go');await p.click('#help button:last-child')};       // 開第一課，按「我不會」
  // 國小版：開第一課，跳過一步一步的提問，答錯一題
  const wrongE=async p=>{const k=n(await D(p));await p.click('#cards .go');for(let i=0;i<8&&n(await D(p))===k;i++){await p.evaluate(()=>{const s=[...document.querySelectorAll('#ask button,#help button')].find(x=>x.textContent.includes('直接回答')),o=document.querySelector('#ask .opt'),f=document.querySelector('#ask input');
    if(s)s.click();else if(o)o.click();else if(f){document.querySelectorAll('#ask input').forEach(x=>x.value='9999');f.closest('form').requestSubmit()}});await sleep(80)}};
  const D=p=>p.evaluate(()=>window.GW.snapshot());
  const n=d=>Object.values(d.sk).reduce((s,x)=>s+x.n,0);

  const p=await device('a');await p.goto(U);await p.waitForSelector('.gate .go:enabled');assert(!await p.isVisible('.pick'));if(shots)await p.screenshot({path:shots+'/1-登入.png'});
  await login(p);assert(await p.isVisible('.pick'));if(shots)await p.screenshot({path:shots+'/2-選版本.png'});
  await p.click('.pick a[href="junior/"]');await saved(p);assert(!await p.isVisible('#gate'));console.log('ok 登入一次，進國中版不用再登入');
  assert(!store['mathRecords/a']);await wrong(p);await saved(p);await sleep(300);assert.equal(n(cloud('a').junior),1);console.log('ok 答題後存到帳號');
  await p.click('#back');if(shots)await p.screenshot({path:shots+'/3-國中首頁.png'});

  const q=await device('a',{viewport:{width:390,height:844}});await q.goto(U+'junior/');await login(q);await saved(q);await sleep(200);assert.equal(n(await D(q)),1);console.log('ok 換裝置看得到紀錄');if(shots)await q.screenshot({path:shots+'/4-手機首頁.png'});
  await q.click('#tabs button:nth-child(2)');await wrong(q);await sleep(500);assert.equal(n(cloud('a').junior),2);assert.equal(n(await D(p)),2);console.log('ok 兩台同時開，紀錄會合併');
  await p.click('#look');await sleep(500);assert(await q.evaluate(()=>window.GW.snapshot().fun.look===1));const w=writes;await sleep(600);assert.equal(writes,w);console.log('ok 外觀同步，沒有互相一直寫');

  await p.click('.acct button');await p.waitForSelector('.gate .go:enabled');await p.evaluate(()=>localStorage.setItem('__next','b'));await login(p);await saved(p);
  assert.equal(n(await D(p)),0);assert(!store['mathRecords/b']);await wrong(p);await sleep(300);assert.equal(n(cloud('b').junior),1);assert.equal(n(cloud('a').junior),2);console.log('ok 換帳號，紀錄不會混在一起');

  const old={sk:{c1:{n:4,ok:3,miss:0,sec:9}},done:{commonbase:5},log:[{t:1,sk:'c1',p:'題目',you:'我不會',ans:'5'}],day:{},fun:{}};
  store['mathRecords/b'].v.data=JSON.stringify({...cloud('b'),elementary:{x:1}});store['mathRecords/b'].ver++;
  await p.goto(U+'config.js');await p.goto(U+'junior/#old='+Buffer.from(JSON.stringify(old)).toString('base64url'));await p.waitForSelector('.old');if(shots)await p.screenshot({path:shots+'/5-帶入舊紀錄.png'});
  assert(!cloud('b').junior.done.commonbase);await p.click('.old .go');await sleep(500);assert.equal(cloud('b').junior.done.commonbase,5);assert.equal(n(cloud('b').junior),5);assert.equal(cloud('b').elementary.x,1);assert(!p.url().includes('old'));console.log('ok 舊紀錄帶入，國小那份不受影響');

  down=true;await p.click('#cards .go');await p.click('#help button:last-child');await p.waitForSelector('.acct-s[data-s=err]',{state:'attached'});const k=n(await D(p));down=false;for(let i=0;i<120&&n(cloud('b').junior)!==k;i++)await sleep(100);assert.equal(n(cloud('b').junior),k);console.log('ok 斷線時先存裝置，恢復後補存');
  deny=true;const r=await device('a');await r.goto(U+'junior/');await login(r);await r.waitForSelector('.acct-s[data-s=readonly]',{state:'attached'});console.log('ok 規則還沒加時，仍可練習');

  // iPhone：同一頁去 Google 再回來，回到原本的國中頁；取消登入會說明
  deny=false;const i=await device('a',{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1'});let cancel=true,to;
  await i.route('https://accounts.google.com/**',r=>{const q=new URL(r.request().url()).searchParams;to=q.get('redirect_uri');const tk='x.'+Buffer.from(JSON.stringify({nonce:q.get('nonce'),uid:'a'})).toString('base64')+'.x';
    r.fulfill({contentType:'text/html',body:`<script>location.replace(${JSON.stringify(to+'#state='+q.get('state')+(cancel?'&error=access_denied':'&id_token='+tk))})</script>`})});
  await i.goto(U+'junior/#keep');await i.click('.gate .go:enabled');await i.waitForFunction(()=>/還沒有登入/.test(document.querySelector('#gate')?.textContent));
  cancel=false;await i.goto(U+'junior/#keep');await i.click('.gate .go:enabled');await i.waitForURL(U+'junior/#keep');await saved(i);assert.equal(to,U);assert(n(await D(i))>=2);console.log('ok iPhone 同頁登入，回到原本的頁面');
  await i.goto(U+'#state=x&id_token=y.z.w');assert(!i.url().includes('id_token'));

  // 過關畫面不會被存檔打斷：全部答對到驗收結束
  deny=false;const e=await device('b');await e.goto(U+'junior/');await login(e);await saved(e);
  await e.evaluate(()=>document.querySelector('#to-review').click());await e.evaluate(()=>{const c=t=>[...document.querySelectorAll('#review .chip')].find(b=>b.textContent===t).click();c('自己選題數');c('5 題');document.querySelector('#p-go').click()});
  for(let i=0;i<60&&await e.evaluate(()=>document.querySelector('#end').hidden);i++)await e.evaluate(()=>(document.querySelector('#ask>.go')||document.querySelector('#help button:last-child')).click());
  assert(!await e.evaluate(()=>document.querySelector('#end').hidden));await sleep(800);assert(await e.isVisible('#end'));console.log('ok 結果畫面不會被存檔打斷');
  // 國小版：從首頁進去，和國中共用登入，紀錄各自分開
  const s=await device('a'),ja=JSON.stringify(cloud('a').junior);await s.goto(U);await login(s);await s.click('.pick a[href="elementary/"]');await saved(s);assert(!await s.isVisible('#gate'));assert.equal(await s.locator('#grades button').count(),6);
  assert.equal(n(await D(s)),0);await wrongE(s);await sleep(500);assert.equal(n(cloud('a').elementary),1);assert.equal(JSON.stringify(cloud('a').junior),ja);console.log('ok 國小版存檔，國中那份不受影響');
  await s.click('#back');if(shots)await s.screenshot({path:shots+'/6-國小首頁.png'});
  const s2=await device('a',{viewport:{width:390,height:844}});await s2.goto(U+'elementary/');await login(s2);await saved(s2);await sleep(200);assert.equal(n(await D(s2)),1);if(shots)await s2.screenshot({path:shots+'/7-國小手機.png'});
  await s2.click('#chaps button:nth-child(2)');await wrongE(s2);await sleep(500);assert.equal(n(cloud('a').elementary),2);assert.equal(n(await D(s)),2);
  await s.click('#look button:nth-child(2)');await sleep(500);assert(await s2.evaluate(()=>window.GW.snapshot().fun.look4===1));const w2=writes;await sleep(600);assert.equal(writes,w2);console.log('ok 國小版兩台裝置合併，外觀同步，沒有互相一直寫');
  await s.click('.acct button');await s.waitForSelector('.gate .go:enabled');await s.evaluate(()=>localStorage.setItem('__next','b'));await login(s);await sleep(300);assert.equal(n(await D(s)),0);console.log('ok 國小版換帳號，紀錄不會混在一起');
  // 關鍵字搜尋：找得到、打得開；每個觀念都能從搜尋結果直接上到那一步
  for(const[dir,q]of[['junior/','畢氏定理'],['elementary/','圓周長']]){const f=await device('b');await f.goto(U+dir);await login(f);await f.waitForSelector('#cards .go');
    await f.fill('.sb input',q);await f.waitForSelector('.sb-h');assert((await f.textContent('.sb-h b')).includes(q));if(shots)await f.screenshot({path:`${shots}/8-搜尋-${dir.slice(0,-1)}.png`});
    await f.click('.sb-k button:last-child');const want=await f.textContent('.sb-h b');await f.click('.sb-h');assert.equal((await f.textContent('#prob')).replace(/\s/g,''),want.replace(/\s/g,''));
    assert.deepEqual(await f.evaluate(()=>LESSONS.flatMap(l=>['base','adv'].flatMap(v=>l[v].filter(k=>{FIND.step(l.id,v,k);return document.getElementById('name').textContent!==SK[k].name})))),[])}
  console.log('ok 關鍵字搜尋');
  assert.deepEqual(errs,[]);await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
