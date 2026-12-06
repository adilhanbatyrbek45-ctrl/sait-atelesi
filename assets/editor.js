/* Жеңіл код редакторы: түсті синтаксис, тегтерді автожабу, Tab, шегініс. */
(function(){
'use strict';
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const sp=(c,s)=>'<span class="hl-'+c+'">'+esc(s)+'</span>';
const VOID=new Set(['br','hr','img','input','meta','link','area','base','col','embed','source','track','wbr']);
function css(src){
  let o='',i=0,inB=false,inV=false;const n=src.length;
  while(i<n){
    if(src.startsWith('/*',i)){const j=src.indexOf('*/',i+2);const e=j<0?n:j+2;o+=sp('c',src.slice(i,e));i=e;continue}
    const ch=src[i];
    if(ch==='{'){inB=true;inV=false;o+=sp('u',ch);i++;continue}
    if(ch==='}'){inB=false;inV=false;o+=sp('u',ch);i++;continue}
    if(!inB){let j=i;while(j<n&&src[j]!=='{'&&!src.startsWith('/*',j))j++;o+=sp('sel',src.slice(i,j));i=j;continue}
    if(/\s/.test(ch)){o+=ch;i++;continue}
    if(ch===';'){inV=false;o+=sp('u',ch);i++;continue}
    if(ch===':'&&!inV){inV=true;o+=sp('u',ch);i++;continue}
    let j=i;while(j<n&&!/[;}]/.test(src[j])&&!(src[j]===':'&&!inV)&&!src.startsWith('/*',j))j++;
    if(j===i)j++;
    o+=sp(inV?'v':'p',src.slice(i,j));i=j;
  }
  return o;
}
function html(src){
  let o='',i=0;const n=src.length;
  while(i<n){
    if(src.startsWith('<!--',i)){const j=src.indexOf('-->',i+4);const e=j<0?n:j+3;o+=sp('c',src.slice(i,e));i=e;continue}
    if(src[i]==='<'&&/[a-zA-Z\/!]/.test(src[i+1]||'')){
      let j=i+1,qch=null;while(j<n){const c=src[j];if(qch){if(c===qch)qch=null}else if(c==='"'||c==="'")qch=c;else if(c==='>')break;j++}
      const raw=src.slice(i,Math.min(j+1,n));
      const m=raw.match(/^<(\/?)([!a-zA-Z][\w-]*)([\s\S]*?)(\/?>?)$/);
      if(!m){o+=esc(raw);i=j+1;continue}
      o+=sp('u','<'+m[1])+sp('t',m[2]);
      o+=m[3].replace(/([^\s=]+)(\s*=\s*)?("[^"]*"?|'[^']*'?|[^\s"']+)?|(\s+)|([\s\S])/g,(all,an,eq,av,ws,other)=>{
        if(ws)return ws;if(other)return esc(other);
        return sp('a',an)+(eq?sp('u',eq):'')+(av?sp('s',av):'')});
      o+=sp('u',m[4]);i=j+1;
      if(!m[1]&&m[2].toLowerCase()==='style'){const k=src.toLowerCase().indexOf('</style',i);const e=k<0?n:k;o+=css(src.slice(i,e));i=e}
      continue;
    }
    let j=src.indexOf('<',i+1);if(j<0)j=n;o+=esc(src.slice(i,j));i=j;
  }
  return o;
}
function makeEditor(host,opt){
  opt=opt||{};
  host.innerHTML='<div class="ed"><pre aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Код редакторы"></textarea></div>';
  const ed=host.firstChild,pre=ed.firstChild,ta=ed.lastChild;
  if(opt.height)ed.style.height=opt.height+'px';
  const paint=()=>{pre.innerHTML=html(ta.value)+'\n '};
  const sync=()=>{pre.scrollTop=ta.scrollTop;pre.scrollLeft=ta.scrollLeft};
  ta.addEventListener('scroll',sync);
  ta.addEventListener('input',e=>{
    if(e.inputType==='insertText'&&e.data==='>'){
      const pos=ta.selectionStart,before=ta.value.slice(0,pos);
      const m=before.match(/<([a-zA-Z][a-zA-Z0-9]*)(\s[^<>]*)?>$/);
      if(m&&!VOID.has(m[1].toLowerCase())&&!/\/\s*>$/.test(m[0])){
        const close='</'+m[1]+'>';
        if(!ta.value.slice(pos).startsWith(close)){ta.setRangeText(close,pos,pos,'start')}
      }
    }
    paint();sync();opt.onInput&&opt.onInput(ta.value);
  });
  ta.addEventListener('keydown',e=>{
    if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();ta.setRangeText('  ',ta.selectionStart,ta.selectionEnd,'end');ta.dispatchEvent(new Event('input'))}
    else if(e.key==='Enter'&&!e.ctrlKey&&!e.metaKey){
      const pos=ta.selectionStart,ls=ta.value.lastIndexOf('\n',pos-1)+1,ind=(ta.value.slice(ls,pos).match(/^\s*/)||[''])[0];
      const prev=ta.value[pos-1],next=ta.value[pos];
      let extra=(prev==='{'||(prev==='>'&&/<[a-zA-Z][^<>]*>$/.test(ta.value.slice(ls,pos))&&!/<\/[^>]*>$/.test(ta.value.slice(ls,pos))))?'  ':'';
      if(extra&&(next==='}'||ta.value.slice(pos,pos+2)==='</')){e.preventDefault();ta.setRangeText('\n'+ind+extra+'\n'+ind,pos,ta.selectionEnd,'start');ta.selectionStart=ta.selectionEnd=pos+1+ind.length+extra.length;ta.dispatchEvent(new Event('input'));return}
      e.preventDefault();ta.setRangeText('\n'+ind+extra,pos,ta.selectionEnd,'end');ta.dispatchEvent(new Event('input'));
    }
    else if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();opt.onSubmit&&opt.onSubmit()}
  });
  const api={get:()=>ta.value,set:v=>{ta.value=v;paint();sync()},focus:()=>ta.focus(),ta};
  api.set(opt.value||'');
  return api;
}
window.ED={makeEditor,html};
})();
