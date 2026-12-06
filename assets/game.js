(function(){
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const SAVE='atelier-v1';
const DEF={lv:{},bug:{},qz:{best:0,runs:0},xp:0};
let S;
try{S=Object.assign({},DEF,JSON.parse(localStorage.getItem(SAVE)||'{}'))}catch(e){S=Object.assign({},DEF)}
function save(){try{localStorage.setItem(SAVE,JSON.stringify(S))}catch(e){}}
const RANKS=[[0,'Шәкірт'],[60,'Тігінші'],[150,'Шебер'],[280,'Ұста'],[450,'Аға верстальщик']];
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2000)}
function stars(n,max=3){let h='';for(let i=0;i<max;i++)h+=`<span class="${i<n?'on':'off'}">★</span>`;return h}
function totalStars(){return Object.values(S.lv).reduce((a,b)=>a+b,0)+Object.values(S.bug).reduce((a,b)=>a+b,0)}
function header(){
  let r=RANKS[0][1];for(const [x,n] of RANKS)if(S.xp>=x)r=n;
  $('#stRank').textContent=r;$('#stXp').textContent=S.xp+' XP';$('#stStars').textContent='★ '+totalStars();
  $('#mLv').textContent=Object.keys(S.lv).length+' / '+LEVELS.length;
  $('#mBug').textContent=Object.keys(S.bug).length+' / '+BUGS.length;
  $('#mQz').textContent=S.qz.runs?('үздік '+S.qz.best+'/15'):'15 сұрақ';
}
function addXp(n){S.xp+=n;save();header()}
function frameDoc(code,raw){return raw?code:'<!doctype html><meta charset="utf-8"><style>body{font:16px/1.5 system-ui,sans-serif;margin:12px;color:#222}</style>'+code}
function setFrame(sel,code,raw){const f=$(sel);if(f)f.srcdoc=frameDoc(code,raw)}

/* ---------- навигация ---------- */
function go(id){
  $$('.screen').forEach(s=>s.classList.toggle('on',s.id===id));
  closePop();window.scrollTo(0,0);
  if(id==='levels')renderLevels();
  if(id==='bugs')renderBugs();
  if(id==='quiz')startQuiz();
  if(id==='codex')renderCodex();
  if(id==='sandbox')initSandbox();
  header();
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)go(b.dataset.go)});

