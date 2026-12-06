/* Сайт Ательесі — ойын логикасы */
(function(){
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const DAY=864e5;
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const yesterday=()=>{const d=new Date(Date.now()-DAY);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};

/* ================= КҮЙ ================= */
const KEY='atelier-v1';
const DEF={v:2,name:'',group:'',xp:0,lv:{},lt:{},ls:{},bug:{},qz:{best:0,runs:0},ex:{best:0,runs:0,last:null},mis:{},mas:0,st:{},ach:{},daily:{last:'',streak:0,best:0,n:0},days:[],port:[],sb:'',mute:false,theme:'night',mode:'pick'};
let S;
try{S=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){S={}}
if(S&&!S.v&&S.lv){ /* 1-нұсқадан көшіру */
  const OLD=['Құжат құрылымы','Тақырып пен абзац','Тізімдер','Сілтеме және қою мәтін','Кесте','Тіркелу формасы','Мультимедиа','Мәтін стилі','Класс және ID','Блок моделі','Позициялау','Визитка беті'];
  const lv={};Object.entries(S.lv).forEach(([k,v])=>{const L=LEVELS.find(l=>l.t===OLD[k-1]);if(L)lv[L.id]=v});S.lv=lv;
}
S=Object.assign(JSON.parse(JSON.stringify(DEF)),S||{});S.v=2;
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}

const RANKS=[[0,'Шәкірт'],[80,'Тігінші'],[220,'Пішуші'],[450,'Шебер'],[800,'Ұста'],[1300,'Бас ұста']];
const THEMES=[['night','Түнгі',0],['ocean','Мұхит',220],['amber','Кәріптас',450],['sun','Күн',800],['oyu','Ою',1300]];
const rankIdx=()=>{let r=0;RANKS.forEach((x,i)=>{if(S.xp>=x[0])r=i});return r};
const rankName=()=>RANKS[rankIdx()][1];
const totalStars=()=>Object.values(S.lv).reduce((a,b)=>a+b,0)+Object.values(S.bug).reduce((a,b)=>a+b,0);

/* ================= ДЫБЫС, ХАБАР ================= */
let AC=null;
function tone(seq){
  if(S.mute)return;
  try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const t0=AC.currentTime;
    seq.forEach(([f,d,st,type])=>{const o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t0+st);g.gain.exponentialRampToValueAtTime(.18,t0+st+.02);g.gain.exponentialRampToValueAtTime(.0001,t0+st+d);o.connect(g).connect(AC.destination);o.start(t0+st);o.stop(t0+st+d+.05)})}catch(e){}
}
const SND={ok:()=>tone([[660,.12,0],[990,.18,.1]]),bad:()=>tone([[180,.22,0,'square']]),win:()=>tone([[523,.15,0],[659,.15,.12],[784,.15,.24],[1046,.35,.36]]),tap:()=>tone([[880,.05,0,'triangle']])};
function toast(t,cls){const e=$('#toast');e.textContent=t;e.className='toast on '+(cls||'');clearTimeout(toast.t);toast.t=setTimeout(()=>e.className='toast',2600)}
function confetti(){
  const c=document.createElement('div');c.className='confetti';const col=['#FFB547','#5FE3BF','#FF6B57','#9C8CFF','#E3F3F0'];
  for(let i=0;i<60;i++){const s=document.createElement('i');s.style.left=Math.random()*100+'%';s.style.background=col[i%5];s.style.animationDelay=Math.random()*.5+'s';s.style.transform='rotate('+Math.random()*360+'deg)';c.appendChild(s)}
  document.body.appendChild(c);setTimeout(()=>c.remove(),2400);
}
function modal(html,cb){
  $('#mcard').innerHTML=html;$('#modal').classList.add('on');
  $$('#mcard [data-m]').forEach(b=>b.onclick=()=>{const v=b.dataset.m;const inp=$('#mcard input');const val=inp?inp.value:null;$('#modal').classList.remove('on');cb&&cb(v,val)});
  const f=$('#mcard input')||$('#mcard .btn.primary');f&&setTimeout(()=>f.focus(),60);
}
function starsHTML(n){return '<span class="stars">'+[0,1,2].map(i=>i<n?'★':'<span class="off">★</span>').join('')+'</span>'}
function setFrame(sel,code,raw,tries){
  const f=typeof sel==='string'?$(sel):sel;if(!f)return;
  const html=ATC.doc(code,raw),tok=(f._tok=(f._tok||0)+1);tries=tries||0;
  f.onload=()=>{if(f._tok!==tok)return;let ok=false;try{const d=f.contentDocument;ok=!d||(d.documentElement&&d.URL!=='about:blank')}catch(e){ok=true}if(!ok&&tries<3)setTimeout(()=>setFrame(f,code,raw,tries+1),120)};
  f.removeAttribute('srcdoc');f.srcdoc=html;
  setTimeout(()=>{if(f._tok!==tok)return;let bad=false;try{const d=f.contentDocument;bad=!!d&&(d.URL==='about:blank'||!d.body)}catch(e){}if(bad&&tries<3)setFrame(f,code,raw,tries+1)},1500);
}

/* ================= XP, СТАТИСТИКА, ҚАТЕЛЕР ================= */
function addXp(n){
  const r0=rankIdx();S.xp+=n;
  const d=today();if(!S.days.includes(d)){S.days.push(d);if(S.days.length>90)S.days.shift()}
  save();header();
  if(rankIdx()>r0){toast('Жаңа дәреже: '+rankName()+'!','ach');SND.win();const th=THEMES.find(t=>t[2]===RANKS[rankIdx()][0]);if(th)setTimeout(()=>toast('Жаңа редактор тақырыбы ашылды: '+th[1],'ach'),2700)}
  checkAch();
}
function stat(topic,ok){const a=S.st[topic]||(S.st[topic]=[0,0]);a[1]++;if(ok)a[0]++}
function misAdd(key){S.mis[key]={b:0,d:Date.now()+DAY};save()}
function misHit(key,force){
  const m=S.mis[key];if(!m)return false;
  if(!force&&m.d>Date.now())return false;
  m.b++;if(m.b>=3){delete S.mis[key];S.mas++;toast('Меңгерілді! Қателер дәптерінен шықты.','ach')}else m.d=Date.now()+[1,3,7][m.b]*DAY;
  save();return true;
}
const misDue=()=>Object.entries(S.mis).filter(([k,m])=>m.d<=Date.now());

/* ================= ЖЕТІСТІКТЕР ================= */
const ACH=[
 ['first','✂️','Алғашқы тігіс','Бірінші тапсырысты орында',()=>Object.keys(S.lv).length>=1],
 ['t1','🧵','Жаңадан шебер','«Жаңадан» деңгейінің бәрін орында',()=>tierDone(1)],
 ['t2','🪡','Тігінші','«Тігінші» деңгейінің бәрін орында',()=>tierDone(2)],
 ['t3','👑','Шебер','«Шебер» деңгейінің бәрін орында',()=>tierDone(3)],
 ['perfect','🌟','Мінсіз ателье','Барлық 36 тапсырысты ★★★ орында',()=>LEVELS.every(l=>S.lv[l.id]===3)],
 ['bug1','🐞','Баг аңшысы','Бірінші багты жой',()=>Object.keys(S.bug).length>=1],
 ['bugall','🕷️','Тазалаушы','Барлық 25 багты жой',()=>Object.keys(S.bug).length>=BUGS.length],
 ['quiz','🎯','Мерген','Сынақта 15/15 жина',()=>S.qz.best>=15],
 ['exam','🎓','ҰБТ-ға дайын','Емтиханда 20/25 немесе одан көп жина',()=>S.ex.best>=20],
 ['typer','⌨️','Жылдам саусақ','«Жазу» режимінде 10 тапсырысты орында',()=>Object.keys(S.lt).length>=10],
 ['scratch','🏗️','Нөлден тұрғызушы','«Нөлден» режимінде 5 тапсырысты 85%-дан жоғары орында',()=>Object.values(S.ls).filter(p=>p>=85).length>=5],
 ['streak3','🔥','Үш күн қатар','Күнделікті тапсырысты 3 күн қатар орында',()=>S.daily.best>=3],
 ['streak7','☄️','Апталық серия','Күнделікті тапсырысты 7 күн қатар орында',()=>S.daily.best>=7],
 ['mis10','📒','Қатеден сабақ','Қателер дәптерінен 10 элементті меңгер',()=>S.mas>=10],
 ['port3','🖼️','Портфолио','Портфолиоға 3 жұмыс сақта',()=>S.port.length>=3],
 ['xp1000','💎','Мың XP','1000 XP жина',()=>S.xp>=1000]
];
function tierDone(t){return LEVELS.filter(l=>l.tier===t).every(l=>S.lv[l.id])}
function checkAch(){
  let n=0;
  ACH.forEach(a=>{if(!S.ach[a[0]]&&a[4]()){S.ach[a[0]]=today();n++;setTimeout(()=>{toast(a[1]+' Жетістік: '+a[2],'ach');SND.win()},400+n*1500)}});
  if(n){save();header()}
}

