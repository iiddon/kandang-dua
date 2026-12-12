'use strict';
const APP_VERSION=4, APP_DATE='12 Des 2026';
const ANIMALS=[['hamster','Hamster'],['kucing','Kucing'],['anjing','Anjing'],['kelinci','Kelinci'],['panda','Panda'],['rubah','Rubah'],['penguin','Penguin'],['koala','Koala']];
const ANAME=Object.fromEntries(ANIMALS);
const AORDER=ANIMALS.map(a=>a[0]);
const DIFFS={
  mudah:{name:'Mudah',n:6,k:1,base:61000,c:['#cdeec3','#97d088']},
  sedang:{name:'Sedang',n:8,k:1,base:83000,c:['#ffe39a','#f3c35a']},
  sulit:{name:'Sulit',n:9,k:2,base:97000,c:['#ffd5b0','#f0aa6e']},
  ahli:{name:'Ahli',n:10,k:2,base:107000,c:['#f9cde3','#e797c1']}
};
const DKEYS=Object.keys(DIFFS);
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const KEY='kandangdua.v1';

/* ---------- state ---------- */
function defState(){return{v:1,animal:'hamster',theme:'karamel',lastDiff:'mudah',
  set:{order:'x',conflict:true,timer:true,vibrate:true,drag:true},
  prog:Object.fromEntries(DKEYS.map(d=>[d,{level:1,solved:0,best:0,total:0,hints:0}])),cur:null};}
let S=load();
function load(){
  try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.v){return migrate(s);}}catch(e){}
  return defState();
}
function migrate(s){const d=defState();s.set=Object.assign(d.set,s.set||{});s.prog=Object.assign(d.prog,s.prog||{});
  DKEYS.forEach(k=>s.prog[k]=Object.assign({level:1,solved:0,best:0,total:0,hints:0},s.prog[k]));
  if(!ANAME[s.animal]&&s.animal!=='mix')s.animal='hamster';if(!THEMES.find(t=>t.id===s.theme))s.theme='karamel';return s;}
let saveT=0;
function save(now){clearTimeout(saveT);const f=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}};if(now)f();else saveT=setTimeout(f,250);}

/* ---------- helpers ---------- */
const fmt=s=>{s=Math.floor(s);const m=Math.floor(s/60);return m+':'+String(s%60).padStart(2,'0');};
const aniSvg=(k,cls='')=>`<svg class="${cls}" viewBox="-6 -4 112 112" aria-hidden="true"><use href="#a-${k}"/></svg>`;
const buzz=ms=>{if(S.set.vibrate&&navigator.vibrate)try{navigator.vibrate(ms);}catch(e){}};
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function heroAnimal(){return S.animal==='mix'?'kucing':S.animal;}

/* ---------- theme ---------- */
function themeById(id){return THEMES.find(t=>t.id===id)||THEMES[0];}
function regionColors(t,n){
  const out=[];for(let i=0;i<10;i++){const h=t.hues[i%t.hues.length];const l=t.l+((i%3)-1)*5;
    out.push([`hsl(${h} ${t.s}% ${Math.min(94,l+7)}%)`,`hsl(${h} ${t.s-4}% ${l-6}%)`]);}
  return out;
}
let themeCss=null;
function applyTheme(id){
  const t=themeById(id),r=document.documentElement.style;
  r.setProperty('--bg1',t.bg[0]);r.setProperty('--bg2',t.bg[1]);r.setProperty('--ink',t.ink);r.setProperty('--card',t.card);r.setProperty('--card2',t.card2);
  r.setProperty('--edge',t.edge);r.setProperty('--fr1',t.frame[0]);r.setProperty('--fr2',t.frame[1]);r.setProperty('--accent',t.accent);r.setProperty('--orn',t.ornC);
  document.body.classList.toggle('dark',!!t.dark);
  $('meta[name=theme-color]').setAttribute('content',t.bg[0]);
  const rc=regionColors(t);
  if(!themeCss){themeCss=document.createElement('style');document.head.appendChild(themeCss);}
  themeCss.textContent=rc.map((c,i)=>`.r${i} .tile{background:linear-gradient(180deg,${c[0]},${c[1]})}`).join('');
  drawOrn(t);
}
function drawOrn(t){
  const box=$('#orn');let h='';let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  const shape=ORN[t.orn]||ORN.paw;
  for(let i=0;i<22;i++){const x=(i%5)*20+rnd()*14+1,y=Math.floor(i/5)*21+rnd()*14+1,s=24+rnd()*26,rot=rnd()*360;
    h+=`<svg viewBox="0 0 24 24" style="left:${x}%;top:${y}%;width:${s}px;height:${s}px;transform:rotate(${rot}deg)">${shape}</svg>`;}
  box.innerHTML=h;
}

/* ---------- screens & back handling ---------- */
let screen='home';const PARENT={game:'home',animals:'home',themes:'home',settings:'home',stats:'home',help:'home'};
function go(name,opts={}){
  const prev=screen;
  if(prev==='game'&&name!=='game')pauseTimer();
  $$('.screen').forEach(s=>s.classList.remove('on','enter'));
  const el=$('#s-'+name);el.classList.add('on');if(!opts.noAnim)el.classList.add('enter');
  screen=name;
  if(name==='home'){renderHome();if(pendingReload)location.reload();}
  if(name==='animals')renderAnimals();
  if(name==='themes')renderThemes();
  if(name==='settings')renderSettings();
  if(name==='stats')renderStats();
  if(name==='help')renderHelp();
  if(name==='game'){layoutGame();resumeTimer();}
}
let dlgResolve=null;
function ask(title,text,yes='Ya',no='Batal'){
  $('#dlgT').textContent=title;$('#dlgP').textContent=text;$('#dlgYes').textContent=yes;$('#dlgNo').textContent=no;
  $('#dlgNo').style.display=no?'':'none';
  $('#dlg').classList.add('on');
  return new Promise(r=>dlgResolve=r);
}
function closeDlg(v){$('#dlg').classList.remove('on');const r=dlgResolve;dlgResolve=null;if(r)r(v);}
$('#dlgYes').onclick=()=>closeDlg(true);$('#dlgNo').onclick=()=>closeDlg(false);
$('#dlg').addEventListener('click',e=>{if(e.target.id==='dlg')closeDlg(false);});

