/* Shared helpers for the Math Tools manipulatives. */
(function(){
'use strict';
var NS='http://www.w3.org/2000/svg';
var MT=window.MT={};
MT.$=function(id){return document.getElementById(id);};
MT.MINUS='−';
MT.sg=function(n){return n<0?MT.MINUS+(-n):''+n;};
MT.ri=function(a,b){return a+Math.floor(Math.random()*(b-a+1));};
MT.el=function(n,a,t){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);if(t!=null)e.textContent=t;return e;};
MT.clear=function(svg){while(svg.firstChild)svg.removeChild(svg.firstChild);};
MT.num=function(id,lo,hi,dflt){var v=parseFloat(MT.$(id).value);if(isNaN(v))v=dflt;return Math.max(lo,Math.min(hi,v));};
MT.qp=function(){try{return JSON.parse(new URLSearchParams(location.search).get('qp')||'null');}catch(e){return null;}};
/* Embedded in a question: hide the tool's own answers/results until the student asks for the working. */
MT.qHide=function(){
  var q=MT.qp();if(!q)return;document.body.classList.add('mt-q');
  [].forEach.call(document.querySelectorAll('input[id*="Ans"]'),function(i){var r=i.closest('.row');if(r)r.style.display='none';});
  [].forEach.call(document.querySelectorAll('button[id$="New"],button[id$="Help"],button[id$="Hint"]'),function(b){b.style.display='none';});
  var b=document.createElement('button');b.type='button';b.className='btn mt-reveal-btn';b.textContent='Show the working';
  b.onclick=function(){var on=document.body.classList.toggle('mt-reveal');b.textContent=on?'Hide the working':'Show the working';document.dispatchEvent(new Event('mt-reveal'));};/*mt-reveal-ev*/
  var w=document.querySelector('.wrap');if(w)w.insertBefore(b,w.firstChild);
};
MT.round=function(x,d){var p=Math.pow(10,d||0);return Math.round(x*p+1e-9)/p;};
/* tabs: buttons .tab[data-tab=k], panels .panel[data-panel=k]; ?embed=1&tabs=a,b limits them */
MT.tabs=function(){
  var btns=[].slice.call(document.querySelectorAll('.tab[data-tab]')),qp=MT.qp();
  function show(k){btns.forEach(function(b){b.setAttribute('aria-selected',b.dataset.tab===k);});
    [].forEach.call(document.querySelectorAll('.panel[data-panel]'),function(p){p.hidden=p.dataset.panel!==k;});}
  btns.forEach(function(b){b.onclick=function(){show(b.dataset.tab);};});
  var p=new URLSearchParams(location.search);
  if(qp&&qp.tab&&btns.some(function(b){return b.dataset.tab===qp.tab;})){
    var h0=document.querySelector('header .homebtn');if(h0)h0.style.display='none';
    btns.forEach(function(b){if(b.dataset.tab!==qp.tab)b.style.display='none';});document.querySelector('.tabs').style.display='none';show(qp.tab);return;
  }
  if(p.get('embed')==='1'){
    var h=document.querySelector('header .homebtn');if(h)h.style.display='none';
    var want=(p.get('tabs')||'').split(',').filter(function(k){return btns.some(function(b){return b.dataset.tab===k;});});
    if(want.length){btns.forEach(function(b){if(want.indexOf(b.dataset.tab)<0)b.style.display='none';});
      if(want.length===1)document.querySelector('.tabs').style.display='none';show(want[0]);return;}
  }
  show(btns[0].dataset.tab);
};
/* simple answer checker: input id, button id, result id, getter for the answer(s), tolerance */
MT.checker=function(inp,btn,res,get,hint){
  MT.$(btn).onclick=function(){
    var r=MT.$(res),x=MT.$(inp).value.replace(/\s/g,'').replace(/−/g,'-');
    if(x===''){r.textContent='Type your answer first.';r.className='msg warn';return;}
    var a=get(),ok=false,v=parseFloat(x);
    [].concat(a.v).forEach(function(w){if(typeof w==='string'?x===w:Math.abs(v-w)<(a.tol||1e-6))ok=true;});
    if(ok){r.textContent='Correct! '+a.show;r.className='msg ok';}
    else{r.textContent=a.hint||hint||'Not yet. Try again.';r.className='msg warn';}
  };
};
/* ---- shared helpers for the guided tools: reveal, answers, and a step-by-step checker ---- */
MT.pick=function(a){return a[Math.floor(Math.random()*a.length)];};
/* a vertical fraction (a over b); a and b may themselves be fractions */
MT.fr=function(a,b){return '<span class="fr"><span>'+a+'</span><span>'+b+'</span></span>';};
window.FR=MT.fr;
/* plain text, unless it holds a fraction made with MT.fr (then it is shown as HTML) */
MT.setH=function(e,t){if(/class="fr"/.test(t))e.innerHTML=t;else e.textContent=t;};
MT.plain=function(t){return String(t).replace(/<\/span><span>/g,' over ').replace(/<[^>]*>/g,'').replace(/"/g,'&quot;');};
MT.msg=function(id,t,c){var e=MT.$(id);if(!e)return;MT.setH(e,t);e.className='msg'+(c?' '+c:'');};
MT.parse=function(raw){var s=String(raw).replace(/[\s°$,%]/g,'').replace(/[−–]/g,'-'),f=/^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(s);if(f)return +f[2]?parseFloat(f[1])/parseFloat(f[2]):null;return /^-?(\d+\.?\d*|\.\d+)$/.test(s)?parseFloat(s):null;};
MT.inQ=function(){return !!MT.qp();};
MT.showAns=function(){return !MT.inQ()||document.body.classList.contains('mt-reveal');};
MT.reveal=[];document.addEventListener('mt-reveal',function(){MT.reveal.forEach(function(f){f();});});
/* a list of numbered answer boxes with a coach, per-box feedback, hints and a worked solution.
   build() returns {steps:[{label,sub,ans,tol,hint,choice?,text?}], final, facts, work, draw(showAnswers)}.
   Elements: <pre>Steps, <pre>Coach, <pre>Chk, <pre>Hint, <pre>Show, <pre>Res, <pre>Work (and <pre>Msg for the facts). */
MT.Stepper=function(pre,build){
  var $=MT.$,S={G:null,rv:false};
  S.go=function(keep){
    var G=S.G=build();if(!keep)S.rv=false;
    if(!keep){
      var h='';G.steps.forEach(function(s,i){
        var inp=s.choice?'<select id="'+pre+'s'+i+'" aria-label="'+MT.plain(s.label)+'"><option value="">choose…</option>'+s.choice.map(function(c){return '<option>'+c+'</option>';}).join('')+'</select>':'<input type="text" id="'+pre+'s'+i+'" autocomplete="off" aria-label="'+MT.plain(s.label)+'"'+(s.ph?' placeholder="'+s.ph+'"':'')+'>';
        h+='<div class="nm">'+(i+1)+'. '+s.label+(s.sub?'<small>'+s.sub+'</small>':'')+'</div>'+inp+'<span class="mk" id="'+pre+'m'+i+'"></span>';});
      $(pre+'Steps').innerHTML=h;MT.msg(pre+'Res','');$(pre+'Work').hidden=true;
    }
    if(G.draw)G.draw(MT.inQ()?MT.showAns():S.rv);
    if($(pre+'Msg'))$(pre+'Msg').innerHTML=G.facts||'';
    S.coach();
  };
  function ok(s,raw){
    if(raw===''||raw==null)return null;
    if(s.choice)return String(raw)===String(s.ans);
    if(s.text!=null)return String(raw).trim().toLowerCase().replace(/\s+/g,'')===String(s.text).toLowerCase().replace(/\s+/g,'');
    var x=MT.parse(raw);return x!==null&&Math.abs(x-s.ans)<=s.tol;
  }
  S.done=function(){return S.G.steps.map(function(s,i){return ok(s,$(pre+'s'+i).value)===true;});};
  S.coach=function(){
    var d=S.done(),cur=d.indexOf(false);if(cur<0)cur=S.G.steps.length;
    var dots='';S.G.steps.forEach(function(s,i){dots+='<span class="mt-dot'+(i<cur?' done':i===cur?' now':'')+'">'+(i<cur?'✓':i+1)+'</span>';});
    $(pre+'Coach').innerHTML='<div class="mt-dots">'+dots+'</div>'+(cur>=S.G.steps.length?'<b>All steps done.</b> '+(S.G.final||''):'<b>Step '+(cur+1)+'.</b> '+S.G.steps[cur].label+(S.G.steps[cur].sub?': '+S.G.steps[cur].sub:'')+'.');
  };
  $(pre+'Chk').onclick=function(){
    var bad=null,any=false,all=true;
    S.G.steps.forEach(function(s,i){var inp=$(pre+'s'+i),r=ok(s,inp.value);
      if(r===null){inp.className='';$(pre+'m'+i).textContent='';all=false;return;}
      any=true;inp.className=r?'ok':'bad';$(pre+'m'+i).textContent=r?'✓':'✗';$(pre+'m'+i).style.color=r?'#2b8a3e':'#c92a2a';if(!r){all=false;if(!bad)bad=s.hint;}});
    if(!any){MT.msg(pre+'Res','Fill in step 1 first.','warn');S.coach();return;}
    if(bad)MT.msg(pre+'Res','Not yet. '+bad,'warn');
    else if(all){MT.msg(pre+'Res','','ok');$(pre+'Res').className='msg ok';MT.setH($(pre+'Res'),'Correct! '+(S.G.final||''));S.rv=true;S.go(true);}
    else MT.msg(pre+'Res','So far so good. Keep going with the empty steps.','ok');
    S.coach();
  };
  $(pre+'Hint').onclick=function(){var d=S.done(),cur=d.indexOf(false);if(cur<0){MT.msg(pre+'Res','All steps are right.','ok');return;}MT.msg(pre+'Res','Hint: '+S.G.steps[cur].hint,'warn');};
  $(pre+'Show').onclick=function(){S.rv=true;S.go(true);$(pre+'Work').innerHTML=S.G.work||'';$(pre+'Work').hidden=false;};
  MT.reveal.push(function(){S.go(true);});
  return S;
};
})();