/* ================= ТОП ЖӘНЕ НАВИГАЦИЯ ================= */
function header(){
  $('#stRank').innerHTML='🏅 <b>'+rankName()+'</b>';
  $('#stXp').innerHTML='<b>'+S.xp+'</b> XP';
  $('#stStars').innerHTML='★ <b>'+totalStars()+'</b>';
  $('#stStreak').innerHTML='🔥 <b>'+(S.daily.last===today()||S.daily.last===yesterday()?S.daily.streak:0)+'</b>';
  $('#sndBtn').textContent=S.mute?'🔇':'🔊';
  $('#mLv').textContent=Object.keys(S.lv).length+' / '+LEVELS.length+' · '+(S.mode==='pick'?'таңдау':S.mode==='type'?'жазу':'нөлден');
  $('#mBug').textContent=Object.keys(S.bug).length+' / '+BUGS.length;
  $('#mQz').textContent=S.qz.runs?'үздік '+S.qz.best+'/15':QUESTIONS.length+' сұрақ';
  $('#mEx').textContent=S.ex.runs?'үздік '+S.ex.best+'/25':'25 сұрақ · 25 мин';
  const due=misDue().length,all=Object.keys(S.mis).length;
  $('#mMis').textContent=all?all+' элемент':'бос';
  $('#misBadge').textContent=due;$('#misBadge').classList.toggle('hidden',!due);
  $('#mAch').textContent=Object.keys(S.ach).length+' / '+ACH.length;
  $('#mPort').textContent=S.port.length+' жұмыс';
  $('#mCx').textContent=CODEX.length+' жазба';
  document.body.className=document.body.className.replace(/\bth-\w+/g,'').trim()+(S.theme!=='night'?' th-'+S.theme:'');
  renderDaily();
}
let cur='home';
function go(id,arg){
  if(cur==='exam'&&EX&&!EX.done&&id!=='exam'){modal('<h3>Емтиханды тоқтату?</h3><p>Жауаптар сақталмайды.</p><div class="acts"><button class="btn" data-m="no">Жалғастыру</button><button class="btn primary" data-m="yes">Тоқтату</button></div>',v=>{if(v==='yes'){clearInterval(EX.t);EX=null;go(id,arg)}});return}
  if(id==='home'&&lesson){lesson=false;document.body.classList.remove('lesson');clearInterval(lsT)}
  cur=id;
  $$('.screen').forEach(s=>s.classList.toggle('on',s.id===id));
  closePop();window.scrollTo(0,0);
  ({levels:renderLevels,bugs:renderBugs,quiz:()=>startQuiz(arg),exam:startExam,mistakes:renderMis,stats:renderStats,ach:renderAch,portfolio:renderPort,sandbox:initSandbox,codex:()=>renderCodex(arg),profile:renderProfile}[id]||(()=>{}))();
  header();
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b){e.preventDefault();SND.tap();go(b.dataset.go)}});
$('#sndBtn').onclick=()=>{S.mute=!S.mute;save();header();SND.tap()};

/* ================= КҮНДЕЛІКТІ ТАПСЫРЫС ================= */
function dailyId(){const d=today();let h=0;for(const c of d)h=(h*31+c.charCodeAt(0))>>>0;return LEVELS[h%LEVELS.length].id}
function renderDaily(){
  const L=LEVELS.find(l=>l.id===dailyId()),done=S.daily.last===today();
  $('#daily').innerHTML=`<span class="ic">${done?'✓':'☀'}</span><div><b>Күн тапсырысы: № ${L.id} ${esc(L.t)}</b><small>${done?'Бүгін орындалды! Ертең жаңасы келеді. Серия: '+S.daily.streak+' күн':'«Жазу» немесе «Нөлден» режимінде орында — +30 XP және серия 🔥'}</small></div>${done?'':'<button class="btn primary sm" id="dailyGo">Бастау</button>'}`;
  const b=$('#dailyGo');if(b)b.onclick=()=>{if(S.mode==='pick'){S.mode='type';save()}openLevel(L.id)};
}
function dailyDone(id){
  if(id!==dailyId()||S.daily.last===today())return;
  S.daily.streak=S.daily.last===yesterday()?S.daily.streak+1:1;S.daily.last=today();S.daily.n++;S.daily.best=Math.max(S.daily.best,S.daily.streak);
  save();setTimeout(()=>toast('☀ Күн тапсырысы орындалды! +30 XP · серия '+S.daily.streak,'ach'),1200);addXp(30);
}

/* ================= ТАПСЫРЫСТАР ТІЗІМІ ================= */
const MODES=[['pick','Таңдау'],['type','Жазу'],['scratch','Нөлден']];
function segHTML(){return MODES.map(m=>`<button data-mode="${m[0]}" class="${S.mode===m[0]?'on':''}">${m[1]}</button>`).join('')}
function bindSeg(host,cb){host.innerHTML=segHTML();host.querySelectorAll('button').forEach(b=>b.onclick=()=>{S.mode=b.dataset.mode;save();SND.tap();cb()})}
function renderLevels(){
  $('#lvH').textContent=lesson?'Сабақ: тапсырма таңда':'Тапсырыстар';
  bindSeg($('#lvMode'),renderLevels);$('#lvMode').classList.toggle('hidden',lesson);
  const dId=dailyId();
  $('#lvList').innerHTML=[1,2,3].map(t=>{
    const ls=LEVELS.filter(l=>l.tier===t),dn=ls.filter(l=>S.lv[l.id]).length;
    return `<div class="tier"><div class="tier-h"><h3>${t}. ${TIERS[t]}</h3><div class="prog"><i style="width:${dn/ls.length*100}%"></i></div><span class="chip"><b>${dn}</b> / ${ls.length}</span></div><div class="grid">`+
    ls.map(l=>{const s=S.lv[l.id]||0;return `<button class="lc ${s?'done':''} ${l.id===dId?'today':''}" data-lv="${l.id}"><span class="n">№ ${String(l.id).padStart(2,'0')}${l.id===dId?' · ☀ бүгін':''}</span><b>${esc(l.t)}</b><span class="tag">${esc(l.tag)}</span><span class="foot">${starsHTML(s)}<span class="marks"><span class="${S.lt[l.id]?'on':''}" title="Жазу режимі">Ж</span><span class="${S.ls[l.id]>=70?'on':''}" title="Нөлден режимі">${S.ls[l.id]?S.ls[l.id]+'%':'Н'}</span></span></span></button>`}).join('')+'</div></div>'}).join('');
  $$('#lvList [data-lv]').forEach(b=>b.onclick=()=>{SND.tap();openLevel(+b.dataset.lv)});
}