async function handleBack(){
  if($('#dlg').classList.contains('on')){closeDlg(false);return;}
  if($('#win').classList.contains('on')){closeWin();go('home');return;}
  if($('#hintcard').classList.contains('on')){hideHint();return;}
  if(screen==='home'){
    if(await ask('Keluar dari Kandang Dua?','Progres permainanmu sudah tersimpan.','Keluar','Batal'))exitApp();
    return;
  }
  if(screen==='game'){
    if(await ask('Keluar dari permainan?','Tenang, progres level ini tersimpan. Kamu bisa lanjut kapan saja.','Keluar','Main lagi'))go('home');
    return;
  }
  if(screen==='themes')revertThemePreview();
  go(PARENT[screen]||'home');
}
const BACK_ID=Math.random().toString(36).slice(2);
let cw=null,exiting=false,guardActive=false;
const BLOG='kandangdua.backlog';
const STANDALONE=matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true;
// Di aplikasi terpasang yang punya CloseWatcher, riwayat tidak ditambah supaya window.close() tetap diizinkan.
const USE_HISTORY=!('CloseWatcher' in window)||!STANDALONE;
function blog(msg){try{const l=JSON.parse(localStorage.getItem(BLOG)||'[]');l.push(new Date().toLocaleTimeString('id-ID')+' '+msg);localStorage.setItem(BLOG,JSON.stringify(l.slice(-25)));}catch(e){}}
function guardN(){return history.state&&history.state.guard===BACK_ID?history.state.n:0;}
function armWatcher(){
  if(exiting||cw||!('CloseWatcher' in window))return;
  try{cw=new CloseWatcher();cw.onclose=()=>{cw=null;blog('back: CloseWatcher');armWatcher();handleBack();};}catch(e){cw=null;blog('CloseWatcher gagal: '+e.message);}
}
// Chrome melewati entri riwayat yang dibuat tanpa ketukan, jadi entri cadangan
// selalu dibuat ulang dari sentuhan pengguna yang sah.
function armHistory(withAct){
  if(exiting||!USE_HISTORY)return;
  if(!guardN()){history.pushState({guard:BACK_ID,n:1},'');guardActive=!!withAct;return;}
  if(withAct&&!guardActive){history.pushState({guard:BACK_ID,n:guardN()+1},'');guardActive=true;}
}
function armBack(withAct){armWatcher();armHistory(withAct);}
window.addEventListener('popstate',()=>{if(exiting)return;guardActive=false;blog('back: popstate');armBack(false);handleBack();});
['click','pointerup','touchend','keydown'].forEach(ev=>window.addEventListener(ev,()=>{if(!exiting)armBack(true);},true));
function toast(msg,ms){let t=document.getElementById('toast');if(!t){t=document.createElement('div');t.id='toast';t.setAttribute('role','status');document.body.appendChild(t);}
  t.textContent=msg;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),ms);}
function exitApp(){
  exiting=true;blog('keluar');save(true);if(cw){cw.destroy();cw=null;}
  const n=guardN();
  // 1) aplikasi terpasang tanpa entri tambahan: tutup langsung
  try{window.close();}catch(e){}
  // 2) di browser: mundur melewati halaman ini
  setTimeout(()=>{if(document.hidden)return;if(n)history.go(-(n+1));},150);
  // 3) kalau masih terbuka: kembali ke entri awal, lepas semua penangkap, back berikutnya langsung keluar
  setTimeout(()=>{if(document.hidden)return;
    if(guardN())history.go(-guardN());
    blog('keluar: menunggu back sistem');
    toast('Tekan tombol kembali sekali lagi untuk keluar',3500);
    setTimeout(()=>{exiting=false;armBack(false);},4000);
  },700);
}
blog('buka · riwayat '+(USE_HISTORY?'dipakai':'tidak')+' · CloseWatcher '+('CloseWatcher' in window?'ada':'tidak ada')+' · '+(matchMedia('(display-mode: standalone)').matches?'aplikasi':'browser')+' · '+navigator.userAgent.replace(/^Mozilla\/5.0 /,'').slice(0,90));

document.addEventListener('click',e=>{
  const g=e.target.closest('[data-go]');if(g){go(g.dataset.go);return;}
  if(e.target.closest('[data-back]'))handleBack();
});
window.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();blog('back: Escape');handleBack();}});
['gesturestart','gesturechange'].forEach(ev=>document.addEventListener(ev,e=>e.preventDefault()));
document.addEventListener('touchstart',e=>{if(e.touches.length>1)e.preventDefault();},{passive:false});
let lastTouch=0;document.addEventListener('touchend',e=>{const n=Date.now();if(n-lastTouch<300&&!e.target.closest('.board,button'))e.preventDefault();lastTouch=n;},{passive:false});

/* ---------- home ---------- */
function renderHome(){
  $('#heroUse').setAttribute('href','#a-'+heroAnimal());
  const sides=$$('.hero .side use');const others=AORDER.filter(a=>a!==heroAnimal());
  sides[0].setAttribute('href','#a-'+(S.animal==='mix'?'panda':others[3]));sides[1].setAttribute('href','#a-'+(S.animal==='mix'?'penguin':others[4]));
  const word=S.animal==='mix'?'binatang':ANAME[S.animal].toLowerCase();
  $('#tagline').textContent=`2 ${word} di tiap baris, kolom, dan kandang. Jangan sampai bersentuhan!`;
  const c=S.cur;
  if(c&&c.p){$('#btnContinue').disabled=false;$('#contSub').textContent=`${DIFFS[c.d].name} · Level ${c.L} · ${fmt(c.time||0)}`;$('#btnContinue span.disp').textContent='Lanjutkan';}
  else{const d=S.lastDiff;$('#btnContinue').disabled=false;$('#contSub').textContent=`${DIFFS[d].name} · Level ${S.prog[d].level}`;$('#btnContinue span.disp').textContent='Main';}
  $('#diffs').innerHTML=DKEYS.map(k=>{const d=DIFFS[k],p=S.prog[k];
    return `<button class="diff" data-diff="${k}" style="background:linear-gradient(180deg,${d.c[0]},${d.c[1]})"><b>${d.name}</b><span>${d.n}×${d.n} · ${d.k} per baris</span><span>Level ${p.level} · ${p.solved} selesai</span></button>`;}).join('');
}
$('#diffs').addEventListener('click',e=>{const b=e.target.closest('[data-diff]');if(b)startDiff(b.dataset.diff);});
$('#btnContinue').onclick=()=>{if(S.cur&&S.cur.p)openCurrent();else startDiff(S.lastDiff);};