/* ---------- тапсырыстар ---------- */
function renderLevels(){
  $('#lvGrid').innerHTML=LEVELS.map(l=>{
    const s=S.lv[l.id]||0;
    return `<button class="lc ${s?'done':''}" data-lv="${l.id}"><span class="n">№ ${String(l.id).padStart(2,'0')}</span><b>${l.t}</b><span class="tg">${l.tag}</span><span class="st">${stars(s)}</span></button>`}).join('');
  $$('#lvGrid [data-lv]').forEach(b=>b.onclick=()=>openLevel(+b.dataset.lv));
}
let L=null,val={},att=0,hints=0,opts={};
function openLevel(id){
  L=LEVELS.find(x=>x.id===id);val={};att=0;hints=0;opts={};
  for(const k in L.slots){const s=L.slots[k];opts[k]=shuf([s.a].concat(s.o))}
  $('#plTitle').textContent='№ '+L.id+'. '+L.t;$('#plTag').textContent=L.tag;$('#plBrief').textContent=L.brief;
  $('#plMsg').textContent='';$('#plMsg').className='msg';
  const goal=fill(L,Object.fromEntries(Object.entries(L.slots).map(([k,s])=>[k,s.a])));
  setFrame('#plGoal',goal,L.raw);
  go('play');renderCode();
}
function fill(l,v){return l.code.replace(/⟦(\d+)⟧/g,(m,k)=>v[k]!=null?v[k]:l.slots[k].d)}
function renderCode(){
  const h=esc(L.code).replace(/⟦(\d+)⟧/g,(m,k)=>{
    const has=val[k]!=null;
    return `<button class="slot ${has?'set':''}" data-k="${k}">${has?esc(val[k]):'▢'}</button>`});
  $('#plCode').innerHTML=h;
  $$('#plCode .slot').forEach(b=>b.onclick=ev=>{ev.stopPropagation();openPop(b)});
  setFrame('#plMine',fill(L,val),L.raw);
}
function openPop(btn){
  const k=btn.dataset.k,p=$('#pop');
  p.innerHTML=opts[k].map(o=>`<button data-v="${esc(o).replace(/"/g,'&quot;')}">${esc(o)||'—'}</button>`).join('');
  const r=btn.getBoundingClientRect();
  p.style.left=Math.max(8,Math.min(r.left+scrollX,scrollX+innerWidth-170))+'px';
  p.style.top=(r.bottom+scrollY+6)+'px';
  p.classList.add('on');
  $$('#pop button').forEach(b=>b.onclick=ev=>{ev.stopPropagation();val[k]=opts[k][ $$('#pop button').indexOf(b) ];closePop();renderCode()});
}
function closePop(){$('#pop').classList.remove('on')}
document.addEventListener('click',e=>{if(!e.target.closest('#pop'))closePop()});
function wrongKeys(){return Object.keys(L.slots).filter(k=>val[k]!==L.slots[k].a)}
$('#plCheck').onclick=()=>{
  const w=wrongKeys(),m=$('#plMsg');
  if(w.length){
    att++;
    $$('#plCode .slot').forEach(b=>{if(w.includes(b.dataset.k)){b.classList.add('bad');setTimeout(()=>b.classList.remove('bad'),700)}});
    const empty=w.filter(k=>val[k]==null).length;
    m.className='msg err';m.textContent=empty?`Әлі ${empty} бос орын толтырылмады, ${w.length-empty} жауап қате.`:`${w.length} жауап қате. Қайта қарап көр!`;
    return;
  }
  $$('#plCode .slot').forEach(b=>b.classList.add('good'));
  const pen=att+hints*2,st=pen===0?3:pen<=3?2:1,prev=S.lv[L.id]||0;
  if(st>prev){S.xp+=(st-prev)*10+(prev?0:5);S.lv[L.id]=st}
  save();header();
  const nxt=LEVELS.find(x=>x.id===L.id+1);
  modal(`<h3>Тапсырыс орындалды!</h3><div class="big">${'★'.repeat(st)}${'☆'.repeat(3-st)}</div><p class="note">${esc(L.note)}</p>
   <div class="acts"><button class="btn" data-m="list">Тізім</button>${nxt?'<button class="btn coral" data-m="next">Келесі →</button>':''}</div>`,
   a=>{if(a==='next')openLevel(L.id+1);else go('levels')});
};
$('#plHint').onclick=()=>{
  const w=wrongKeys();if(!w.length)return;
  const k=w[0];val[k]=L.slots[k].a;hints++;renderCode();
  const m=$('#plMsg');m.className='msg';m.textContent='Кеңес қолданылды: бір бос орын толтырылды. Жұлдыз азаяды.';
};
$('#plReset').onclick=()=>{val={};renderCode();$('#plMsg').textContent=''};

function modal(html,cb){
  $('#mcard').innerHTML=html;$('#modal').classList.add('on');
  $$('#mcard [data-m]').forEach(b=>b.onclick=()=>{$('#modal').classList.remove('on');cb&&cb(b.dataset.m)});
}