/* ================= ТАПСЫРЫС ================= */
let L=null,val={},att=0,hints=0,opts={},sed=null,drafts={},lesson=false,lsT=null,lsStart=0,revealed=new Set(),busy=false;
const keysOf=l=>Object.keys(l.slots);
function fill(l,v){return l.code.replace(/⟦(\d+)⟧/g,(m,k)=>v[k]!=null&&v[k]!==''?v[k]:l.slots[k].d)}
const goalOf=l=>fill(l,Object.fromEntries(keysOf(l).map(k=>[k,l.slots[k].a])));
function caseSens(s){return s.o.some(o=>o.toLowerCase()===s.a.toLowerCase())}
function okSlot(s,v){
  if(v==null)return false;
  if(/^\s+$/.test(s.a))return /^\s+$/.test(v);
  const n=x=>x.trim().replace(/\s+/g,' ');const cs=caseSens(s);
  return [s.a].concat(s.alt||[]).some(a=>cs?n(a)===n(v):n(a).toLowerCase()===n(v).toLowerCase());
}
function openLevel(id){
  L=LEVELS.find(x=>x.id===id);val={};att=0;hints=0;opts={};revealed=new Set();busy=false;
  keysOf(L).forEach(k=>{const s=L.slots[k];opts[k]=shuf([s.a].concat(s.o))});
  cur='play';$$('.screen').forEach(s=>s.classList.toggle('on',s.id==='play'));window.scrollTo(0,0);
  $('#plTitle').textContent='№ '+L.id+'. '+L.t;$('#plTier').textContent=TIERS[L.tier];$('#plTag').textContent=L.tag;
  $('#plBrief').textContent=' '+L.brief;$('#plThT').textContent=L.t;$('#plTh').textContent=L.th;
  $('#plTheory').open=!S.lv[L.id];
  $('#plMsg').innerHTML='';$('#plMsg').className='msg';$('#plPct').textContent='';
  setFrame('#plGoal',goalOf(L),L.raw);
  setTab('code');
  if(lesson){lsStart=Date.now();clearInterval(lsT);lsT=setInterval(()=>{const s=(Date.now()-lsStart)/1000|0;$('#lsTimer').textContent=String(s/60|0).padStart(2,'0')+':'+String(s%60).padStart(2,'0')},500)}
  bindSeg($('#plMode'),()=>openLevel(L.id));
  renderPlay();header();
}
function mode(){return lesson?'pick':S.mode}
function renderPlay(){
  const m=mode();
  $('#plCode').classList.toggle('hidden',m==='scratch');$('#plEdWrap').classList.toggle('hidden',m!=='scratch');
  $('#plHint').classList.toggle('hidden',m==='scratch');
  $('#plHow').textContent=m==='pick'?'— бос орынды басып, нұсқаны таңда':m==='type'?'— бос орынға өзің жаз, Enter — тексеру':'— макетке қарап, бүкіл кодты өзің жаз (Ctrl+Enter — тексеру)';
  if(m==='scratch'){
    sed=ED.makeEditor($('#plEdWrap'),{value:drafts[L.id]!=null?drafts[L.id]:(L.raw?'<!DOCTYPE html>\n<html>\n<head>\n  \n</head>\n<body>\n  \n</body>\n</html>':'<!-- Макетке қарап, бетті осында жаз -->\n'),
      onInput:v=>{drafts[L.id]=v;clearTimeout(renderPlay.t);renderPlay.t=setTimeout(()=>setFrame('#plMine',v,L.raw),250)},onSubmit:check});
    setFrame('#plMine',sed.get(),L.raw);$('#plMineHint').textContent='· сен жазған код';return;
  }
  renderCode();
}
function renderCode(){
  const m=mode();
  const h=esc(L.code).replace(/⟦(\d+)⟧/g,(x,k)=>{
    const v=val[k],has=v!=null&&v!=='';
    if(m==='type'){const w=Math.max(4,...[L.slots[k].a].concat(L.slots[k].o).map(o=>o.length))+1;return `<input class="slotin" data-k="${k}" value="${esc(v||'')}" style="width:${w}ch" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Бос орын ${k}">`}
    return `<button class="slot ${has?'set':''} ${revealed.has(k)?'rev':''}" data-k="${k}" aria-label="Бос орын ${k}">${has?esc(v).replace(/ /g,'␣'):'▢'}</button>`;
  });
  $('#plCode').innerHTML=h;
  if(m==='type'){
    $$('#plCode .slotin').forEach(inp=>{
      inp.oninput=()=>{$$('#plCode .slotin[data-k="'+inp.dataset.k+'"]').forEach(o=>{if(o!==inp)o.value=inp.value});val[inp.dataset.k]=inp.value;clearTimeout(renderCode.t);renderCode.t=setTimeout(()=>setFrame('#plMine',fill(L,val),L.raw),200)};
      inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();check()}};
    });
  }else $$('#plCode .slot').forEach(b=>b.onclick=ev=>{ev.stopPropagation();openPop(b)});
  setFrame('#plMine',fill(L,val),L.raw);
  const n=keysOf(L).filter(k=>val[k]!=null&&val[k]!=='').length;$('#plMineHint').textContent=n?'· '+n+' / '+keysOf(L).length+' толтырылды':'· бос орындарды толтыр';
}
function openPop(btn){
  const k=btn.dataset.k,p=$('#pop'),sheet=innerWidth<=760;
  p.className='pop'+(sheet?' sheet':'');
  p.innerHTML='<div class="ph">Таңда</div>'+opts[k].map((o,i)=>`<button data-i="${i}">${esc(o).replace(/ /g,'␣')||'—'}</button>`).join('');
  if(!sheet){const r=btn.getBoundingClientRect();p.style.left=Math.max(8,Math.min(r.left+scrollX,scrollX+innerWidth-180))+'px';p.style.top=(r.bottom+scrollY+6)+'px'}
  p.classList.add('on');
  p.querySelectorAll('button').forEach(b=>b.onclick=ev=>{ev.stopPropagation();val[k]=opts[k][+b.dataset.i];SND.tap();closePop();renderCode();const nx=$$('#plCode .slot').find(x=>!x.classList.contains('set'));nx&&nx.focus()});
  if(!sheet){const f=p.querySelector('button');f&&f.focus()}
}
function closePop(){$('#pop').classList.remove('on')}
document.addEventListener('click',e=>{if(!e.target.closest('#pop'))closePop()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closePop();$('#modal').classList.remove('on')}});
function setTab(t){$('#plWork').dataset.tab=t;$$('#plTabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t))}
$$('#plTabs button').forEach(b=>b.onclick=()=>setTab(b.dataset.t));
$('#plBack').onclick=()=>go(lesson?'levels':'levels');
$('#plCx').onclick=()=>go('codex',L.cx);

async function check(){
  if(busy)return;const m=mode();
  if(m==='scratch')return checkScratch();
  const ks=keysOf(L),wrong=ks.filter(k=>!okSlot(L.slots[k],val[k])),empty=ks.filter(k=>val[k]==null||val[k]==='');
  const msg=$('#plMsg');
  if(wrong.length){
    if(!empty.length&&!L.strict){
      busy=true;msg.className='msg info';msg.textContent='Нәтижені макетпен салыстырып жатырмын…';
      const [a,b]=await Promise.all([ATC.render(fill(L,val),L.raw),ATC.render(goalOf(L),L.raw)]);busy=false;
      if(ATC.same(a,b)){ks.forEach(k=>stat(L.tag,true));return win('Сенің жазылуың басқаша, бірақ нәтиже макетпен дәл бірдей — қабылданды!')}
    }
    att++;if(!lesson)ks.forEach(k=>stat(L.tag,!wrong.includes(k)));save();SND.bad();
    const sel=m==='type'?'.slotin':'.slot';
    $$('#plCode '+sel).forEach(b=>{if(wrong.includes(b.dataset.k)){b.classList.remove('bad');void b.offsetWidth;b.classList.add('bad')}});
    msg.className='msg err';
    msg.textContent=empty.length?`Әлі ${empty.length} бос орын толтырылмады${wrong.length-empty.length?', '+(wrong.length-empty.length)+' жауап қате':''}.`:`${wrong.length} жауап қате. Нәтижені макетпен салыстырып көр!`;
    return;
  }
  if(!lesson)ks.forEach(k=>stat(L.tag,true));
  win();
}
function win(extra){
  const m=mode(),sel=m==='type'?'.slotin':'.slot';
  $$('#plCode '+sel).forEach(b=>b.classList.add('good'));SND.win();
  if(lesson){$('#plMsg').className='msg ok';$('#plMsg').textContent='Дұрыс! Сынып тапсырманы орындады.';confetti();return}
  const pen=att+hints*2,st=pen===0?3:pen<=3?2:1,prev=S.lv[L.id]||0;
  let xp=0;if(st>prev){xp+=(st-prev)*10+(prev?0:5);S.lv[L.id]=st}
  if(m==='type'&&!S.lt[L.id]){S.lt[L.id]=1;xp+=8}
  if(pen>0)misAdd('lv:'+L.id);else misHit('lv:'+L.id);
  save();if(xp)addXp(xp);else checkAch();
  if(m==='type')dailyDone(L.id);
  if(st===3)confetti();
  endModal(st,extra);
}
function endModal(st,extra,pctTxt){
  const nx=LEVELS.find(x=>x.id===L.id+1);
  modal(`<h3>Тапсырыс орындалды!</h3><div class="bigst">${[0,1,2].map(i=>i<st?'★':'<span class="off">★</span>').join('')}</div>${pctTxt?'<p>'+pctTxt+'</p>':''}${extra?'<p style="color:var(--mint)">'+esc(extra)+'</p>':''}<p class="note">${esc(L.note)}</p>
   <div class="acts"><button class="btn" data-m="list">Тізім</button>${mode()==='scratch'?'<button class="btn" data-m="port">Портфолиоға</button>':''}${nx?'<button class="btn primary" data-m="next">Келесі →</button>':''}</div>`,
   a=>{if(a==='next')openLevel(L.id+1);else if(a==='port')saveToPort('№'+L.id+' '+L.t,sed.get(),L.raw);else go('levels')});
}
async function checkScratch(){
  const msg=$('#plMsg');busy=true;msg.className='msg info';msg.textContent='Макетпен салыстырып жатырмын…';
  const code=sed.get();
  const [u,g]=await Promise.all([ATC.render(code,L.raw),ATC.render(goalOf(L),L.raw)]);busy=false;
  if(!u||!g){msg.className='msg err';msg.textContent='Тексеру мүмкін болмады, қайта көр.';return}
  const r=ATC.similarity(g,u,L.raw);
  $('#plPct').innerHTML='<span class="pct">'+r.pct+'%</span>';
  const tips=[];
  if(r.missing.length)tips.push('Жетіспейді: '+[...new Set(r.missing)].map(t=>'&lt;'+esc(t)+'&gt;').join(', '));
  if(r.extra.length)tips.push('Артық: '+[...new Set(r.extra)].slice(0,5).map(t=>'&lt;'+esc(t)+'&gt;').join(', '));
  r.diffs.filter(d=>d.tag!=='body'||d.props.some(x=>!/ені|биіктігі|орны/.test(x))).slice(0,4).forEach(d=>tips.push('&lt;'+esc(d.tag)+'&gt; — '+d.props.join(', ')+' сәйкес емес'));
  stat(L.tag,r.pct>=70);
  if(r.pct<70){att++;save();SND.bad();msg.className='msg err';msg.innerHTML='Сәйкестік '+r.pct+'%. Кемінде 70% керек.'+(tips.length?'<ul><li>'+tips.join('</li><li>')+'</li></ul>':'');return}
  const st=r.pct>=95?3:r.pct>=85?2:1,prev=S.lv[L.id]||0;
  let xp=0;if(st>prev){xp+=(st-prev)*10+(prev?0:5);S.lv[L.id]=st}
  if(r.pct>(S.ls[L.id]||0)){if(!S.ls[L.id])xp+=12;S.ls[L.id]=r.pct}
  save();if(xp)addXp(xp);else checkAch();dailyDone(L.id);
  SND.win();if(st===3)confetti();
  msg.className='msg ok';msg.innerHTML='Сәйкестік '+r.pct+'%!'+(tips.length?'<ul><li>'+tips.join('</li><li>')+'</li></ul>':'');
  endModal(st,null,'Макетпен сәйкестік: <b style="color:var(--amber)">'+r.pct+'%</b>');
}
$('#plCheck').onclick=check;
$('#plHint').onclick=()=>{
  const k=keysOf(L).find(k=>!okSlot(L.slots[k],val[k]));if(!k)return;
  val[k]=L.slots[k].a;hints++;renderCode();SND.tap();
  $('#plMsg').className='msg info';$('#plMsg').textContent='Кеңес: бір бос орын толтырылды. Жұлдыз азаяды.';
};
$('#plReset').onclick=()=>{if(mode()==='scratch'){delete drafts[L.id];renderPlay()}else{val={};renderCode()}$('#plMsg').textContent='';$('#plPct').textContent=''};
/* сабақ режимі */
$('#lessonBtn').onclick=()=>{lesson=true;document.body.classList.add('lesson');go('levels')};
$('#lsReveal').onclick=()=>{const k=keysOf(L).find(k=>!revealed.has(k));if(!k)return;revealed.add(k);val[k]=L.slots[k].a;renderCode()};
$('#lsAll').onclick=()=>{keysOf(L).forEach(k=>{revealed.add(k);val[k]=L.slots[k].a});renderCode()};
$('#lsPrev').onclick=()=>{if(L.id>1)openLevel(L.id-1)};
$('#lsNext').onclick=()=>{if(L.id<LEVELS.length)openLevel(L.id+1)};

/* ================= БАГТАР ================= */
function renderBugs(){
  $('#bgGrid').innerHTML=BUGS.map(b=>{const s=S.bug[b.id]||0,n=Object.keys(b.fix).length;
    return `<button class="lc ${s?'done':''}" data-bg="${b.id}"><span class="n">БАГ ${String(b.id).padStart(2,'0')}</span><b>${esc(b.t)}</b><span style="display:flex;gap:6px;flex-wrap:wrap"><span class="tag">${esc(b.tag)}</span>${n>1?'<span class="tag coral">'+n+' қате</span>':''}${b.silent?'<span class="tag violet">тыныш</span>':''}</span><span class="foot">${starsHTML(s)}</span></button>`}).join('');
  $$('#bgGrid [data-bg]').forEach(b=>b.onclick=()=>{SND.tap();openBug(+b.dataset.bg)});
}
let B=null,bm=0,bfixed=new Set(),bcur=null;
function openBug(id){
  B=BUGS.find(x=>x.id===id);bm=0;bfixed=new Set();bcur=null;
  cur='bugplay';$$('.screen').forEach(s=>s.classList.toggle('on',s.id==='bugplay'));window.scrollTo(0,0);
  $('#bpTitle').textContent='БАГ '+B.id+'. '+B.t;$('#bpTag').textContent=B.tag;$('#bpSym').textContent=' '+B.sym;
  $('#bpMsg').textContent='';$('#bpMsg').className='msg';
  drawBug();header();
}
const bugCode=()=>B.lines.map((t,i)=>bfixed.has(i)?B.fix[i][0]:t).join('\n');
function drawBug(){
  const total=Object.keys(B.fix).length,done=bfixed.size===total;
  $('#bpCount').textContent='Табылды: '+bfixed.size+' / '+total;
  $('#bpStep').textContent=done?'Барлық қате түзетілді':bcur!=null?'Дұрыс нұсқасын таңда':'Қате жолды тап';
  $('#bpLines').innerHTML=B.lines.map((t,i)=>{
    const cls=bfixed.has(i)?'fixed':bcur===i?'pick':'';
    return `<button class="ln ${cls}" data-i="${i}" ${bcur!=null||done||bfixed.has(i)?'disabled':''}><i>${i+1}</i>${esc(bfixed.has(i)?B.fix[i][0]:t)}</button>`}).join('');
  $$('#bpLines .ln:not([disabled])').forEach(b=>b.onclick=()=>{
    const i=+b.dataset.i;
    if(B.fix[i]&&!bfixed.has(i)){bcur=i;SND.ok();drawBug();showFix()}
    else{bm++;SND.bad();b.classList.remove('bad');void b.offsetWidth;b.classList.add('bad');$('#bpMsg').className='msg err';$('#bpMsg').textContent='Бұл жолда қате жоқ. Шағымды қайта оқы!'}
  });
  $('#bpPH').textContent=done?'Түзетілген нәтиже':'Қазіргі нәтиже';
  setFrame('#bpFrame',bugCode());
  if(bcur==null)$('#bpOpts').innerHTML='';
}
function showFix(){
  $('#bpMsg').textContent='';const o=shuf(B.fix[bcur]);
  $('#bpOpts').innerHTML=o.map(t=>`<button class="opt">${esc(t.trim())}</button>`).join('');
  $$('#bpOpts .opt').forEach((b,i)=>b.onclick=()=>{
    if(o[i]===B.fix[bcur][0]){
      bfixed.add(bcur);bcur=null;SND.ok();drawBug();
      if(bfixed.size===Object.keys(B.fix).length)bugWin();
      else{$('#bpMsg').className='msg info';$('#bpMsg').textContent='Жақсы! Тағы қате бар — ізде.'}
    }else{bm++;SND.bad();b.classList.add('bad');$('#bpMsg').className='msg err';$('#bpMsg').textContent='Бұл нұсқа қатені түзетпейді.'}
  });
}
function bugWin(){
  const st=bm===0?3:bm<=2?2:1,prev=S.bug[B.id]||0;stat(B.tag,bm===0);
  let xp=0;if(st>prev){xp=(st-prev)*8+(prev?0:4);S.bug[B.id]=st}
  if(bm>0)misAdd('bug:'+B.id);else misHit('bug:'+B.id);
  save();if(xp)addXp(xp);else checkAch();SND.win();if(st===3)confetti();
  const nx=BUGS.find(x=>x.id===B.id+1);
  modal(`<h3>Баг жойылды!</h3><div class="bigst">${[0,1,2].map(i=>i<st?'★':'<span class="off">★</span>').join('')}</div><p class="note">${esc(B.why)}</p><div class="acts"><button class="btn" data-m="l">Тізім</button>${nx?'<button class="btn primary" data-m="n">Келесі →</button>':''}</div>`,a=>{if(a==='n')openBug(B.id+1);else go('bugs')});
}

/* ================= СЫНАҚ ================= */
const prepQ=q=>({...q,opts:shuf(q.a.map((x,i)=>({x,ok:i===0})))});
let QZ=null;
function startQuiz(arg){
  let pool=QUESTIONS,title='Сынақ',kind='normal';
  if(arg&&arg.topic){pool=QUESTIONS.filter(q=>q.t===arg.topic);title='Сынақ: '+arg.topic;kind='topic'}
  if(arg&&arg.review){pool=arg.review.map(id=>QUESTIONS.find(q=>q.id===id)).filter(Boolean);title='Қателерді қайталау';kind='review'}
  const n=kind==='review'?pool.length:Math.min(15,pool.length);
  QZ={list:(kind==='review'?pool:shuf(pool).slice(0,n)).map(prepQ),i:0,score:0,wrong:[],kind,force:arg&&arg.force};
  $('#qzH').textContent=title;drawQ();
}
function qHTML(q,i,n){
  return `<div class="qprog"><i style="width:${i/n*100}%"></i></div><div class="card qcard"><span class="tag">${q.s} · ${esc(q.t)}</span><h3 class="qt">${esc(q.q)}</h3>${q.c?'<pre class="qcode">'+esc(q.c)+'</pre>':''}<div class="qs">${q.opts.map((o,j)=>`<button class="qa" data-j="${j}"><b>${'ABCD'[j]}</b><span>${esc(o.x)}</span></button>`).join('')}</div><div id="qExp"></div></div>`;
}
function drawQ(){
  const box=$('#qzBox'),Z=QZ;
  if(Z.i>=Z.list.length){
    const n=Z.list.length,pct=Math.round(Z.score/n*100);
    if(Z.kind==='normal'){S.qz.runs++;if(n===15)S.qz.best=Math.max(S.qz.best,Z.score)}
    save();addXp(Z.score*2);if(pct>=80)confetti();
    $('#qzProg').textContent='аяқталды';
    box.innerHTML=`<div class="card result"><span class="eyebrow">Нәтиже</span><div class="big">${Z.score} / ${n}</div><p class="muted">${pct>=80?'Керемет! Верстка шебері болуға жақынсың.':pct>=50?'Жаман емес. Қателер «Қателер дәптеріне» түсті — 1 күннен кейін қайталайсың.':'Анықтамалық пен тапсырыстарды қайта қарап, тағы көр.'}</p>
    ${Z.wrong.length?'<h3 style="margin-top:16px">Қателер талдауы</h3>'+Z.wrong.map(w=>`<div class="qe"><b>${esc(w.q)}</b>${w.c?'<pre class="qcode" style="margin:8px 0">'+esc(w.c)+'</pre>':'<br>'}Дұрыс жауап: <b style="color:var(--mint)">${esc(w.a)}</b><br>${esc(w.e)}</div>`).join(''):''}
    <div class="acts"><button class="btn primary" id="qAgain">Қайта өту</button><button class="btn" data-go="home">Басты бет</button></div></div>`;
    $('#qAgain').onclick=()=>Z.kind==='review'?go('mistakes'):startQuiz(Z.kind==='topic'?{topic:Z.list[0].t}:null);return;
  }
  const q=Z.list[Z.i];$('#qzProg').textContent=(Z.i+1)+' / '+Z.list.length;
  box.innerHTML=qHTML(q,Z.i,Z.list.length);
  let done=false;
  $$('#qzBox .qa').forEach(b=>b.onclick=()=>{
    if(done)return;done=true;const j=+b.dataset.j,ok=q.opts[j].ok;
    stat(q.t,ok);
    if(ok){Z.score++;SND.ok();misHit('q:'+q.id,Z.kind==='review'&&Z.force)}else{SND.bad();misAdd('q:'+q.id);Z.wrong.push({q:q.q,c:q.c,a:q.opts.find(o=>o.ok).x,e:q.e})}
    save();
    $$('#qzBox .qa').forEach((x,k)=>{if(q.opts[k].ok)x.classList.add('ok');else if(k===j)x.classList.add('bad')});
    $('#qExp').innerHTML=`<div class="qe">${esc(q.e||(ok?'Дұрыс!':'Дұрыс жауап белгіленді.'))}</div><div class="acts"><button class="btn primary" id="qNext">${Z.i+1<Z.list.length?'Келесі →':'Нәтиже'}</button></div>`;
    $('#qNext').onclick=()=>{Z.i++;drawQ()};$('#qNext').focus();
  });
}

/* ================= ҰБТ ЕМТИХАНЫ ================= */
let EX=null;
function startExam(){
  if(EX&&!EX.done)return drawEx();
  $('#exTimer').textContent='';
  $('#exBox').innerHTML=`<div class="card result"><span class="eyebrow">ҰБТ форматы</span><h3 style="font-size:24px;margin-top:10px">25 сұрақ · 25 минут</h3><p class="muted">20 теориялық сұрақ және 5 «код нәтижесі» сұрағы. Жауапты кез келген уақытта өзгертуге болады, нәтиже соңында ғана көрінеді. Әр дұрыс жауап — 1 балл.</p>${S.ex.runs?'<p>Үздік нәтижең: <b style="color:var(--amber)">'+S.ex.best+' / 25</b></p>':''}<div class="acts"><button class="btn primary" id="exGo">Бастау</button></div></div>`;
  $('#exGo').onclick=()=>{
    const code=shuf(QUESTIONS.filter(q=>q.c)).slice(0,5),th=shuf(QUESTIONS.filter(q=>!q.c)).slice(0,20);
    EX={list:shuf(th.concat(code)).map(prepQ),ans:{},i:0,end:Date.now()+25*60*1000,done:false};
    EX.t=setInterval(tick,500);tick();drawEx();
  };
}
function tick(){
  if(!EX||EX.done)return;const s=Math.max(0,(EX.end-Date.now())/1000|0);
  $('#exTimer').textContent='⏱ '+String(s/60|0).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
  if(s<=0)finishExam();
}
function drawEx(){
  const q=EX.list[EX.i];
  $('#exBox').innerHTML=`<div class="exgrid">${EX.list.map((x,k)=>`<button class="${EX.ans[k]!=null?'ans':''} ${k===EX.i?'cur':''}" data-k="${k}">${k+1}</button>`).join('')}</div>`+qHTML(q,Object.keys(EX.ans).length,EX.list.length).replace('<div id="qExp"></div>','<div class="acts"><button class="btn" id="exPrev">← Алдыңғы</button><button class="btn" id="exNext">Келесі →</button><button class="btn primary" id="exEnd" style="margin-left:auto">Аяқтау</button></div>');
  $$('#exBox .qa').forEach(b=>{if(+b.dataset.j===EX.ans[EX.i])b.classList.add('sel');b.onclick=()=>{EX.ans[EX.i]=+b.dataset.j;SND.tap();if(EX.i<EX.list.length-1)EX.i++;drawEx()}});
  $$('#exBox .exgrid button').forEach(b=>b.onclick=()=>{EX.i=+b.dataset.k;drawEx()});
  $('#exPrev').onclick=()=>{if(EX.i>0){EX.i--;drawEx()}};$('#exNext').onclick=()=>{if(EX.i<EX.list.length-1){EX.i++;drawEx()}};
  $('#exEnd').onclick=()=>{const left=EX.list.length-Object.keys(EX.ans).length;
    if(left)modal('<h3>Аяқтау?</h3><p>'+left+' сұраққа жауап берілмеді.</p><div class="acts"><button class="btn" data-m="no">Жалғастыру</button><button class="btn primary" data-m="yes">Аяқтау</button></div>',v=>{if(v==='yes')finishExam()});else finishExam()};
}
function finishExam(){
  clearInterval(EX.t);EX.done=true;
  let sc=0;const per={};
  EX.list.forEach((q,k)=>{const ok=EX.ans[k]!=null&&q.opts[EX.ans[k]].ok;if(ok)sc++;stat(q.t,ok);(per[q.t]=per[q.t]||[0,0])[1]++;if(ok)per[q.t][0]++;if(ok)misHit('q:'+q.id);else misAdd('q:'+q.id)});
  S.ex.runs++;S.ex.best=Math.max(S.ex.best,sc);S.ex.last={sc,d:today()};save();addXp(sc*3);
  if(sc>=20)confetti();SND.win();
  $('#exTimer').textContent='';
  $('#exBox').innerHTML=`<div class="card result"><span class="eyebrow">Емтихан нәтижесі</span><div class="big">${sc} / 25</div><p class="muted">${sc>=20?'Өте жақсы! ҰБТ-ға дайынсың.':sc>=13?'Шекті деңгейден өттің. Әлсіз тақырыптарды қайтала.':'Әлі дайындық керек. Статистикадағы әлсіз тақырыптардан баста.'}</p>
   <h3 style="margin-top:14px">Тақырыптар бойынша</h3>${Object.entries(per).sort((a,b)=>a[1][0]/a[1][1]-b[1][0]/b[1][1]).map(([t,[o,n]])=>statRow(t,o,n)).join('')}
   <h3 style="margin-top:18px">Барлық сұрақ</h3><div class="exgrid">${EX.list.map((q,k)=>`<button class="${EX.ans[k]!=null&&q.opts[EX.ans[k]].ok?'ok':'bad'}" data-k="${k}">${k+1}</button>`).join('')}</div><div id="exRev"></div>
   <div class="acts"><button class="btn primary" id="exAgain">Жаңа емтихан</button><button class="btn" data-go="stats">Статистика</button></div></div>`;
  const E=EX;
  $$('#exBox .exgrid button').forEach(b=>b.onclick=()=>{const q=E.list[+b.dataset.k],a=E.ans[+b.dataset.k];$('#exRev').innerHTML=`<div class="qe"><b>${esc(q.q)}</b>${q.c?'<pre class="qcode" style="margin:8px 0">'+esc(q.c)+'</pre>':'<br>'}Сенің жауабың: ${a!=null?esc(q.opts[a].x):'—'}<br>Дұрыс жауап: <b style="color:var(--mint)">${esc(q.opts.find(o=>o.ok).x)}</b><br>${esc(q.e)}</div>`});
  $('#exAgain').onclick=()=>{EX=null;startExam()};
}
$('#exBack').onclick=()=>go('home');

/* ================= ҚАТЕЛЕР ДӘПТЕРІ ================= */
function misLabel(k){
  const [t,id]=k.split(':');
  if(t==='q'){const q=QUESTIONS.find(x=>x.id===k.slice(2));return q?['Сұрақ',q.q,q.t]:null}
  if(t==='lv'){const l=LEVELS.find(x=>x.id===+id);return l?['Тапсырыс','№'+l.id+' '+l.t,l.tag]:null}
  if(t==='bug'){const b=BUGS.find(x=>x.id===+id);return b?['Баг','БАГ '+b.id+'. '+b.t,b.tag]:null}
}
function renderMis(){
  const all=Object.entries(S.mis).filter(([k])=>misLabel(k)),due=all.filter(([k,m])=>m.d<=Date.now());
  const dq=due.filter(([k])=>k.startsWith('q:')).map(([k])=>k.slice(2)),aq=all.filter(([k])=>k.startsWith('q:')).map(([k])=>k.slice(2));
  const fmt=d=>{const n=Math.ceil((d-Date.now())/DAY);return n<=0?'<span class="tag coral">бүгін</span>':'<span class="tag">'+n+' күннен кейін</span>'};
  $('#misBox').innerHTML=`<div class="kpis"><div class="card kpi"><b>${due.length}</b><span>бүгін қайталау</span></div><div class="card kpi"><b>${all.length}</b><span>дәптерде барлығы</span></div><div class="card kpi"><b>${S.mas}</b><span>меңгерілді</span></div></div>
  <div class="acts" style="margin:0 0 16px">${dq.length?'<button class="btn primary" id="misGo">Бүгінгі сұрақтарды қайталау ('+dq.length+')</button>':''}${aq.length?'<button class="btn" id="misAll">Барлық сұрақты қазір қайталау ('+aq.length+')</button>':''}</div>
  ${all.length?'<div class="card pane">'+all.sort((a,b)=>a[1].d-b[1].d).map(([k,m])=>{const l=misLabel(k);return `<div class="statrow" style="grid-template-columns:110px 1fr auto auto"><span class="tag violet">${l[0]}</span><span>${esc(l[1])}</span>${fmt(m.d)}<span class="mono muted">${'●'.repeat(m.b)}${'○'.repeat(3-m.b)}</span>${k.startsWith('q:')?'':'<button class="btn sm" data-open="'+k+'">Ашу</button>'}</div>`}).join('')+'</div>':'<div class="card pane"><p class="muted" style="margin:0">Дәптер бос. Қате жіберсең, ол осында түседі — сосын 1, 3, 7 күннен кейін қайталайсың.</p></div>'}`;
  const g=$('#misGo');g&&(g.onclick=()=>go('quiz',{review:dq}));
  const a=$('#misAll');a&&(a.onclick=()=>go('quiz',{review:aq,force:true}));
  $$('#misBox [data-open]').forEach(b=>b.onclick=()=>{const [t,id]=b.dataset.open.split(':');if(t==='lv')openLevel(+id);else openBug(+id)});
}

/* ================= СТАТИСТИКА ================= */
function statRow(t,o,n){const p=n?Math.round(o/n*100):0,c=p<50?'var(--coral)':p<75?'var(--amber)':'var(--mint)';return `<div class="statrow"><span>${esc(t)}</span><span class="b"><i style="width:${p}%;background:${c}"></i></span><em style="color:${c}">${p}%</em></div>`}
function weakTopics(){return Object.entries(S.st).filter(([t,[o,n]])=>n>=3).sort((a,b)=>a[1][0]/a[1][1]-b[1][0]/b[1][1]).slice(0,3).filter(([t,[o,n]])=>o/n<.8).map(x=>x[0])}
function renderStats(){
  const st=Object.entries(S.st).sort((a,b)=>a[1][0]/a[1][1]-b[1][0]/b[1][1]);
  const tot=st.reduce((a,[t,[o,n]])=>[a[0]+o,a[1]+n],[0,0]),weak=weakTopics();
  $('#stBox').innerHTML=`<div class="kpis">
   <div class="card kpi"><b>${Object.keys(S.lv).length}/${LEVELS.length}</b><span>тапсырыс</span></div>
   <div class="card kpi"><b>${Object.values(S.lv).filter(x=>x===3).length}</b><span>★★★ тапсырыс</span></div>
   <div class="card kpi"><b>${Object.keys(S.bug).length}/${BUGS.length}</b><span>баг жойылды</span></div>
   <div class="card kpi"><b>${S.qz.best}/15</b><span>үздік сынақ</span></div>
   <div class="card kpi"><b>${S.ex.best}/25</b><span>үздік емтихан</span></div>
   <div class="card kpi"><b>${tot[1]?Math.round(tot[0]/tot[1]*100):0}%</b><span>жалпы дәлдік</span></div>
   <div class="card kpi"><b>${Object.keys(S.lt).length}</b><span>«Жазу» режимі</span></div>
   <div class="card kpi"><b>${Object.values(S.ls).filter(p=>p>=70).length}</b><span>«Нөлден» режимі</span></div></div>
   <div class="cols2"><div class="card pane"><h3>Тақырыптар бойынша дәлдік</h3>${st.length?st.map(([t,[o,n]])=>statRow(t+' ('+n+')',o,n)).join(''):'<p class="muted">Әлі дерек жоқ. Тапсырыс орында немесе сынақ тапсыр.</p>'}</div>
   <div class="card pane"><h3>Не қайталау керек?</h3>${weak.length?weak.map(t=>{const l=LEVELS.find(l=>l.tag===t&&S.lv[l.id]!==3);return `<div class="statrow" style="grid-template-columns:1fr auto auto"><b>${esc(t)}</b><button class="btn sm" data-tq="${esc(t)}">Сынақ</button>${l?'<button class="btn sm primary" data-tl="'+l.id+'">№'+l.id+' тапсырыс</button>':''}</div>`}).join(''):'<p class="muted">Әлсіз тақырып табылмады — тамаша! (Кемінде 3 жауап жиналған тақырыптар есептеледі.)</p>'}
   <h3 style="margin-top:18px">Белсенді күндер</h3><p class="muted" style="margin:0">${S.days.length} күн · соңғысы: ${S.days[S.days.length-1]||'—'}</p></div></div>`;
  $$('#stBox [data-tq]').forEach(b=>b.onclick=()=>go('quiz',{topic:b.dataset.tq}));
  $$('#stBox [data-tl]').forEach(b=>b.onclick=()=>openLevel(+b.dataset.tl));
}

/* ================= ЖЕТІСТІКТЕР ================= */
function renderAch(){
  $('#achCnt').innerHTML='<b>'+Object.keys(S.ach).length+'</b> / '+ACH.length;
  $('#achGrid').innerHTML=ACH.map(a=>`<div class="card ach ${S.ach[a[0]]?'on':''}"><span class="ic">${a[1]}</span><div><b>${a[2]}</b><small>${a[3]}${S.ach[a[0]]?' · '+S.ach[a[0]]:''}</small></div></div>`).join('');
}

/* ================= ПОРТФОЛИО ================= */
function fullDoc(code,raw,name){return raw?code:'<!DOCTYPE html>\n<html lang="kk">\n<head>\n<meta charset="UTF-8">\n<title>'+(name||'Менің бетім')+'</title>\n</head>\n<body>\n'+code+'\n</body>\n</html>\n'}
function download(name,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/html'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
function saveToPort(def,code,raw){
  modal(`<h3>Портфолиоға сақтау</h3><p>Жұмысқа ат бер:</p><input class="inp" style="width:100%" maxlength="40" value="${esc(def)}"><div class="acts"><button class="btn" data-m="no">Болдырмау</button><button class="btn primary" data-m="ok">Сақтау</button></div>`,(v,name)=>{
    if(v!=='ok')return;S.port.unshift({id:Date.now(),name:(name||def).trim()||def,code,raw:!!raw,d:today()});if(S.port.length>30)S.port.pop();save();toast('Портфолиоға сақталды');checkAch();header()});
}
function renderPort(){
  $('#portGrid').innerHTML=S.port.length?S.port.map(p=>`<div class="card port"><div class="th"><iframe sandbox="allow-same-origin" title="${esc(p.name)}" data-p="${p.id}"></iframe></div><div class="bd"><b>${esc(p.name)}</b><small>${p.d}</small><div class="acts" style="margin:0"><button class="btn sm" data-a="open" data-p="${p.id}">Шеберханада ашу</button><button class="btn sm" data-a="dl" data-p="${p.id}">Жүктеу</button><button class="btn sm ghost" data-a="del" data-p="${p.id}">Жою</button></div></div></div>`).join(''):'<div class="card pane"><p class="muted" style="margin:0">Әзірге бос. Шеберханада бет жасап, «Портфолиоға сақтау» батырмасын бас.</p></div>';
  $$('#portGrid iframe').forEach(f=>{const p=S.port.find(x=>x.id==f.dataset.p);setFrame(f,p.code,p.raw)});
  $$('#portGrid [data-a]').forEach(b=>b.onclick=()=>{const p=S.port.find(x=>x.id==b.dataset.p);if(!p)return;
    if(b.dataset.a==='dl')download((p.name.replace(/[^\wа-яәғқңөұүһі\- ]/gi,'').trim()||'index')+'.html',fullDoc(p.code,p.raw,p.name));
    if(b.dataset.a==='open'){S.sb=p.code;save();go('sandbox')}
    if(b.dataset.a==='del')modal('<h3>Жою?</h3><p>«'+esc(p.name)+'» жұмысы жойылады.</p><div class="acts"><button class="btn" data-m="no">Жоқ</button><button class="btn primary" data-m="yes">Жою</button></div>',v=>{if(v==='yes'){S.port=S.port.filter(x=>x!==p);save();renderPort();header()}});
  });
}

/* ================= ШЕБЕРХАНА ================= */
const PRE={
 'Визитка':'<style>\n  body { background: #fff3c4; font-family: Georgia, serif; }\n  .card { width: 260px; margin: 20px auto; padding: 18px;\n          border: 3px solid #17404E; border-radius: 16px;\n          background: white; text-align: center; }\n  h2 { color: crimson; margin: 0; }\n</style>\n<div class="card">\n  <h2>Арман</h2>\n  <p>Web-әзірлеуші</p>\n  <a href="#">Байланыс</a>\n</div>',
 'Кесте':'<style>\n  table { border-collapse: collapse; margin: 10px auto; }\n  th { background: #17404E; color: white; }\n  th, td { border: 1px solid #17404E; padding: 8px 14px; }\n</style>\n<table>\n  <tr><th>Пән</th><th>Баға</th></tr>\n  <tr><td>Информатика</td><td>5</td></tr>\n  <tr><td>Математика</td><td>4</td></tr>\n</table>',
 'Форма':'<style>\n  form { width: 260px; margin: 10px auto; padding: 16px;\n         border: 2px solid #17404E; border-radius: 12px; }\n  input { display: block; width: 100%; margin: 6px 0 12px; padding: 6px; }\n  button { padding: 8px 16px; background: #FFB547; border: 0; border-radius: 8px; }\n</style>\n<form>\n  <label>Аты</label><input type="text">\n  <label>Құпиясөз</label><input type="password">\n  <button>Кіру</button>\n</form>',
 'Мәзір':'<style>\n  nav { display: flex; justify-content: space-between; align-items: center;\n        background: #17404E; padding: 10px 16px; }\n  nav b { color: #FFB547; }\n  nav a { color: white; text-decoration: none; margin-left: 14px; }\n</style>\n<nav>\n  <b>JUZ40</b>\n  <div><a href="#">Басты</a><a href="#">Курстар</a><a href="#">Байланыс</a></div>\n</nav>'
};
let SB=null;
function initSandbox(){
  if(!S.sb)S.sb=PRE['Визитка'];
  SB=ED.makeEditor($('#sbEd'),{value:S.sb,height:440,onInput:v=>{S.sb=v;clearTimeout(initSandbox.t);initSandbox.t=setTimeout(()=>{save();setFrame('#sbFrame',v)},250)}});
  $('#sbPre').innerHTML=Object.keys(PRE).map(k=>`<button>${k}</button>`).join('');
  $$('#sbPre button').forEach(b=>b.onclick=()=>{S.sb=PRE[b.textContent];SB.set(S.sb);save();setFrame('#sbFrame',S.sb)});
  $('#sbThemes').innerHTML=THEMES.map(t=>`<button data-t="${t[0]}" class="${S.theme===t[0]?'on':''}" ${S.xp<t[2]?'disabled title="'+RANKS.find(r=>r[0]===t[2])[1]+' дәрежесінде ашылады"':''}>${S.xp<t[2]?'🔒 ':''}${t[1]}</button>`).join('');
  $$('#sbThemes button:not([disabled])').forEach(b=>b.onclick=()=>{S.theme=b.dataset.t;save();header();initSandbox()});
  setFrame('#sbFrame',S.sb);
}
$('#sbSave').onclick=()=>saveToPort('Менің бетім',SB.get(),/^\s*<!doctype/i.test(SB.get()));
$('#sbDl').onclick=()=>download('index.html',fullDoc(SB.get(),/^\s*<!doctype/i.test(SB.get())));

/* ================= АНЫҚТАМАЛЫҚ ================= */
let cxCat='Барлығы';
function renderCodex(focus){
  if(focus){cxCat='Барлығы';$('#cxSearch').value=''}
  const cats=['Барлығы'].concat([...new Set(CODEX.map(c=>c[1]))]);
  $('#cxFilt').innerHTML=cats.map(c=>`<button class="fl ${c===cxCat?'on':''}" data-c="${c}">${c}</button>`).join('');
  $$('#cxFilt .fl').forEach(b=>b.onclick=()=>{cxCat=b.dataset.c;renderCodex()});
  const q=$('#cxSearch').value.trim().toLowerCase();
  const list=CODEX.filter(c=>(cxCat==='Барлығы'||c[1]===cxCat)&&(!q||(c[0]+c[2]+c[3]).toLowerCase().includes(q)));
  $('#cxList').innerHTML=list.map(c=>`<div class="card cc" data-name="${esc(c[0])}"><span class="tag">${c[1]}</span><h4>${esc(c[0])}</h4><p>${esc(c[2])}</p><pre>${ED.html(c[3])}</pre><button class="btn sm" data-i="${CODEX.indexOf(c)}" style="align-self:flex-start">Көрсету</button><div class="demo"></div></div>`).join('')||'<p class="muted">Ештеңе табылмады.</p>';
  $$('#cxList [data-i]').forEach(b=>b.onclick=()=>{
    const d=b.parentNode.querySelector('.demo');
    if(d.firstChild){d.innerHTML='';b.textContent='Көрсету';return}
    const f=document.createElement('iframe');f.className='frame';f.setAttribute('sandbox','allow-same-origin');setFrame(f,CODEX[+b.dataset.i][3]);d.appendChild(f);b.textContent='Жасыру';
  });
  if(focus){const el=$$('#cxList .cc').find(x=>x.dataset.name===focus);if(el){el.scrollIntoView({block:'center'});el.classList.add('flash');el.querySelector('[data-i]').click()}}
}
$('#cxSearch').addEventListener('input',()=>renderCodex());

/* ================= ПРОФИЛЬ ЖӘНЕ КУРАТОР КОДЫ ================= */
function b64(s){return btoa(unescape(encodeURIComponent(s)))}
function studentCode(){
  const d={n:S.name,g:S.group,xp:S.xp,r:rankName(),lv:Object.keys(S.lv).length,l3:Object.values(S.lv).filter(x=>x===3).length,lt:Object.keys(S.lt).length,ls:Object.values(S.ls).filter(p=>p>=70).length,
    bg:Object.keys(S.bug).length,qz:S.qz.best,ex:S.ex.best,exn:S.ex.runs,mis:Object.keys(S.mis).length,mas:S.mas,ach:Object.keys(S.ach).length,stk:S.daily.best,days:S.days.length,st:S.st,weak:weakTopics(),d:today()};
  return 'SA1.'+b64(JSON.stringify(d));
}
function renderProfile(){
  $('#pfName').value=S.name;$('#pfGroup').value=S.group;
  const i=rankIdx(),nx=RANKS[i+1];
  $('#pfRank').textContent='🏅 '+rankName()+' · '+S.xp+' XP';
  $('#pfBar').style.width=(nx?(S.xp-RANKS[i][0])/(nx[0]-RANKS[i][0])*100:100)+'%';
  $('#pfNext').textContent=nx?'Келесі дәреже «'+nx[1]+'» — тағы '+(nx[0]-S.xp)+' XP':'Ең жоғары дәреже!';
  $('#pfCode').textContent=studentCode();
}
['#pfName','#pfGroup'].forEach(s=>$(s).addEventListener('input',()=>{S.name=$('#pfName').value.trim();S.group=$('#pfGroup').value.trim();save();$('#pfCode').textContent=studentCode()}));
$('#pfCopy').onclick=()=>{
  if(!S.name){toast('Алдымен атыңды жаз');$('#pfName').focus();return}
  const t=studentCode();
  (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('Код көшірілді — мұғаліміңе жібер'),()=>{const r=document.createRange();r.selectNodeContents($('#pfCode'));getSelection().removeAllRanges();getSelection().addRange(r);toast('Кодты белгіледім — Ctrl+C бас')});
};
$('#pfReset').onclick=()=>modal('<h3>Прогресті тазалау?</h3><p>Барлық жұлдыз, XP, статистика және портфолио өшеді. Бұны қайтару мүмкін емес.</p><div class="acts"><button class="btn" data-m="no">Жоқ</button><button class="btn primary" data-m="yes">Тазалау</button></div>',v=>{if(v==='yes'){const keep={name:S.name,group:S.group};S=Object.assign(JSON.parse(JSON.stringify(DEF)),keep);save();header();renderProfile();toast('Прогресс тазаланды')}});

/* ================= ІСКЕ ҚОСУ ================= */
header();checkAch();
window.__AT={S:()=>S,openLevel,openBug,go,check};
})();