/* ---------- puzzle generation (worker) ---------- */
let worker=null,reqId=0;const pending={},cache={};
function getWorker(){if(!worker){worker=new Worker('worker.js?v='+APP_VERSION);worker.onmessage=e=>{const f=pending[e.data.id];delete pending[e.data.id];if(f)f(e.data.p);};}return worker;}
function genPuzzle(d,L){
  const key=d+':'+L;if(cache[key])return Promise.resolve(cache[key]);
  const D=DIFFS[d];
  return new Promise(res=>{const id=++reqId;pending[id]=p=>{cache[key]=p;res(p);};
    try{getWorker().postMessage({id,n:D.n,k:D.k,seed:D.base+L*7919});}catch(e){res(KDgenFallback(D.n,D.k,D.base+L*7919));}});
}
function KDgenFallback(){return null;}

/* ---------- game ---------- */
let G=null; // {d,L,p,N,K,reg[],sol:Set,m:Uint8Array,hist:[],fut:[],time,hints}
async function startDiff(d){
  S.lastDiff=d;
  if(S.cur&&S.cur.p&&S.cur.d===d){openCurrent();return;}
  await startLevel(d,S.prog[d].level);
}
async function startLevel(d,L){
  S.lastDiff=d;
  go('game');showLoading(true);
  $('#gTitle').textContent=`${DIFFS[d].name} · ${DIFFS[d].n}×${DIFFS[d].n}`;$('#gSub').textContent=`Level ${L}`;
  const p=await genPuzzle(d,L);
  showLoading(false);
  if(!p){await ask('Maaf','Papan gagal dibuat. Coba lagi ya.','Oke','');go('home');return;}
  S.cur={d,L,p,m:'',time:0,hints:0};save();
  openCurrent();
  genPuzzle(d,L+1); // siapkan level berikutnya
}
function openCurrent(){
  const c=S.cur;const N=c.p.n,K=c.p.k;
  G={d:c.d,L:c.L,p:c.p,N,K,reg:c.p.g.join('').split('').map(Number),sol:new Set(c.p.sol),
     m:new Uint8Array(N*N),hist:[],fut:[],time:c.time||0,hints:c.hints||0,lastHintKey:null,won:false};
  if(c.m&&c.m.length===N*N)for(let i=0;i<N*N;i++)G.m[i]=+c.m[i];
  if(screen!=='game')go('game');
  $('#gTitle').textContent=`${DIFFS[c.d].name} · ${N}×${N}`;
  buildBoard();renderRules();updateAll();layoutGame();resumeTimer();
}
function showLoading(on){$('#loading').classList.toggle('on',on);$('#board').style.visibility=on?'hidden':'visible';}
function renderRules(){
  const K=G.K,w=S.animal==='mix'?'binatang':ANAME[S.animal].toLowerCase();
  $('#rules').innerHTML=`<span class="chip">${K} per baris &amp; kolom</span><span class="chip">${K} per kandang</span><span class="chip">Tidak bersentuhan</span>`;
  $('#sideRules').textContent=`Tepat ${K} ${w} di setiap baris, kolom, dan kandang warna. Tidak boleh bersentuhan, termasuk diagonal.`;
}
function animalAt(i){if(S.animal!=='mix')return S.animal;const r=(i/G.N)|0,c=i%G.N;return AORDER[(r*4+c*7)%8];}
function colorRegions(){
  const N=G.N,R=G.reg,adj=[...Array(N)].map(()=>new Set());
  for(let i=0;i<N*N;i++){const r=(i/N)|0,c=i%N;if(c<N-1&&R[i+1]!==R[i]){adj[R[i]].add(R[i+1]);adj[R[i+1]].add(R[i]);}if(r<N-1&&R[i+N]!==R[i]){adj[R[i]].add(R[i+N]);adj[R[i+N]].add(R[i]);}}
  const hues=themeById(S.theme).hues,used=new Set(),col=new Array(N).fill(-1);
  const hd=(a,b)=>{const d=Math.abs(hues[a]-hues[b])%360;return Math.min(d,360-d);};
  [...Array(N).keys()].sort((a,b)=>adj[b].size-adj[a].size).forEach(g=>{let best=-1,bs=-1;
    for(let k=0;k<10;k++){if(used.has(k))continue;let sc=999;adj[g].forEach(n=>{if(col[n]>=0)sc=Math.min(sc,hd(k,col[n]));});if(sc>bs){bs=sc;best=k;}}
    col[g]=best;used.add(best);});
  return col;
}
function buildBoard(){
  const N=G.N,b=$('#board');G.col=colorRegions();b.style.gridTemplateColumns=b.style.gridTemplateRows=`repeat(${N},minmax(0,1fr))`;
  let h='';const R=G.reg;const P=(same)=>same?'1.5px':'3.5px';
  for(let i=0;i<N*N;i++){const r=(i/N)|0,c=i%N,g=R[i];
    const pad=`${P(r>0&&R[i-N]===g)} ${P(c<N-1&&R[i+1]===g)} ${P(r<N-1&&R[i+N]===g)} ${P(c>0&&R[i-1]===g)}`;
    h+=`<div class="cell r${G.col[g]}" role="gridcell" tabindex="${i===0?0:-1}" data-i="${i}" style="padding:${pad}" aria-label="Baris ${r+1} kolom ${c+1}"><div class="tile"></div></div>`;}
  b.innerHTML=h;G.cells=[...b.children].map(el=>el.firstChild);G.shown=new Int8Array(N*N).fill(-1);
}
function layoutGame(){
  if(!G||screen!=='game')return;
  const sg=$('#s-game');const W=innerWidth,H=innerHeight;
  const land=W/H>1.15&&W>=700;sg.classList.toggle('land',land);
  const hc=$('#hintcard');if(land){if(hc.parentNode.id!=='hintslot')$('#hintslot').appendChild(hc);}else if(hc.parentNode.id!=='barea')$('#barea').appendChild(hc);
  requestAnimationFrame(()=>{
    const a=$('#barea').getBoundingClientRect();const s=Math.floor(Math.max(120,Math.min(a.width,a.height)));
    const b=$('#board');b.style.width=b.style.height=s+'px';
    b.style.setProperty('--tr',Math.max(5,Math.round(s/G.N*0.2))+'px');
  });
}
window.addEventListener('resize',()=>{layoutGame();});
function conflicts(){
  const N=G.N,K=G.K,m=G.m,bad=new Set();const H=[];for(let i=0;i<N*N;i++)if(m[i]===2)H.push(i);
  const grp=f=>{const t={};H.forEach(i=>{const k=f(i);(t[k]=t[k]||[]).push(i);});Object.values(t).forEach(a=>{if(a.length>K)a.forEach(i=>bad.add(i));});};
  grp(i=>(i/N)|0);grp(i=>i%N);grp(i=>G.reg[i]);
  for(const a of H)for(const b of H){if(a<b){const dr=Math.abs(((a/N)|0)-((b/N)|0)),dc=Math.abs(a%N-b%N);if(dr<=1&&dc<=1){bad.add(a);bad.add(b);}}}
  return {bad,count:H.length};
}
function updateAll(){
  const {bad,count}=conflicts();const show=S.set.conflict;
  for(let i=0;i<G.N*G.N;i++){
    const v=G.m[i],t=G.cells[i],an=v===2?animalAt(i):'';const key=v*10+(v===2&&show&&bad.has(i)?1:0);
    if(G.shown[i]!==key||(v===2&&t.dataset.an!==an)){
      if(v===2){t.innerHTML=aniSvg(an,'an');t.dataset.an=an;}
      else if(v===1){t.innerHTML='<svg class="x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-opacity=".5" stroke-width="3.4" stroke-linecap="round"/></svg>';t.dataset.an='';}
      else{t.innerHTML='';t.dataset.an='';}
      t.classList.toggle('bad',v===2&&show&&bad.has(i));G.shown[i]=key;
      t.parentNode.setAttribute('aria-label',`Baris ${((i/G.N)|0)+1} kolom ${i%G.N+1}${v===2?', '+ANAME[an]:v===1?', ditandai kosong':''}`);
    }
  }
  const total=G.N*G.K;$$('.cnt').forEach(e=>e.textContent=`${count} / ${total}`);
  $$('.curAn').forEach(u=>u.setAttribute('href','#a-'+heroAnimal()));
  $$('.warn').forEach(w=>w.classList.toggle('show',show&&bad.size>0));
  $('#btnUndo').disabled=!G.hist.length;$('#btnRedo').disabled=!G.fut.length;
  S.cur.m=Array.from(G.m).join('');S.cur.time=G.time;S.cur.hints=G.hints;save();
  if(count===total&&bad.size===0&&!G.won)win();
}
function setCells(changes){ // changes: [[i,to]]
  const step=[];for(const [i,to] of changes){if(G.m[i]!==to){step.push([i,G.m[i],to]);G.m[i]=to;}}
  if(step.length){G.hist.push(step);G.fut=[];if(G.hist.length>500)G.hist.shift();}
  hideHint(true);updateAll();
}
function cycle(v){return S.set.order==='x'?(v+1)%3:[2,0,1][v];}
/* pointer input: tap cycles, drag paints ✕ */
let drag=null;
const board=$('#board');
function cellFromPoint(x,y){const el=document.elementFromPoint(x,y);const c=el&&el.closest&&el.closest('.cell');return c&&board.contains(c)?+c.dataset.i:-1;}
board.addEventListener('pointerdown',e=>{if(!G||G.won)return;const i=cellFromPoint(e.clientX,e.clientY);if(i<0)return;
  drag={start:i,moved:false,painted:new Set(),startVal:G.m[i],id:e.pointerId};try{board.setPointerCapture(e.pointerId);}catch(_){}});
