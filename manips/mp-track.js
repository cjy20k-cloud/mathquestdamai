/* ===== Re(con) Math — manipulative practice tracker (mpt v1, 2026-11-23) =====
   Records, for every manipulative (Algebra tiles, Linear graphs, Bearings, ...), each
   practice question a student attempts: which tool and tab it was in, the question,
   whether it was right first time, corrected after a wrong try, or still wrong, and the
   last wrong answer. The teacher dashboard turns this into topics used, right / wrong and
   a proficiency level per student.

   How it works (no per-page wiring needed): the manipulatives all report a check in a
   `.msg` element — class "ok" + "Correct! ..." or class "warn" + "Not yet. ...". This
   script watches those elements, works out which question and tab they belong to, and
   keeps one small record per question in localStorage. Records are flushed to the class
   sheet in one POST (debounced), the same transport and the same name + class-code gate
   as mruse.js, so a class of 30 iPads is a handful of writes — never one per click.

   Nothing is sent until the student has entered their name AND class code.
   Set localStorage 'mpt.off' = '1' on a device to opt it out.

   Pages with a bespoke check can call  MPT.record({text, ok, ans, tab, tabLabel}).
   Any element can carry data-mpq="question text" to name the question around it.
   Test hook: MPT.peek() returns the local store; MPT.flush() sends now. */
