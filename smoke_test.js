// ponytail: 無瀏覽器煙霧測試——DOM 最小樁，把頁面 JS 與斷言併同一 eval 作用域
const fs = require('fs');
const els = {};
function fakeEl(id){
  if(!els[id]) els[id] = {
    style:{}, textContent:'', innerHTML:'', value:'', className:'',
    checked:false, clientWidth:340,
    setAttribute(){}, addEventListener(){}, appendChild(){},
    insertAdjacentHTML(){}, getBoundingClientRect(){return{left:0,width:340}},
    classList:{add(){},remove(){}},
  };
  return els[id];
}
global.document = {
  getElementById: fakeEl,
  querySelector: s=>fakeEl('q:'+s),
  querySelectorAll: ()=>[],
  createElement: ()=>fakeEl('ce'+Math.random()),
};
// ponytail: 斷言全以 W1＝2026-09-14 寫成；頁面 W1 順延 12-07 後在這裡釘死舊起點（週次是相對運算、起點不影響邏輯），下面另驗頁面預設值
global.localStorage = { _d:{cfg:'{"start":"2026-09-14","vault":"StanleyInbox","path":"健身日誌/健身紀錄log.md"}',reset20261207:'1'}, getItem(k){return this._d[k]||null}, setItem(k,v){this._d[k]=v} };
global.navigator = { clipboard:{ writeText:()=>Promise.resolve() } };
global.location = { href:'', reload(){} };
global.alert = ()=>{};