board.addEventListener('pointermove',e=>{if(!drag||!S.set.drag)return;const i=cellFromPoint(e.clientX,e.clientY);if(i<0||(i===drag.start&&!drag.moved))return;
  if(!drag.moved){drag.moved=true;drag.mode=drag.startVal===1?0:1;if(drag.startVal!==2)paint(drag.start);}
  paint(i);});
function paint(i){if(drag.painted.has(i))return;drag.painted.add(i);const want=drag.mode;if(G.m[i]===2)return;if(want===1&&G.m[i]!==0)return;if(want===0&&G.m[i]!==1)return;
  G.m[i]=want;drag.changes=(drag.changes||[]);drag.changes.push([i,want===1?0:1,want]);G.shown[i]=-1;updateAllLight();}
function updateAllLight(){const save0=save;updateAll();}
board.addEventListener('pointerup',e=>{if(!drag)return;const d=drag;drag=null;
  if(d.moved){if(d.changes&&d.changes.length){G.hist.push(d.changes);G.fut=[];hideHint(true);updateAll();}return;}
  const i=d.start;const to=cycle(G.m[i]);if(to===2)buzz(8);setCells([[i,to]]);});
board.addEventListener('pointercancel',()=>{drag=null;});
board.addEventListener('keydown',e=>{const c=e.target.closest('.cell');if(!c)return;const i=+c.dataset.i,N=G.N;let j=-1;
  if(e.key==='ArrowRight')j=i%N<N-1?i+1:i;else if(e.key==='ArrowLeft')j=i%N>0?i-1:i;else if(e.key==='ArrowDown')j=i+N<N*N?i+N:i;else if(e.key==='ArrowUp')j=i-N>=0?i-N:i;
  else if(e.key===' '||e.key==='Enter'){e.preventDefault();setCells([[i,cycle(G.m[i])]]);return;}
  if(j>=0){e.preventDefault();c.tabIndex=-1;const n=board.children[j];n.tabIndex=0;n.focus();}});