/* ---------- баг аулау ---------- */
function renderBugs(){
  $('#bgGrid').innerHTML=BUGS.map(b=>{const s=S.bug[b.id]||0;
    return `<button class="lc ${s?'done':''}" data-bg="${b.id}"><span class="n">БАГ ${String(b.id).padStart(2,'0')}</span><b>${b.t}</b><span class="tg">қатені тап</span><span class="st">${stars(s)}</span></button>`}).join('');
  $$('#bgGrid [data-bg]').forEach(b=>b.onclick=()=>openBug(+b.dataset.bg));
}
let B=null,bm=0,bphase=1;
function openBug(id){
  B=BUGS.find(x=>x.id===id);bm=0;bphase=1;
  $('#bpTitle').textContent='БАГ '+B.id+'. '+B.t;$('#bpSym').textContent='Шағым: '+B.sym;
  $('#bpMsg').textContent='';$('#bpMsg').className='msg';$('#bpPH').textContent='Қазіргі нәтиже (қате бар)';
  go('bugplay');drawBug();
}
function drawBug(fixedLine){
  $('#bpStep').textContent=bphase===1?'1-қадам: қате жолды тап':bphase===2?'2-қадам: дұрыс нұсқасын таңда':'Түзетілді';
  $('#bpLines').innerHTML=B.lines.map((t,i)=>{
    const cls=fixedLine===i?'fixed':(bphase===2&&B.bug===i?'pick':'');
    return `<button class="ln ${cls}" data-i="${i}" ${bphase===1?'':'disabled'}><i>${i+1}</i>${esc(fixedLine===i?B.fix[0]:t)}</button>`}).join('');
  if(bphase===1)$$('#bpLines .ln').forEach(b=>b.onclick=()=>{
    const i=+b.dataset.i;
    if(i===B.bug){bphase=2;drawBug();showFixOpts()}
    else{bm++;b.classList.add('bad');setTimeout(()=>b.classList.remove('bad'),600);$('#bpMsg').className='msg err';$('#bpMsg').textContent='Бұл жолда қате жоқ. Тағы көр!'}
  });
  const code=bphase===3?B.lines.map((t,i)=>i===B.bug?B.fix[0]:t).join('\n'):B.lines.join('\n');
  setFrame('#bpFrame',code);
  if(bphase!==2)$('#bpOpts').innerHTML='';
}
function showFixOpts(){
  $('#bpMsg').textContent='';$('#bpMsg').className='msg';
  const o=shuf(B.fix);
  $('#bpOpts').innerHTML=o.map(t=>`<button class="opt">${esc(t.trim())}</button>`).join('');
  $$('#bpOpts .opt').forEach((b,i)=>b.onclick=()=>{
    if(o[i]===B.fix[0]){
      b.classList.add('ok');bphase=3;drawBug(B.bug);
      const st=bm===0?3:bm<=2?2:1,prev=S.bug[B.id]||0;
      if(st>prev){S.xp+=(st-prev)*8+(prev?0:4);S.bug[B.id]=st;save();header()}
      $('#bpPH').textContent='Түзетілген нәтиже';
      const nxt=BUGS.find(x=>x.id===B.id+1);
      modal(`<h3>Баг жойылды!</h3><div class="big">${'★'.repeat(st)}${'☆'.repeat(3-st)}</div><p class="note">${esc(B.why)}</p><div class="acts"><button class="btn" data-m="l">Тізім</button>${nxt?'<button class="btn coral" data-m="n">Келесі →</button>':''}</div>`,
        a=>{if(a==='n')openBug(B.id+1);else go('bugs')});
    }else{bm++;b.classList.add('bad');$('#bpMsg').className='msg err';$('#bpMsg').textContent='Бұл нұсқа қатені түзетпейді. Қайта таңда.'}
  });
}

/* ---------- сынақ ---------- */
let Q=[],qi=0,qs=0,qwrong=[];
function startQuiz(){
  Q=shuf(QUESTIONS).slice(0,15).map(q=>({q:q.q,e:q.e,t:q.t,s:q.s,a:shuf(q.a.map((x,i)=>({x,ok:i===0})))}));
  qi=0;qs=0;qwrong=[];drawQ();
}
function drawQ(){
  const box=$('#qzBox');
  if(qi>=Q.length){
    S.qz.runs++;S.qz.best=Math.max(S.qz.best,qs);save();addXp(qs*2);
    const pct=Math.round(qs/Q.length*100);
    box.innerHTML=`<div class="qcard"><h3 class="qt">Нәтиже: ${qs} / ${Q.length} (${pct}%)</h3><p>${pct>=80?'Керемет! Верстка шебері болуға жақынсың.':pct>=50?'Жаман емес, қателерді қайталап шық.':'Анықтамалық пен тапсырыстарды қайта қарап, тағы көр.'}</p>
    ${qwrong.length?'<h4>Қателер талдауы</h4>'+qwrong.map(w=>`<div class="qe"><b>${esc(w.q)}</b><br>Дұрыс жауап: ${esc(w.a)}<br>${esc(w.e)}</div>`).join(''):''}
    <div class="acts"><button class="btn coral" id="qAgain">Қайта өту</button><button class="btn" data-go="home">Басты бет</button></div></div>`;
    $('#qAgain').onclick=startQuiz;$('#qzProg').textContent='аяқталды';return;
  }
  const q=Q[qi];$('#qzProg').textContent=(qi+1)+' / '+Q.length;
  box.innerHTML=`<div class="qcard"><p class="chip">${q.s} · ${esc(q.t)}</p><h3 class="qt">${esc(q.q)}</h3><div class="qs">${q.a.map((o,i)=>`<button class="qa"><b>${'ABCD'[i]}</b><span>${esc(o.x)}</span></button>`).join('')}</div><div id="qExp"></div></div>`;
  let done=false;
  $$('#qzBox .qa').forEach((b,i)=>b.onclick=()=>{
    if(done)return;done=true;
    const ok=q.a[i].ok;
    if(ok)qs++;else qwrong.push({q:q.q,a:q.a.find(o=>o.ok).x,e:q.e});
    $$('#qzBox .qa').forEach((x,j)=>{if(q.a[j].ok)x.classList.add('ok');else if(j===i)x.classList.add('bad')});
    $('#qExp').innerHTML=`<div class="qe">${esc(q.e||(ok?'Дұрыс!':'Дұрыс жауап жоғарыда белгіленді.'))}</div><div class="acts"><button class="btn coral" id="qNext">${qi+1<Q.length?'Келесі →':'Нәтиже'}</button></div>`;
    $('#qNext').onclick=()=>{qi++;drawQ()};
  });
}