// ponytail: 釘死 today＝2026-11-04（預設 cfg.start 下 W8 週三 REST），斷言不再隨真實日期漂移；頁面那行改寫時這裡同步改
const PIN="const today=new Date();";
let src = fs.readFileSync('index.html','utf-8').match(/<script>([\s\S]*)<\/script>/)[1];
if(!src.includes("cfg.start='2026-12-07'")||!src.includes('{"start":"2026-12-07"')||!src.includes("'reset20261207'")) throw new Error('頁面 W1 起點應為 2026-12-07');
if(!src.includes(PIN)) throw new Error('找不到 today 宣告，無法釘死時間');
src = src.replace(PIN,"const today=new Date('2026-11-04T00:00:00');");
const tests = `
const assert=(c,m)=>{if(!c)throw new Error('ASSERT FAILED: '+m)};
const A = (w,d)=>dayKeys(w,d).join('+');
assert(A(0,2)==='REST' && A(0,4)==='REST' && A(0,6)==='REST' && A(0,0)==='SUN', 'W0 前奏：全休、週日量基線');
assert(A(1,2)==='LOW' && A(1,4)==='UPP' && A(1,6)==='SAT' && A(1,0)==='SUN', 'W1 直接上肌力：二下肢／四上肢／六長課／日快走');
assert(A(1,1)==='REST' && A(1,3)==='REST' && A(1,5)==='REST', '一三五 REST（既有 HIIT 套餐、不計 KPI）');
assert(schedule(8)[6][0]==='SAT' && schedule(9)[6][0]==='SATGYM', 'W9 起週六換喬山');
// 恢復期 2026-11-13～12-06（cfg.start=09-14 下：11-12＝W9 四、11-13＝W9 五、12-06＝W12 日、12-07＝W13 一）
assert(A(9,4)==='UPP' && A(9,5)==='REC' && A(9,6)==='REC' && A(12,0)==='REC' && A(13,1)==='REST' && A(13,2)==='LOW', '恢復期邊界：前一天／後一天回原課表');
assert(W.REC.ex.join()==='hiit,stretch,jog' && !MUST.includes('REC'), '恢復期＝早間歇＋拉筋、晚超慢跑；不計 KPI');
assert(W.REST.ex.join()==='db' && G.db && G.db.v.length===2, 'HIIT 套餐日只掛死蟲式卡（替代仰臥起坐、含教學影片）');
assert(W.LOW.ex.slice(0,2).join()==='bd,er' && W.UPP.ex.slice(0,2).join()==='bd,er', '肌力日前兩項＝暖身');
assert(!isDeload(4)&&!isDeload(8)&&!isDeload(9)&&isDeload(13)&&isDeload(17), '前 8 週不減量、W13 起每 4 週');
assert(PHASE(0)==='W0 前奏'&&PHASE(1)==='徒手期'&&PHASE(8)==='徒手期'&&PHASE(9)==='喬山期', '階段切換');
for(let w of [0,1,9]){const sc=schedule(w);
  for(let d in sc) sc[d].forEach(k=>{
    assert(W[k], '未定義課表鍵 '+k);
    W[k].ex.forEach(i=>assert(EX[i],'未定義動作 '+i));
  });}
assert(iso(new Date('2026-07-02T00:30:00'))==='2026-07-02', 'iso 必須用本地時區（UTC 會差一天）：'+iso(new Date('2026-07-02T00:30:00')));
const mkWeek = ds => { const s=new Date(cfg.start+'T00:00:00'); return Math.floor((new Date(ds+'T00:00:00')-s)/6048e5)+1 };
assert(mkWeek('2026-09-14')===1 && mkWeek('2026-09-20')===1 && mkWeek('2026-09-21')===2, '週界線');
assert(mkWeek('2026-09-11')===0, '開跑前＝第 0 週');
const s7=[...Array(10)].map((_,i)=>({d:iso(new Date(+new Date('2026-07-06T00:00:00')+i*864e5)),w:70-i*0.1}));
const a=avg7(s7,9); assert(Math.abs(a-(70-(3+4+5+6+7+8+9)/7*0.1))<1e-9, 'avg7 取7日窗, got '+a);
logs['2026-07-06']={w:70,s:3,c:6.5,workout:'LOW',n:'ok, good'};
const c=csv(); assert(c.startsWith('date,weight_kg,workout,sleep_score,cpap_hours,waist_cm,note,resistance'), 'CSV 表頭含 cpap_hours');
assert(c.includes('2026-07-06,70,LOW,3,6.5,,ok； good'), 'CSV 行格式+cpap+逗號跳脫: '+c);
setSleep(2); assert(_sleep===2, 'setSleep 存值');
// 送出資料（用過去的週二 09-08＝W0 REST、無項目）：組合晨間+cpap、標記 sent、產 adv-uri
VD='2026-09-08';
logs[VD]={w:69.9,s:2,c:5.2,n:'膝OK'};
sendToday();
assert(logs[VD].sent===true, 'sendToday 標記 sent');
assert(location.href.includes('adv-uri') && location.href.includes(encodeURIComponent('健身日誌/健身紀錄log.md')), 'sendToday 產生 adv-uri: '+location.href);
const sent=decodeURIComponent(location.href);
assert(sent.includes('2026-09-08,69.9,REST,2,5.2,,膝OK'), 'sendToday 行含 cpap 欄: '+sent);
assert(morningDone()===true, 'morningDone 判定');
// 每週 4 件必做帳：最低配每 7 天只算 1 次；REST 日打勾不算
const mon=new Date('2026-09-21T00:00:00');
logs['2026-09-22']={done:{sq:true},workout:'LOW',min:true};
logs['2026-09-24']={done:{ip:true},workout:'UPP',min:true};
logs['2026-09-26']={done:{sq:true},workout:'SAT'};
logs['2026-09-27']={done:{walk:true},workout:'SUN'};
logs['2026-09-23']={done:{sq:true},workout:'REST'};
const wd=weekDone(mon); assert(wd.n===3&&wd.minUsed===2, '必做帳：2 最低配只算 1 → 3/4, got '+JSON.stringify(wd));
// 01 共用 helper：某日是否計入必做（不含最低配扣抵）、日期範圍取 logs、門檻常數
assert(mustDone(logs['2026-09-22'])===true && mustDone(logs['2026-09-26'])===true, 'mustDone：必做日有勾（含最低配）→ true');
assert(mustDone(logs['2026-09-23'])===false, 'mustDone：REST 日打勾不算');
assert(mustDone({workout:'LOW',done:{sq:false}})===false && mustDone(undefined)===false, 'mustDone：沒勾／無紀錄 → false');
const rng=logsBetween('2026-09-23','2026-09-26');
assert(rng.map(x=>x[0]).join()==='2026-09-23,2026-09-24,2026-09-26' && rng[1][1]===logs['2026-09-24'], 'logsBetween 含邊界、排序、回 [日期,log]: '+JSON.stringify(rng.map(x=>x[0])));
assert(logsBetween('2030-01-01','2030-01-02').length===0, 'logsBetween 無資料回空');
assert(KPI.MUST_TOTAL===24&&KPI.MUST_PASS===20&&KPI.FUSE_LT===3&&KPI.CPAP_MIN===4&&KPI.W_FROM===1&&KPI.W_TO===6, '門檻常數＝定稿：24／≥20／<3／CPAP 4h／W1–W6');
setMin(false); assert(!logs[VD].min, 'setMin 清除');
// 02 週曆條只亮必做日：today 釘在 2026-11-04，本週＝11-02（一）～11-08（日）；塞週三 REST 打勾＋週二 LOW 打勾，只有 LOW 那格含 did
{logs['2026-11-04']={done:{db:true},workout:'REST'}; logs['2026-11-03']={done:{sq:true},workout:'LOW',min:true};
 renderStrip(); const cells=document.getElementById('wstrip').innerHTML.split('<div ').slice(1);
 assert(cells.length===7 && cells.filter(c=>c.includes(' did')).length===1 && cells[1].includes(' did') && cells[1].includes('✓ '), '週曆條只有 LOW（最低配）那格亮: '+cells.map(c=>c.includes(' did')?1:0).join(''));
 delete logs['2026-11-03']; delete logs['2026-11-04'];}
// 03 W1–W6 必做累計磚：cfg.start=2026-09-14 為 W1 週一；W2 沿用上面 weekDone 案例（3 件）；灌入的 log 測完清除
{const ds=[], put=(d,l)=>{ds.push(d);logs[d]=l};
 put('2026-09-15',{done:{sq:true},workout:'LOW'}); put('2026-09-17',{done:{ip:true},workout:'UPP',min:true}); put('2026-09-19',{done:{sq:true},workout:'SAT',min:true}); // W1：最低配兩次只算 1 → 2
 ['2026-09-29','2026-10-01','2026-10-03','2026-10-04'].forEach((d,i)=>put(d,{done:{sq:true},workout:['LOW','UPP','SAT','SUN'][i]})); // W3：4
 put('2026-10-06',{done:{db:true},workout:'REST'}); // W4：REST 灌水 → 0
 put('2026-10-13',{done:{sq:true},workout:'LOW'}); // W5：1
 put('2026-10-25',{done:{walk:true},workout:'SUN'}); // W6：1
 put('2026-10-27',{done:{sq:true},workout:'LOW'}); put('2026-09-13',{done:{walk:true},workout:'SUN'}); // W7／W0：不計
 renderTrend();
 assert(document.getElementById('tWk').textContent==='11/24', '累計磚 2+3+4+0+1+1=11/24, got '+document.getElementById('tWk').textContent);
 assert(document.getElementById('tWkD').textContent==='出席率 46%' && document.getElementById('tWkL').textContent==='W1–W6 必做（門檻 20）', '累計磚副標與出席率: '+document.getElementById('tWkL').textContent+' / '+document.getElementById('tWkD').textContent);
 const st=cfg.start; cfg.start='2030-01-07'; renderTrend(); // 今天在 W0：六週全在未來 → 0/24
 assert(document.getElementById('tWk').textContent==='0/24' && document.getElementById('tWkD').textContent==='出席率 0%', 'W0 時累計磚 0/24、0%');
 cfg.start=st; ds.forEach(d=>delete logs[d]);}
// 04 CPAP 平均磚：把 W1 週一改成 2026-09-07（09-08 c:5.2 落在 W1）；W0 09-05 不算、W1 沒填的 09-10 不當 0
{const st=cfg.start; cfg.start='2026-09-07';
 logs['2026-09-05']={c:9}; logs['2026-09-07']={c:6}; logs['2026-09-09']={c:7}; logs['2026-09-10']={w:70};
 renderTrend(); const t=id=>document.getElementById(id);
 assert(t('tCpap').textContent==='6.1' && t('tCpapD').textContent==='達標' && t('tCpapD').style.color==='', 'CPAP 平均只取 W1 有填日 (6+5.2+7)/3=6.1 達標, got '+t('tCpap').textContent+' '+t('tCpapD').textContent);
 assert(t('tCpapL').textContent==='CPAP 平均 h（門檻 4）', 'CPAP 磚副標: '+t('tCpapL').textContent);
 logs['2026-09-07'].c=2; logs['2026-09-09'].c=3; renderTrend();
 assert(t('tCpap').textContent==='3.4' && t('tCpapD').textContent==='未達標' && t('tCpapD').style.color==='var(--orange)', 'CPAP <4 未達標橘色, got '+t('tCpap').textContent);
 logs['2026-09-07'].c=3.9; logs['2026-09-09'].c=2.8; renderTrend(); // (3.9+5.2+2.8)/3=3.97 → 顯示 4.0 就要判達標，不能畫面 4.0 卻標未達標
 assert(t('tCpap').textContent==='4.0' && t('tCpapD').textContent==='達標', 'CPAP 達標用 toFixed(1) 後的值判定, got '+t('tCpap').textContent+' '+t('tCpapD').textContent);
 cfg.start='2030-01-07'; renderTrend();
 assert(t('tCpap').textContent==='—' && t('tCpapD').textContent==='', 'CPAP 全空顯示 —, got '+t('tCpap').textContent);
 ['2026-09-05','2026-09-07','2026-09-09','2026-09-10'].forEach(d=>delete logs[d]); cfg.start=st;}
// 05 今日頁連續兩週保險絲：today 釘在 2026-11-04（週三）；cfg.start=2026-10-19 → 今天在 W3，前兩個完整週＝W1（10-19～）、W2（10-26～）
{const st=cfg.start, ds=[], put=(d,w)=>{ds.push(d);logs[d]={done:{sq:true},workout:w}}, wn=()=>document.getElementById('wNote').textContent, F='⚠️ 連續兩週必做 <3 → 砍成 3 件、查睡眠與 CPAP';
 cfg.start='2026-10-19'; put('2026-10-20','LOW'); put('2026-10-22','UPP'); put('2026-10-27','LOW'); put('2026-10-31','SAT'); // W1：2、W2：2
 renderToday(); assert(dayKeys(weekOf(today),dow)[0]==='REST' && wn().startsWith(F+'\\n'), '今天是 REST 日也顯示；前兩個完整週各 2 件 → 觸發，且原本提示保留: '+wn());
 put('2026-11-03','LOW'); put('2026-11-05','UPP'); put('2026-11-07','SAT'); put('2026-11-08','SUN'); // 本週進行中 4 件
 renderToday(); assert(wn().startsWith(F+'\\n'), '本週進行中的資料不影響判定: '+wn());
 VD='2026-11-03'; logs[VD].s=1; renderToday(); assert(wn().startsWith(F+'\\n⚠️ 保險絲：'), '與當天保險絲獨立、兩句並存: '+wn());
 VD='2026-10-20'; renderToday(); assert(wn().startsWith(F), '檢視過去日期仍以今天為基準'); VD=TD;
 put('2026-10-24','SAT'); put('2026-10-25','SUN'); delete logs['2026-10-31']; // W1：4、W2：1
 renderToday(); assert(!wn().includes(F), '一週 4 一週 1 → 不觸發');
 cfg.start='2026-10-26'; // 今天在 W2：前一週 W1（10-26～）是 1 件，再前一週落在 W0
 renderToday(); assert(!wn().includes(F), '前一週落在 W0 → 不觸發');
 ds.forEach(d=>delete logs[d]); cfg.start=st;}
VD=TD;
// 06 恢復期畫面：把 W1 挪到 2026-10-26 → today（11-04）所在週一 11-02＝W2；改用恢復期窗口蓋住今天來驗
{const f=REC.from,t2=REC.to; REC.from='2026-11-03'; REC.to='2026-11-30';
 logs['2026-11-03']={done:{jog:true},workout:'REC'}; renderStrip();
 const cells=document.getElementById('wstrip').innerHTML.split('<div ').slice(1);
 assert(cells[0].includes('HIIT')&&!cells[0].includes(' did')&&cells[1].includes(' did')&&cells[1].includes('恢復')&&cells[6].includes('恢復'), '恢復期週曆條：窗口前照舊、有做的那天亮');
 assert(mustDone(logs['2026-11-03'])===false, '恢復期打勾不進必做帳');
 delete logs['2026-11-03']; renderToday();
 assert(document.getElementById('wName').textContent.startsWith('恢復期') && !document.getElementById('wNote').textContent.includes('連續兩週'), '恢復期今日頁：出恢復課表、不跳連續兩週保險絲: '+document.getElementById('wNote').textContent);
 assert(document.getElementById('phaseBadges').innerHTML.includes('恢復期 第 2 天'), '恢復期徽章天數: '+document.getElementById('phaseBadges').innerHTML);
 REC.from=f; REC.to=t2;}
// 新一輪 cfg.start=2026-12-07：週次、恢復期末日、喬山 W9＝2027-02-06
{const st=cfg.start; cfg.start='2026-12-07'; const wo=d=>weekOf(new Date(d+'T00:00:00'));
 assert(wo('2026-12-07')===1 && wo('2026-12-06')===0 && wo('2027-01-17')===6 && wo('2027-02-01')===9, '新起點週次 12-07＝W1、12-06＝W0、01-17＝W6、02-01＝W9');
 assert(inRec('2026-12-06') && !inRec('2026-12-07'), '12-06 是恢復期最後一天、12-07 不是');
 assert(dayKeys(0,0).join()==='REC' && dayKeys(1,1).join()==='REST' && dayKeys(1,2).join()==='LOW', '12-06＝REC、12-07 週一回 REST（W1）、12-08 週二＝LOW 不是 REC');
 assert(dayKeys(9,6).join()==='SATGYM' && dayKeys(8,6).join()==='SAT', '2027-02-06（W9 週六）＝SATGYM、2027-01-30＝SAT');
 cfg.start=st;}
// 導引卡：除有氧/休息外每動作都要有卡+至少1支影片
Object.keys(EX).filter(k=>!NOWT.includes(k)).forEach(k=>{
  assert(G[k]&&G[k].s&&G[k].e&&G[k].r, '缺導引卡: '+k);
  assert(G[k].v.length>=1&&G[k].v.every(x=>x[1].startsWith('https://www.youtube.com/')), '導引卡影片異常: '+k);
});
gOpen.add('mc');
assert(guideHTML('mc').includes('youtube.com')&&guideHTML('mc').includes('步驟'), 'guideHTML 展開含影片與步驟');
assert(guideHTML('walk')==='', '有氧不出導引卡');
assert(cfg.path==='健身日誌/健身紀錄log.md', '日誌預設路徑=資料夾版: '+cfg.path);
Object.keys(EX).forEach(k=>assert(ICMAP[k], '動作缺 icon 對映: '+k));
Object.keys(W).forEach(k=>assert(BANMAP[k], '課表缺 banner 對映: '+k));
document.getElementById('inWk').value='13'; renderPlan();
renderToday(); renderTrend();
console.log('ALL SMOKE TESTS PASSED');
`;
eval(src + '\n' + tests);