$('#btnUndo').onclick=()=>{const s=G.hist.pop();if(!s)return;for(const [i,f]of s)G.m[i]=f;G.fut.push(s);hideHint(true);updateAll();};
$('#btnRedo').onclick=()=>{const s=G.fut.pop();if(!s)return;for(const [i,,t]of s)G.m[i]=t;G.hist.push(s);hideHint(true);updateAll();};
$('#btnClear').onclick=async()=>{if(!G.m.some(v=>v))return;if(await ask('Hapus semua tanda?','Semua binatang dan tanda ✕ di papan ini akan dihapus. Bisa dibatalkan dengan Urungkan.','Hapus','Batal')){const ch=[];G.m.forEach((v,i)=>{if(v)ch.push([i,0]);});setCells(ch);}};
$('#btnRestart').onclick=$('#btnClear').onclick;
/* timer */
let tick=0,lastT=0;
function resumeTimer(){if(!G||G.won)return;clearInterval(tick);lastT=performance.now();tick=setInterval(()=>{if(document.hidden||screen!=='game'||G.won)return;const n=performance.now();G.time+=(n-lastT)/1000;lastT=n;showTime();if(Math.floor(G.time)%5===0){S.cur.time=G.time;save();}},500);showTime();}
function pauseTimer(){clearInterval(tick);if(G&&S.cur){S.cur.time=G.time;save(true);}}
document.addEventListener('visibilitychange',()=>{lastT=performance.now();if(document.hidden)save(true);});
function showTime(){$('#gSub').textContent=`Level ${G.L}`+(S.set.timer?` · ${fmt(G.time)}`:'');}