/* ---------- анықтамалық ---------- */
let cxCat='Барлығы';
function renderCodex(){
  const cats=['Барлығы'].concat([...new Set(CODEX.map(c=>c[1]))]);
  $('#cxFilt').innerHTML=cats.map(c=>`<button class="fl ${c===cxCat?'on':''}" data-c="${c}">${c}</button>`).join('');
  $$('#cxFilt .fl').forEach(b=>b.onclick=()=>{cxCat=b.dataset.c;renderCodex()});
  const q=$('#cxSearch').value.trim().toLowerCase();
  const list=CODEX.filter(c=>(cxCat==='Барлығы'||c[1]===cxCat)&&(!q||(c[0]+c[2]+c[3]).toLowerCase().includes(q)));
  $('#cxList').innerHTML=list.map((c,i)=>`<div class="cc"><small>${c[1]}</small><h4>${esc(c[0])}</h4><p>${esc(c[2])}</p><pre>${esc(c[3])}</pre><button class="btn" data-i="${CODEX.indexOf(c)}">Көрсету</button><div class="demo"></div></div>`).join('')||'<p class="sub">Ештеңе табылмады.</p>';
  $$('#cxList .btn').forEach(b=>b.onclick=()=>{
    const d=b.parentNode.querySelector('.demo');
    if(d.firstChild){d.innerHTML='';b.textContent='Көрсету';return}
    const f=document.createElement('iframe');f.sandbox='';f.srcdoc=frameDoc(CODEX[+b.dataset.i][3]);d.appendChild(f);b.textContent='Жасыру';
  });
}
$('#cxSearch').addEventListener('input',renderCodex);

/* ---------- шеберхана ---------- */
const PRE={
 'Визитка':'<style>\n  body { background: #fff3c4; font-family: Georgia, serif; }\n  .card { width: 260px; margin: 20px auto; padding: 18px;\n          border: 3px solid #14142B; background: white; text-align: center; }\n  h2 { color: crimson; margin: 0; }\n</style>\n<div class="card">\n  <h2>Арман</h2>\n  <p>Web-әзірлеуші</p>\n  <a href="#">Байланыс</a>\n</div>',
 'Кесте':'<style>\n  table { border-collapse: collapse; margin: 10px auto; }\n  th { background: #17404E; color: white; }\n  th, td { border: 2px solid #14142B; padding: 8px 14px; }\n</style>\n<table>\n  <tr><th>Пән</th><th>Баға</th></tr>\n  <tr><td>Информатика</td><td>5</td></tr>\n  <tr><td>Математика</td><td>4</td></tr>\n</table>',
 'Форма':'<style>\n  form { width: 260px; margin: 10px auto; padding: 16px; border: 2px solid #14142B; border-radius: 12px; }\n  input { display: block; width: 100%; margin: 6px 0 12px; padding: 6px; }\n  button { padding: 8px 16px; background: #FF5B45; color: white; border: 0; border-radius: 8px; }\n</style>\n<form>\n  <label>Аты</label><input type="text">\n  <label>Құпиясөз</label><input type="password">\n  <button>Кіру</button>\n</form>'
};
function initSandbox(){
  const ta=$('#sbCode');
  if(!ta.value)ta.value=PRE['Визитка'];
  $('#sbPre').innerHTML=Object.keys(PRE).map(k=>`<button>${k}</button>`).join('');
  $$('#sbPre button').forEach(b=>b.onclick=()=>{ta.value=PRE[b.textContent];upd()});
  upd();
}
function upd(){setFrame('#sbFrame',$('#sbCode').value)}
$('#sbCode').addEventListener('input',()=>{clearTimeout(upd.t);upd.t=setTimeout(upd,250)});

header();
})();