(function(){
if(window.MPT) return;

var ENDPOINT='https://script.google.com/macros/s/AKfycbw8Dt3F9oG2PXg3pxHV4tdHS6VeNDLPiqYfS_Olt3QNjIKIn3tKrfno3MWC5MiKtr-I/exec';
var KEY='mathreinf-7Kp29xQ';
var STORE='mpt.v1';
var SUM='mpt.sum.v1';   /* running totals per manipulative and tab, kept for the student's own progress page */
var MAXQ=60;          /* records kept on the device */
var SEND_MAX=30;      /* records per POST */
var FLUSH_MS=4000;

function gi(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
function si(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
function clean(s){ return String(s==null?'':s).replace(/[\s  ]+/g,' ').trim(); }
function hash(s){ var h=5381,i; s=String(s); for(i=0;i<s.length;i++) h=((h<<5)+h+s.charCodeAt(i))|0; return (h>>>0).toString(36); }

/* ---- which tool is this page? ---- */
var file=(String(location.pathname||'').split('/').filter(Boolean).pop()||'index').replace(/\.html?$/i,'');
function toolName(){
  var t=clean(document.title).replace(/\s*[—–|\-]\s*(Math Reinforcement|Re\(con\) Math).*$/i,'');
  return t||file;
}
var qp=null; try{ qp=JSON.parse(new URLSearchParams(location.search).get('qp')||'null'); }catch(e){}
var embedded=!!qp;                         /* opened from a lesson question */

/* ---- which tab is the student on? ---- */
function activeTab(){
  var b=document.querySelector('.tab[aria-selected="true"]');
  var key=b?(b.getAttribute('data-tab')||b.id||clean(b.textContent)):((qp&&qp.tab)||'main');
  var label=b?clean(b.textContent):'';
  return {key:String(key), label:label||'Practice'};
}

/* ---- the question text around a result message ---- */
var QSEL='.qtext,.question,.qbox,.stem,[id$="Q"],[id$="Ask"],[data-mpq]';
/* second pass, for tools that show the problem as an equation / expression rather than a sentence */
var QSEL2='.eqtxt,.big-expr,[id$="qText"],[id$="Expr"],[id$="Eq"],[id$="EqS"]';
function shown(n){ try{ return !n.closest('[hidden]') && n.getClientRects().length>0; }catch(e){ return true; } }
function textOf(n){
  var c=n.cloneNode(true), junk=c.querySelectorAll('.katex-html,svg,script,style,button,input,select');
  for(var i=0;i<junk.length;i++) junk[i].parentNode.removeChild(junk[i]);
  var t=clean(c.getAttribute&&c.getAttribute('data-mpq')||c.textContent);
  return t.length>220?t.slice(0,217)+'...':t;
}
function usable(n){
  if(/^(INPUT|BUTTON|SELECT|TEXTAREA|OPTION|LABEL)$/.test(n.tagName)) return false;
  if(n.closest('.tabs,[role="tablist"],nav,header,button')) return false;
  if(!shown(n)) return false;
  return textOf(n).length>=4;
}
function before(a,b){ return !!(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING); } /* a before b */
var lastQEl=null;
function qText(from){
  var t=qFind(from,QSEL);
  return t||qFind(from,QSEL2);
}
function qFind(from,SEL){
  lastQEl=null;
  var stop=from.closest('.panel[data-panel],[role="tabpanel"],main')||document.body, a=from, named;
  if(from.closest){ named=from.closest('[data-mpq]'); if(named&&named.getAttribute('data-mpq')) return clean(named.getAttribute('data-mpq')).slice(0,220); }
  for(a=from.parentElement; a; a=a.parentElement){
    var els=[].slice.call(a.querySelectorAll(SEL)).filter(function(n){ return n!==from&&!n.contains(from)&&usable(n); });
    if(els.length){
      var pre=els.filter(function(n){ return before(n,from); }), use;
      if(pre.length){
        use=[pre[pre.length-1]];
        if(pre.length>1&&pre[pre.length-2].parentNode===use[0].parentNode) use.unshift(pre[pre.length-2]);
      } else use=[els[0]];
      lastQEl=use[use.length-1];
      var out=[]; use.forEach(function(n){ var t=textOf(n); if(t&&out.indexOf(t)<0) out.push(t); });
      var t=out.join(' ');
      return t.length>220?t.slice(0,217)+'...':t;
    }
    if(a===stop||a===document.body) break;
  }
  return '';
}

/* ---- what the student typed / picked ---- */
function givenAnswer(from,qel){
  var a=from.parentElement, stop=from.closest('.panel[data-panel],[role="tabpanel"],main')||document.body;
  for(; a; a=a.parentElement){
    var inps=[].slice.call(a.querySelectorAll('input,select,textarea')).filter(function(n){
      var ty=(n.type||'').toLowerCase();
      if(ty==='range'||ty==='checkbox'||ty==='hidden'||ty==='button'||ty==='submit'||ty==='color'||ty==='file') return false;
      if(qel&&!before(qel,n)) return false;          /* controls above the question (kind-of-question menus) are not answers */
      return shown(n);
    });
    var vals=[];
    inps.forEach(function(n){
      var ty=(n.type||'').toLowerCase(), v='';
      if(ty==='radio'){ if(n.checked){ var l=n.closest('label'); v=clean(l?l.textContent:n.value); } }
      else if(n.tagName==='SELECT'){ v=n.selectedIndex>0?clean(n.options[n.selectedIndex].text):''; }
      else v=clean(n.value);
      if(v&&vals.indexOf(v)<0) vals.push(v);
    });
    if(vals.length) return vals.slice(0,4).join(', ').slice(0,80);
    if(a===stop||a===document.body) break;
  }
  return '';
}

/* ---- the store: one record per question ---- */
function read(){
  var o=null; try{ o=JSON.parse(gi(STORE)||'null'); }catch(e){}
  if(!o||typeof o!=='object'||!o.q) o={q:{}};
  return o;
}
function write(o){
  var ids=Object.keys(o.q);
  if(ids.length>MAXQ){
    ids.sort(function(x,y){ return (o.q[x].d?1:0)-(o.q[y].d?1:0)||(o.q[x].at||0)-(o.q[y].at||0); });
    ids.slice(0,ids.length-MAXQ).forEach(function(i){ delete o.q[i]; });
  }
  si(STORE,JSON.stringify(o));
}

var SID=Math.random().toString(36).slice(2,6), EPOCH={};   /* a "new question" press starts a new instance */
function bumpEpoch(){ var t=activeTab(); EPOCH[t.key]=(EPOCH[t.key]||0)+1; }

function recordFor(text, tab, mk){
  var key=tab.key, ep=EPOCH[key]||0;
  var iid=(text?hash(file+'|'+key+'|'+text):key+'#')+'.'+SID+ep;
  var o=read(), r=o.q[iid];
  if(!r){
    if(!mk) return null;
    r={i:iid,tool:file,tn:toolName(),tab:key,tb:tab.label,t:text,w:0,ok:0,s:0,h:0,a:'',e:embedded?1:0,at:0};
  }
  return {o:o,r:r};
}
/* ---- running totals (never pruned): r right first time, c corrected or helped, w not yet right.
   Same rule as the class sheet, so the student's page and the teacher's dashboard agree. ---- */
function readSum(){
  var o=null; try{ o=JSON.parse(gi(SUM)||'null'); }catch(e){}
  if(!o||typeof o!=='object'||!o.t) o={t:{}};
  return o;
}
function stat(r){ return r.ok?((r.w>0||r.s)?'c':'r'):'w'; }
function account(r,sum){
  var now=stat(r); if(r.sc===now) return false;
  var T=sum.t[r.tool]||(sum.t[r.tool]={tn:r.tn,r:0,c:0,w:0,at:0,tabs:{}});
  var B=T.tabs[r.tab]||(T.tabs[r.tab]={tb:r.tb,r:0,c:0,w:0});
  if(r.sc){ T[r.sc]=Math.max(0,(T[r.sc]|0)-1); B[r.sc]=Math.max(0,(B[r.sc]|0)-1); }
  T[now]=(T[now]|0)+1; B[now]=(B[now]|0)+1;
  T.tn=r.tn||T.tn; B.tb=r.tb||B.tb; T.at=Math.max(T.at||0,r.at||0);
  r.sc=now; return true;
}
function seedSum(){      /* a device that already holds records from before the totals existed */
  if(gi(SUM)!==null) return;
  var o=read(), sum=readSum(), changed=false;
  Object.keys(o.q).forEach(function(i){ if(account(o.q[i],sum)) changed=true; });
  si(SUM,JSON.stringify(sum)); if(changed) write(o);
}
function touch(c){
  c.r.at=Date.now(); c.r.d=1;
  var sum=readSum(); if(account(c.r,sum)) si(SUM,JSON.stringify(sum));
  c.o.q[c.r.i]=c.r; write(c.o); schedule();
}
seedSum();

/* ---- event handling ---- */
var OK=/^\s*(✔|✓|☑|correct|all correct|well done|yes\b|right\b|great|excellent|perfect|nice|spot on|exactly|brilliant|completed|that'?s right|you (got|found|solved))/i;
var NOTOK=/^\s*(so far|good so far|already solved|keep going)/i;
var BAD=/^\s*(✗|✘|✖|×|❌|not (yet|quite|right|correct|all|enough|the|a )|incorrect|nearly|almost|try again|oops|wrong|look again|look at the graph again|one of your|[a-z]\s+is right|the gradient (is right|in your|should)|that('?s| is) not|too (big|small|high|low|many|few|long|short)|no[,.!]|your (answer|value|line|curve|x|y|m|c))/i;

function onResult(el){
  var txt=clean(el.textContent), cls=' '+(el.className&&el.className.baseVal!==undefined?el.className.baseVal:el.className)+' ';
  if(!txt||/\shint\s/.test(cls)) return;
  var kind=null;
  if(/\sok\s/.test(cls)&&OK.test(txt)&&!NOTOK.test(txt)) kind='ok';
  else if(/\s(warn|bad|err|wrong)\s/.test(cls)&&BAD.test(txt)) kind='bad';
  if(!kind) return;
  note(el,kind);
}
function note(from,kind,extra){
  if(gi('mpt.off')==='1') return;
  extra=extra||{};
  var tab=extra.tab||activeTab();
  var text=extra.text!=null?clean(extra.text):qText(from), qel=extra.text!=null?null:lastQEl;
  var c=recordFor(text,tab,true);
  if(kind==='ok'){ c.r.ok=1; }
  else{ c.r.ok=0; c.r.w=(c.r.w||0)+1; c.r.a=(extra.ans!=null?clean(extra.ans):givenAnswer(from,qel)).slice(0,80); }
  touch(c);
}

var timers=new WeakMap();
function pending(el){
  if(!el||el.nodeType!==1) return;
  var m=el.closest?el.closest('.msg'):null;
  if(!m) return;
  clearTimeout(timers.get(m));
  timers.set(m,setTimeout(function(){ try{ onResult(m); }catch(e){} },40));
}
function scan(node){
  if(!node||node.nodeType!==1) return;
  if(node.matches&&node.matches('.msg')) pending(node);
  else if(node.querySelectorAll){ var l=node.querySelectorAll('.msg'); for(var i=0;i<l.length&&i<8;i++) pending(l[i]); }
}
function boot(){
  try{
    new MutationObserver(function(recs){
      for(var i=0;i<recs.length;i++){
        var r=recs[i];
        if(r.type==='characterData') pending(r.target.parentNode);
        else if(r.type==='attributes') pending(r.target);
        else{
          pending(r.target);
          for(var j=0;j<r.addedNodes.length;j++) scan(r.addedNodes[j]);
        }
      }
    }).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class']});
  }catch(e){}
  /* "new question" starts a fresh instance; "show the working" marks the question as helped */
  document.addEventListener('click',function(e){
    var b=e.target&&e.target.closest?e.target.closest('button,[role="button"]'):null;
    if(!b) return;
    var t=clean(b.textContent), id=b.id||'';
    if(/(^|\s)(↻\s*)?(new|another|next|shuffle|random|generate)\b/i.test(t)||/(New|Next|Another)$/.test(id)){ bumpEpoch(); return; }
    if(/show (the |me the )?(working|solution|answer|steps|me)|reveal|plot it for me|solve it for me/i.test(t)){
      if(gi('mpt.off')==='1') return;
      var tab=activeTab(), c=recordFor(qText(b),tab,true);
      if(!c.r.ok){ c.r.s=1; touch(c); }
    } else if(/\bhint\b/i.test(t)){
      var tab2=activeTab(), c2=recordFor(qText(b),tab2,true);
      if(c2.r.h<9){ c2.r.h++; touch(c2); }
    }
  },true);
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();

/* ---- send ---- */
function who(){
  var name=(gi('quizpage.studentName')||'').trim(), cc=(gi('mlprog.classCode')||'').trim();
  return (name&&cc)?{name:name,classCode:cc}:null;
}
function send(body,beacon){
  if(!ENDPOINT||ENDPOINT.indexOf('PASTE_')===0) return false;
  try{
    if(beacon&&navigator.sendBeacon) return navigator.sendBeacon(ENDPOINT,new Blob([body],{type:'text/plain;charset=utf-8'}));
    fetch(ENDPOINT,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:body}).catch(function(){});
    return true;
  }catch(e){ return false; }
}
function flush(beacon){
  if(gi('mpt.off')==='1') return;
  var o=read(), ids=Object.keys(o.q).filter(function(i){ return o.q[i].d; });
  if(!ids.length) return;
  var w=who(); if(!w) return;                       /* no name / class yet: keep accruing */
  ids.sort(function(x,y){ return (o.q[x].at||0)-(o.q[y].at||0); });
  ids=ids.slice(-SEND_MAX);
  var items=ids.map(function(i){ var r=o.q[i];
    return {id:r.i,tool:r.tool,tn:r.tn,tab:r.tab,tb:r.tb,t:r.t,w:r.w|0,ok:r.ok?1:0,s:r.s?1:0,h:r.h|0,a:r.a||'',e:r.e?1:0,at:r.at}; });
  var ok=send(JSON.stringify({action:'mpput',key:KEY,classCode:w.classCode,name:w.name,items:items}),beacon);
  if(ok){ ids.forEach(function(i){ delete o.q[i].d; }); write(o); }
}
var tm=null;
function schedule(){ clearTimeout(tm); tm=setTimeout(function(){ flush(false); },FLUSH_MS); }
document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='hidden') flush(true); });
window.addEventListener('pagehide',function(){ flush(true); });
setTimeout(function(){ flush(false); },5000);       /* a device that was offline / nameless reports on the next load */

window.MPT={
  peek:function(){ return read(); },
  summary:function(){ return readSum(); },
  flush:function(){ flush(false); },
  record:function(o){            /* bespoke checks: MPT.record({text,ok,ans,tab,tabLabel}) */
    o=o||{}; var t=o.tab?{key:String(o.tab),label:o.tabLabel||String(o.tab)}:o.tabLabel?{key:'main',label:o.tabLabel}:activeTab();
    note(document.body,o.ok?'ok':'bad',{text:o.text||'',ans:o.ans||'',tab:t});
  },
  newQuestion:bumpEpoch,
  ctx:function(el){ return {q:qText(el),tab:activeTab()}; }      /* test hook */
};
})();