/* ---------- hints ---------- */
function units(){ // list of {name,cells}
  const N=G.N,u=[];
  for(let r=0;r<N;r++)u.push({kind:'baris',name:`Baris ${r+1}`,cells:[...Array(N)].map((_,c)=>r*N+c)});
  for(let c=0;c<N;c++)u.push({kind:'kolom',name:`Kolom ${c+1}`,cells:[...Array(N)].map((_,r)=>r*N+c)});
  for(let g=0;g<N;g++)u.push({kind:'kandang',name:'Kandang yang disorot',cells:G.reg.map((v,i)=>v===g?i:-1).filter(i=>i>=0)});
  return u;
}
function nbrs(i){const N=G.N,r=(i/N)|0,c=i%N,o=[];for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){if(!dr&&!dc)continue;const a=r+dr,b=c+dc;if(a>=0&&b>=0&&a<N&&b<N)o.push(a*N+b);}return o;}
function findHint(){
  const N=G.N,K=G.K,m=G.m,w=S.animal==='mix'?'binatang':ANAME[S.animal].toLowerCase();
  for(let i=0;i<N*N;i++)if(m[i]===2&&!G.sol.has(i))return{key:'w'+i,cells:[i],text:`${cap(w)} di kotak ini keliru. Coba hapus dulu, lalu periksa lagi baris, kolom, dan kandangnya.`,apply:[[i,0]]};
  for(let i=0;i<N*N;i++)if(m[i]===1&&G.sol.has(i))return{key:'x'+i,cells:[i],text:`Tanda ✕ di kotak ini terlalu cepat. Kotak ini masih bisa diisi, jadi hapus dulu tandanya.`,apply:[[i,0]]};
  const U=units();
  // A: di sekitar binatang pasti kosong
  for(let i=0;i<N*N;i++)if(m[i]===2){const e=nbrs(i).filter(j=>m[j]===0);if(e.length)return{key:'a'+i,cells:e,cells2:[i],text:`Kotak di sekeliling ${w} ini pasti kosong, karena binatang tidak boleh bersentuhan, termasuk secara diagonal.`,apply:e.map(j=>[j,1])};}
  // B: unit sudah penuh
  for(const u of U){const placed=u.cells.filter(i=>m[i]===2).length,e=u.cells.filter(i=>m[i]===0);if(placed>=K&&e.length)return{key:'b'+u.name+u.cells[0],cells:e,cells2:u.cells,text:`${u.name} sudah berisi ${K} ${w}, jadi sisa kotaknya pasti kosong.`,apply:e.map(j=>[j,1])};}
  // C: sisa kotak pas dengan kebutuhan
  for(const u of U){const placed=u.cells.filter(i=>m[i]===2).length,need=K-placed,e=u.cells.filter(i=>m[i]===0);
    if(need>0&&e.length===need&&e.every(a=>e.every(b=>a===b||!nbrs(a).includes(b))))return{key:'c'+u.name+u.cells[0],cells:e,cells2:u.cells,text:`${u.name} masih butuh ${need} ${w} dan hanya punya ${need} kotak tersisa, jadi kotak ${need>1?'-kotak ':''}ini pasti berisi ${w}.`,apply:e.map(j=>[j,2])};}
  // D: kandang terkunci di satu/dua baris atau kolom
  const regs=U.filter(u=>u.kind==='kandang');
  for(const lineKind of ['baris','kolom']){
    const lineOf=i=>lineKind==='baris'?(i/N)|0:i%N;const lines=U.filter(u=>u.kind===lineKind);
    const info=regs.map(u=>{const placed=u.cells.filter(i=>m[i]===2).length,e=u.cells.filter(i=>m[i]===0);return{u,need:K-placed,e,ls:new Set(e.map(lineOf))};}).filter(x=>x.need>0);
    const combos=[];info.forEach(a=>combos.push([a]));for(let x=0;x<info.length;x++)for(let y=x+1;y<info.length;y++)combos.push([info[x],info[y]]);
    for(const cb of combos){const ls=new Set();cb.forEach(x=>x.ls.forEach(l=>ls.add(l)));if(ls.size!==cb.length)continue;
      const needR=cb.reduce((s,x)=>s+x.need,0);const lineNeed=[...ls].reduce((s,l)=>s+(K-lines[l].cells.filter(i=>m[i]===2).length),0);
      if(needR!==lineNeed)continue;const inR=new Set(cb.flatMap(x=>x.u.cells));
      const e=[...ls].flatMap(l=>lines[l].cells).filter(i=>m[i]===0&&!inR.has(i));
      if(e.length){const lnames=[...ls].sort((a,b)=>a-b).map(l=>l+1).join(' dan ');const k2=cb.length>1?'Dua kandang yang disorot':'Kandang yang disorot';
        return{key:'d'+lineKind+[...ls].join(),cells:e,cells2:[...inR],text:`${k2} hanya bisa diisi di ${lineKind} ${lnames}. Jatah ${lineKind} itu jadi habis untuk ${cb.length>1?'kedua kandang tersebut':'kandang tersebut'}, jadi kotak lain di ${lineKind} ${lnames} pasti kosong.`,apply:e.map(j=>[j,1])};}}
    // kebalikannya: baris/kolom terkunci di satu kandang
    for(const ln of lines){const placed=ln.cells.filter(i=>m[i]===2).length,need=K-placed,e=ln.cells.filter(i=>m[i]===0);if(need<=0||!e.length)continue;
      const rs=new Set(e.map(i=>G.reg[i]));if(rs.size!==1)continue;const g=[...rs][0];const ru=regs[g];const rneed=K-ru.cells.filter(i=>m[i]===2).length;if(rneed!==need)continue;
      const ee=ru.cells.filter(i=>m[i]===0&&!ln.cells.includes(i));if(ee.length)return{key:'e'+ln.name,cells:ee,cells2:ln.cells,text:`Semua kotak tersisa di ${ln.name.toLowerCase()} ada di satu kandang. Jadi kandang itu pasti memakai jatahnya di ${ln.name.toLowerCase()}, dan kotak kandang yang lain pasti kosong.`,apply:ee.map(j=>[j,1])};}
  }
  // E: kalau diisi di sini, ada bagian yang kehabisan tempat
  for(let i=0;i<N*N;i++){if(m[i]!==0)continue;const mm=Uint8Array.from(m);mm[i]=2;nbrs(i).forEach(j=>{if(mm[j]===0)mm[j]=1;});
    for(const u of U){const placed=u.cells.filter(j=>mm[j]===2).length,e=u.cells.filter(j=>mm[j]===0).length;
      if(placed>K||(u.cells.includes(i)&&placed===K?false:false)||placed+e<K)return{key:'f'+i,cells:[i],cells2:u.cells,text:`Kalau ${w} ditaruh di kotak ini, ${u.name.toLowerCase()} tidak punya cukup tempat lagi untuk ${K} ${w}. Jadi kotak ini pasti kosong.`,apply:[[i,1]]};}}
  // F: buka satu kotak dari solusi
  for(const i of G.sol)if(m[i]!==2)return{key:'s'+i,cells:[i],text:`Langkah ini cukup sulit untuk dijelaskan. Petunjuk terakhir: kotak ini pasti berisi ${w}.`,apply:[[i,2]]};
  return null;
}
const cap=s=>s[0].toUpperCase()+s.slice(1);
let curHint=null;
function clearHl(){G&&G.cells&&G.cells.forEach(t=>t.classList.remove('hl','hl2'));}
function hideHint(keepCount){$('#hintcard').classList.remove('on');clearHl();curHint=null;}
$('#btnHint').onclick=()=>{
  if(!G||G.won)return;const h=findHint();if(!h)return;
  if(G.lastHintKey!==h.key){G.hints++;G.lastHintKey=h.key;S.cur.hints=G.hints;save();}
  clearHl();(h.cells2||[]).forEach(i=>G.cells[i].classList.add('hl2'));h.cells.forEach(i=>{G.cells[i].classList.remove('hl2');G.cells[i].classList.add('hl');});
  curHint=h;$('#hintText').textContent=h.text;const hc=$('#hintcard');
  const land=$('#s-game').classList.contains('land');
  if(!land){const avg=h.cells.reduce((a,i)=>a+((i/G.N)|0),0)/h.cells.length;hc.classList.toggle('topside',avg>=G.N/2);}
  hc.classList.add('on');
};
$('#hintClose').onclick=()=>hideHint();
$('#hintApply').onclick=()=>{if(curHint){const a=curHint.apply;G.lastHintKey=null;setCells(a);}};

