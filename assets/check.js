/* Нәтиже бойынша тексеру: кодты жасырын iframe-де ашып, әр элементтің есептелген стилін салыстырады. */
(function(){
'use strict';
const BASE='<!doctype html><meta charset="utf-8"><style>body{font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;margin:12px;color:#222}</style>';
function baseTag(){return '<base href="'+location.href.replace(/[#?].*$/,'').replace(/[^\/]*$/,'')+'">'}
function doc(code,raw){
  if(!raw)return BASE+baseTag()+code;
  if(/<head[^>]*>/i.test(code))return code.replace(/<head[^>]*>/i,m=>m+baseTag());
  return baseTag()+code;
}
const PROPS=['color','backgroundColor','backgroundImage','backgroundRepeat','fontSize','fontWeight','fontStyle','fontFamily','textDecorationLine','textAlign','textTransform','display','position','float','clear','listStyleType','borderTopStyle','borderTopWidth','borderTopColor','borderTopLeftRadius','cursor','zIndex','justifyContent','alignItems','borderCollapse','lineHeight','verticalAlign','visibility','paddingTop','paddingLeft','marginTop','marginLeft'];
const HUMAN={color:'мәтін түсі',backgroundColor:'фон түсі',backgroundImage:'фон суреті',backgroundRepeat:'фонның қайталануы',fontSize:'қаріп өлшемі',fontWeight:'қалыңдығы',fontStyle:'көлбеулігі',fontFamily:'қаріп түрі',textDecorationLine:'сызылуы',textAlign:'тураланымы',textTransform:'әріп регистрі',display:'display',position:'position',float:'float',clear:'clear',listStyleType:'маркер түрі',borderTopStyle:'жиек түрі',borderTopWidth:'жиек ені',borderTopColor:'жиек түсі',borderTopLeftRadius:'бұрыш радиусы',cursor:'меңзер',zIndex:'z-index',justifyContent:'justify-content',alignItems:'align-items',borderCollapse:'border-collapse',lineHeight:'жол аралығы',verticalAlign:'индекс (sub/sup)',visibility:'көрінуі',paddingTop:'ішкі бос орын',paddingLeft:'ішкі бос орын',marginTop:'сыртқы шегініс',marginLeft:'сыртқы шегініс',w:'ені',h:'биіктігі',x:'орны',y:'орны',text:'мәтіні',attr:'атрибуттары'};
const r2=v=>Math.round(v/2)*2;
function base(u){return (u||'').replace(/^url\(["']?/,'').replace(/["']?\)$/,'').split('/').pop()}
function attrs(el){
  const t=el.tagName.toLowerCase(),a=[];
  if(t==='input')a.push((el.getAttribute('type')||'text').toLowerCase());if(t==='button')a.push(el.type);
  if(t==='img')a.push(base(el.getAttribute('src')),el.getAttribute('width')||'',el.getAttribute('alt')!=null?'alt':'');
  if(t==='a')a.push(el.hasAttribute('href')?'href':'',el.getAttribute('target')||'');
  if(t==='td'||t==='th')a.push(el.colSpan,el.rowSpan);
  if(t==='ol')a.push(el.getAttribute('type')||'');
  if(t==='audio'||t==='video')a.push(el.controls?'c':'',base(el.getAttribute('src')));
  if(t==='textarea')a.push(el.rows);
  if(t==='label')a.push(el.htmlFor||'');
  if(t==='input'&&el.name)a.push('n:'+el.name);
  return a.join('|');
}
function sig(d){
  const out={head:[],els:[]};
  out.head.push({tag:'!doctype',text:d.doctype?d.doctype.name:''});
  out.head.push({tag:'title',text:d.title||''});
  [...d.head.children].forEach(e=>{const t=e.tagName.toLowerCase();if(t==='style'&&!e.textContent.includes('system-ui,-apple'))out.head.push({tag:'style',text:''});
    if(t==='meta'||t==='link')out.head.push({tag:t,text:[e.getAttribute('charset'),e.getAttribute('rel'),e.getAttribute('href')].filter(Boolean).join(' ')})});
  const w=d.defaultView;
  [d.body].concat([...d.body.querySelectorAll('*')]).forEach(el=>{
    const t=el.tagName.toLowerCase();if(t==='style'||t==='script'||t==='link'||t==='meta')return;
    const cs=w.getComputedStyle(el),p={};
    PROPS.forEach(k=>{let v=cs[k];if(k==='backgroundImage')v=base(v);if(k==='fontWeight')v=(+v>=600)?'b':'n';if(k==='fontFamily')v=v.split(',')[0].replace(/["']/g,'').trim().toLowerCase();p[k]=v});
    const b=el.getBoundingClientRect();
    let text='';el.childNodes.forEach(n=>{if(n.nodeType===3)text+=n.nodeValue});
    out.els.push({tag:t,text:text.replace(/\s+/g,' ').trim(),attr:attrs(el),p,w:r2(b.width),h:r2(b.height),x:r2(b.left),y:r2(b.top)});
  });
  return out;
}
let q=Promise.resolve(),n=0;
function render(code,raw){
  const f=document.getElementById('probe');
  q=q.then(()=>new Promise(res=>{
    let done=false;const fin=()=>{if(done)return;done=true;setTimeout(()=>{try{res(sig(f.contentDocument))}catch(e){res(null)}},30)};
    f.onload=fin;setTimeout(fin,2500);
    f.srcdoc=doc(code,raw)+'\n<!--'+(++n)+'-->';
  }));
  return q;
}
function same(a,b){return !!a&&!!b&&JSON.stringify(a)===JSON.stringify(b)}
function pairScore(g,u){
  let tot=0,ok=0;const diff=[];
  const chk=(k,eq)=>{tot++;if(eq)ok++;else diff.push(k)};
  chk('text',g.text===u.text);chk('attr',g.attr===u.attr);
  PROPS.forEach(k=>chk(k,g.p[k]===u.p[k]));
  ['w','h','x','y'].forEach(k=>chk(k,Math.abs(g[k]-u[k])<=6));
  return {s:ok/tot,diff};
}
function similarity(G,U,raw){
  const useH=raw||!G.els.some(e=>e.tag!=='body');const ge=(useH?G.head:[]).map(h=>({...h,head:1})).concat(G.els),ue=(useH?U.head:[]).map(h=>({...h,head:1})).concat(U.els);
  const used=new Set();let sum=0;const missing=[],diffs=[];
  ge.forEach(g=>{
    let best=-1,bi=-1,bd=null;
    ue.forEach((u,i)=>{if(used.has(i)||u.tag!==g.tag)return;
      const r=g.head?{s:g.text===u.text?1:.3,diff:g.text===u.text?[]:['text']}:pairScore(g,u);
      if(r.s>best){best=r.s;bi=i;bd=r.diff}});
    if(bi<0){missing.push(g.tag);return}
    used.add(bi);sum+=best;
    if(best<.999)diffs.push({tag:g.tag,props:[...new Set(bd.map(k=>HUMAN[k]||k))].slice(0,3)});
  });
  const extra=ue.filter((u,i)=>!used.has(i)).map(u=>u.tag);
  const denom=Math.max(ge.length,ue.length)||1;
  return {pct:Math.round(sum/denom*100),missing,extra,diffs};
}
window.ATC={doc,render,same,similarity,sig};
})();