/* ---------- win ---------- */
function win(){
  G.won=true;pauseTimer();buzz([20,40,20]);
  const P=S.prog[G.d];const t=Math.round(G.time);P.solved++;P.total+=t;P.hints+=G.hints;P.best=P.best?Math.min(P.best,t):t;
  if(G.L>=P.level)P.level=G.L+1;
  const stars=G.hints===0?3:G.hints<=2?2:1;
  S.cur=null;save(true);
  const a=heroAnimal(),o=AORDER.filter(x=>x!==a);
  $('#winAni').innerHTML=aniSvg(S.animal==='mix'?'kelinci':o[2],'').replace('<svg','<svg width="64" height="64"')+aniSvg(a).replace('<svg','<svg width="118" height="118"')+aniSvg(S.animal==='mix'?'koala':o[5]).replace('<svg','<svg width="64" height="64"');
  $('#winStars').innerHTML=[0,1,2].map(i=>`<svg viewBox="0 0 24 24" class="${i<stars?'on':''}" style="animation-delay:${.15+i*.15}s"><path d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8z" fill="${i<stars?'#ffc83d':'rgba(0,0,0,.12)'}" stroke="${i<stars?'#c98a1e':'none'}" stroke-width="1.2" stroke-linejoin="round"/></svg>`).join('');
  $('#wTime').textContent=fmt(t);$('#wHint').textContent=G.hints;$('#wBest').textContent=fmt(P.best);
  $('#winP').textContent=S.animal==='mix'?'Semua binatang sudah dapat kandang.':`Semua ${ANAME[a].toLowerCase()} sudah dapat kandang.`;
  setTimeout(()=>{$('#win').classList.add('on');confetti();},450);
}
function closeWin(){$('#win').classList.remove('on');}
$('#winNext').onclick=()=>{closeWin();startLevel(G.d,S.prog[G.d].level);};
$('#winHome').onclick=()=>{closeWin();go('home');};
function confetti(){
  if(reduced())return;const cv=$('#confetti'),ctx=cv.getContext('2d');const dpr=Math.min(2,devicePixelRatio||1);
  cv.width=innerWidth*dpr;cv.height=innerHeight*dpr;ctx.scale(dpr,dpr);
  const t=themeById(S.theme),cols=t.party,sh=t.shape;
  const P=[...Array(140)].map(()=>({x:Math.random()*innerWidth,y:-20-Math.random()*innerHeight*.5,vx:(Math.random()-.5)*2.4,vy:2+Math.random()*3,r:Math.random()*6.28,vr:(Math.random()-.5)*.2,s:7+Math.random()*7,c:cols[Math.floor(Math.random()*cols.length)]}));
  const t0=performance.now();
  (function frame(n){const el=n-t0;ctx.clearRect(0,0,innerWidth,innerHeight);
    for(const p of P){p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;p.vy+=.03;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.r);ctx.fillStyle=p.c;ctx.globalAlpha=Math.max(0,1-el/3200);
      const s=p.s;ctx.beginPath();
      if(sh==='circle'){ctx.arc(0,0,s/2,0,7);}
      else if(sh==='heart'){ctx.moveTo(0,s*.3);ctx.bezierCurveTo(-s*.9,-s*.3,-s*.3,-s*.9,0,-s*.35);ctx.bezierCurveTo(s*.3,-s*.9,s*.9,-s*.3,0,s*.3);}
      else if(sh==='star'){for(let k=0;k<10;k++){const rr=k%2?s*.25:s*.6,a=k*Math.PI/5;ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}}
      else if(sh==='snow'){ctx.arc(0,0,s/2.4,0,7);}
      else if(sh==='petal'||sh==='leaf'){ctx.ellipse(0,0,s*.3,s*.6,0,0,7);}
      else ctx.rect(-s/2,-s/4,s,s/2);
      ctx.fill();ctx.restore();}
    if(el<3300)requestAnimationFrame(frame);else ctx.clearRect(0,0,innerWidth,innerHeight);})(t0);
}

/* ---------- animals picker ---------- */
let pickA=null;
function renderAnimals(){
  pickA=S.animal;
  const cards=ANIMALS.map(([k,n])=>`<button class="pcard" data-a="${k}" aria-label="${n}"><span class="cur">Dipakai</span><span class="ck"><svg class="ico" style="width:16px;height:16px" viewBox="0 0 24 24"><path d="M5 12l5 5L20 7"/></svg></span>${aniSvg(k,'av')}<span class="nm">${n}</span></button>`).join('')+
   `<button class="pcard" data-a="mix" aria-label="Campur"><span class="cur">Dipakai</span><span class="ck"><svg class="ico" style="width:16px;height:16px" viewBox="0 0 24 24"><path d="M5 12l5 5L20 7"/></svg></span><span class="mix">${aniSvg('kucing').replace('<svg','<svg style="left:0;top:0"')}${aniSvg('penguin').replace('<svg','<svg style="right:0;top:8px"')}${aniSvg('panda').replace('<svg','<svg style="left:16px;bottom:0"')}</span><span class="nm">Campur</span></button>`;
  $('#animalGrid').innerHTML=cards;syncAnimals();
}
function syncAnimals(){$$('#animalGrid .pcard').forEach(c=>{c.classList.toggle('sel',c.dataset.a===pickA);c.classList.toggle('now',c.dataset.a===S.animal);});
  const same=pickA===S.animal;$('#animalOk').disabled=same;$('#animalOkTxt').textContent=same?'Sedang dipakai':`Pakai ${pickA==='mix'?'Campur':ANAME[pickA]}`;}
$('#animalGrid').addEventListener('click',e=>{const c=e.target.closest('.pcard');if(!c)return;pickA=c.dataset.a;syncAnimals();});
$('#animalOk').onclick=()=>{S.animal=pickA;save(true);syncAnimals();if(G&&S.cur){G.shown.fill(-1);}go('home');};

/* ---------- theme picker ---------- */
let pickT=null;
function renderThemes(){
  pickT=S.theme;
  $('#themeGrid').innerHTML=THEMES.map(t=>{const rc=regionColors(t);
    return `<button class="pcard" data-t="${t.id}" aria-label="${t.name}" style="background:linear-gradient(180deg,${t.bg[0]},${t.bg[1]});color:${t.ink};box-shadow:0 4px 0 ${t.edge}"><span class="cur">Dipakai</span><span class="ck"><svg class="ico" style="width:16px;height:16px" viewBox="0 0 24 24"><path d="M5 12l5 5L20 7"/></svg></span><span class="tprev" style="background:linear-gradient(160deg,${t.frame[0]},${t.frame[1]})">${[0,1,2,3,4,5,6,7,8].map(i=>`<i style="background:linear-gradient(180deg,${rc[i][0]},${rc[i][1]})"></i>`).join('')}</span><span class="nm">${t.name}</span></button>`;}).join('');
  syncThemes();
}
function syncThemes(){$$('#themeGrid .pcard').forEach(c=>{c.classList.toggle('sel',c.dataset.t===pickT);c.classList.toggle('now',c.dataset.t===S.theme);});
  const same=pickT===S.theme;$('#themeOk').disabled=same;$('#themeOkTxt').textContent=same?'Sedang dipakai':`Pakai ${themeById(pickT).name}`;}
$('#themeGrid').addEventListener('click',e=>{const c=e.target.closest('.pcard');if(!c)return;pickT=c.dataset.t;applyTheme(pickT);syncThemes();});
$('#themeOk').onclick=()=>{S.theme=pickT;save(true);syncThemes();if(G&&S.cur)buildBoard();go('home');};
function revertThemePreview(){if(pickT!==S.theme)applyTheme(S.theme);}

/* ---------- settings / stats / help ---------- */
function renderSettings(){
  const s=S.set;const tg=(k,t,d)=>`<div class="item"><div><div class="t">${t}</div><div class="d">${d}</div></div><button class="tg ${s[k]?'on':''}" data-tg="${k}" role="switch" aria-checked="${!!s[k]}" aria-label="${t}"></button></div>`;
  $('#setList').innerHTML=
   `<div class="item"><div><div class="t">Urutan ketukan</div><div class="d">Apa yang muncul di ketukan pertama</div></div><div class="seg"><button data-ord="x" class="${s.order==='x'?'on':''}">✕ dulu</button><button data-ord="a" class="${s.order==='a'?'on':''}">Binatang dulu</button></div></div>`+
   tg('drag','Seret untuk ✕','Geser jari di papan untuk menandai banyak kotak kosong')+
   tg('conflict','Tandai pelanggaran','Binatang yang melanggar aturan berwarna merah')+
   tg('timer','Tampilkan waktu','Waktu tetap dihitung untuk statistik')+
   tg('vibrate','Getar','Getaran halus saat menaruh binatang dan menang')+
   `<div class="item" style="flex-direction:column;align-items:stretch"><div class="t">Catatan tombol kembali</div><div class="d" style="white-space:pre-wrap;word-break:break-word;font-family:monospace;font-size:11px;max-height:140px;overflow:auto">${(()=>{try{return (JSON.parse(localStorage.getItem(BLOG)||'[]')).slice(-12).join('\n')||'Belum ada';}catch(e){return '-';}})().replace(/</g,'&lt;')}</div></div>`+
   `<div class="item"><div><div class="t">Hapus semua progres</div><div class="d">Level, statistik, dan permainan yang tersimpan</div></div><button class="sbtn" id="btnReset">Hapus</button></div>`;
  $('#ver').textContent=`Kandang Dua · versi ${APP_VERSION} (${APP_DATE})`;
}
$('#setList').addEventListener('click',async e=>{
  const t=e.target.closest('[data-tg]');if(t){S.set[t.dataset.tg]=!S.set[t.dataset.tg];save();t.classList.toggle('on');t.setAttribute('aria-checked',S.set[t.dataset.tg]);return;}
  const o=e.target.closest('[data-ord]');if(o){S.set.order=o.dataset.ord;save();$$('[data-ord]').forEach(b=>b.classList.toggle('on',b===o));return;}
  if(e.target.id==='btnReset'&&await ask('Hapus semua progres?','Level, statistik, dan permainan yang sedang berjalan akan hilang. Binatang dan tema tetap.','Hapus','Batal')){
    const keep={animal:S.animal,theme:S.theme,set:S.set};S=Object.assign(defState(),keep);G=null;save(true);renderSettings();}
});
function renderStats(){
  $('#statList').innerHTML=DKEYS.map(k=>{const d=DIFFS[k],p=S.prog[k];
    return `<div class="item" style="flex-direction:column;align-items:stretch"><div style="display:flex;justify-content:space-between;align-items:center"><div class="t disp" style="font-size:19px">${d.name}</div><div class="d">${d.n}×${d.n} · ${d.k} per baris</div></div><div class="stat"><div><b>${p.solved}</b><span>Selesai</span></div><div><b>${p.best?fmt(p.best):'–'}</b><span>Rekor</span></div><div><b>${p.solved?fmt(p.total/p.solved):'–'}</b><span>Rata-rata</span></div></div></div>`;}).join('');
}
function renderHelp(){
  const a=heroAnimal(),w=S.animal==='mix'?'binatang':ANAME[a].toLowerCase();
  $('#helpList').innerHTML=[
   ['Tujuan',`Taruh ${w} di papan sampai setiap baris, setiap kolom, dan setiap kandang (area warna) punya jumlah yang pas: 1 di level Mudah dan Sedang, 2 di level Sulit dan Ahli.`],
   ['Jangan bersentuhan',`Dua ${w} tidak boleh bersebelahan, termasuk secara diagonal. Kotak di sekelilingnya pasti kosong.`],
   ['Cara menaruh',`Ketuk kotak untuk berganti: kosong → ✕ → ${w} → kosong. Urutannya bisa diubah di Pengaturan. Geser jari untuk menandai banyak ✕ sekaligus.`],
   ['Tanpa nyawa','Tidak ada hukuman kalau salah. Binatang yang melanggar aturan akan berwarna merah supaya mudah dilihat.'],
   ['Petunjuk','Petunjuk menyorot kotak dan menjelaskan alasannya. Menekan Petunjuk berulang untuk langkah yang sama tidak dihitung dua kali.'],
   ['Level','Setiap level dibuat otomatis dan dijamin hanya punya satu jawaban, jadi semuanya bisa diselesaikan dengan logika.']
  ].map(([t,p],i)=>`<div class="item" style="align-items:flex-start;justify-content:flex-start">${aniSvg(S.animal==='mix'?AORDER[i]:a).replace('<svg','<svg width="46" height="46" style="flex-shrink:0;overflow:visible"')}<div><h3>${t}</h3><p>${p}</p></div></div>`).join('');
}

/* ---------- PWA ---------- */
let pendingReload=false;
if('serviceWorker' in navigator&&location.protocol!=='file:'){
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{setInterval(()=>reg.update().catch(()=>{}),60*60*1000);}).catch(()=>{});
  let had=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had){had=true;return;}if(screen==='home'&&!$('#dlg').classList.contains('on'))location.reload();else pendingReload=true;});
}

/* ---------- boot ---------- */
applyTheme(S.theme);
go('home',{noAnim:true});
armBack(false);
setTimeout(()=>{const d=S.lastDiff;genPuzzle(d,S.prog[d].level);},600);
