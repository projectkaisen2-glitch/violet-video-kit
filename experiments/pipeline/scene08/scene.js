/* Same material and event schedule; legacy math vs paused GSAP motion. Experimental. */
(() => {
 const D=window.SCENE_DATA,C=D.config.cues,Q=new URLSearchParams(location.search);
 const V=Q.get('fmt')==='v',variant=Q.get('tech')||'improved',legacy=variant==='legacy';
 if(!['legacy','improved'].includes(variant))throw new Error('Unknown technique');
 const $=id=>document.getElementById(id),stage=$('stage'),source=$('source');if(V)stage.classList.add('v');
 const cl=x=>Math.max(0,Math.min(1,x)),P=(t,a,b)=>cl((t-a)/(b-a));
 // Existing editorial E.io/eio polynomial, without wall-clock drift or grain.
 const eio=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
 const motion=VioletMotion.scene();const states={focus:0,move:0,park:0,intro:0,causeMove:0,proof:0,empty:0,error:0,denom:0};
 const track=(key,a,b,ease='power3.inOut')=>motion.track(a,b-a,{p:0},{p:1},v=>states[key]=v.p,ease);
 track('intro',0,C.crash);track('causeMove',C.crash+.18,C.cause);
 track('focus',C.cursor_start,C.guard);track('move',C.cursor_start,C.cursor_end);track('park',C.cursor_end,C.guard);
 track('proof',C.cause,C.cause+.32);track('empty',C.empty,C.empty+.18,'power2.out');
 track('error',C.crash,C.crash+.18,'power2.out');track('denom',C.cause,C.cause+.22,'power2.out');
 let lastIndex=-1;
 function rangeRect(line,start,end){
  const walker=document.createTreeWalker(line,NodeFilter.SHOW_TEXT);let pos=0,node,r=document.createRange(),started=false;
  while(node=walker.nextNode()){
   const next=pos+node.textContent.length;
   if(!started && start<=next){r.setStart(node,Math.max(0,start-pos));started=true;}
   if(started && end<=next){r.setEnd(node,Math.max(0,end-pos));return r.getBoundingClientRect();}pos=next;
  }
  return line.getBoundingClientRect();
 }
 function textRect(line,text){const i=line.textContent.indexOf(text);if(i<0)throw new Error('Missing text '+text);return rangeRect(line,i,i+text.length);}
 function outline(el,rect,amount,opacity=1){
  const base=$('editor').getBoundingClientRect();Object.assign(el.style,{left:(rect.x-base.x-5)+'px',top:(rect.y-base.y-3)+'px',width:(rect.width+10)+'px',height:(rect.height+6)+'px',opacity:amount>0?opacity:0,clipPath:`inset(0 ${(1-amount)*100}% 0 0)`});
 }
 function prefixCount(t){
  if(t<C.guard)return 0;
  if(t<C.case)return Math.max(5,Math.floor(5+(D.guardLength-2-5)*P(t,C.guard,C.case)));
  if(t<C.return)return D.guardLength+8;
  if(t<C.zero)return D.guardLength+Math.floor(9+6*P(t,C.return,C.zero));
  return D.guardLength+D.returnLength;
 }
 function R(t){
  t=Math.max(0,Math.min(D.config.duration,t));
  if(legacy){
   states.intro=eio(P(t,0,C.crash));states.causeMove=eio(P(t,C.crash+.18,C.cause));
   states.focus=eio(P(t,C.cursor_start,C.guard));states.move=eio(P(t,C.cursor_start,C.cursor_end));states.park=eio(P(t,C.cursor_end,C.guard));
   states.proof=eio(P(t,C.cause,C.cause+.32));states.empty=eio(P(t,C.empty,C.empty+.18));states.error=eio(P(t,C.crash,C.crash+.18));states.denom=eio(P(t,C.cause,C.cause+.22));
  }else motion.render(t);
  const n=prefixCount(t);if(n!==lastIndex){source.innerHTML=D.states[n];lastIndex=n;}
  const dpr=V?1:4/3,snap=n=>Math.round(n*dpr)/dpr;
  source.style.transform='none';source.style.left=snap(states.focus*(V?-1:-5))+'px';source.style.top=snap((V?58:30)+states.focus*(V?12:4))+'px';
  const editing=t>=C.guard && t<C.save;const done=t>=C.zero;
  $('dirty').style.visibility=editing?'visible':'hidden';$('dirty').style.opacity=1;$('saved').style.visibility=t>=C.save?'visible':'hidden';$('saved').style.opacity=1;
  $('inspect').style.opacity=1;$('inspect').style.visibility=t>=C.cause && t<C.cursor_start?'visible':'hidden';
  $('inspect').style.transform='none';$('inspect').style.clipPath=`inset(0 ${(1-states.proof)*100}% 0 0)`;
  $('terminal').style.filter='none';
  const lines=[...source.querySelectorAll('.line')];const division=lines.at(-1);
  const denom=textRect(division,'len(values)');const input=$('emptyArg').getBoundingClientRect();
  const exception=[...document.querySelectorAll('.term-line')].find(l=>l.textContent.includes('ZeroDivisionError'));
  const err=textRect(exception,'ZeroDivisionError: division by zero');
  outline($('denomOutline'),denom,t<C.cursor_start?states.denom:0);
  outline($('emptyOutline'),input,t<C.cause?states.empty:0);
  outline($('errorOutline'),err,t<C.cursor_start?states.error:0);
  // Cursor follows actual DOM text geometry in both layouts and at any seek order.
  const targetLine=lines[Math.min(t<C.case?1:2,lines.length-1)];
  const cursorCol=t<C.guard?4:t<C.case?Math.min(n,targetLine.textContent.length):t<C.return?8:t<C.zero?Math.min(n-D.guardLength,targetLine.textContent.length):16;
  const target=rangeRect(targetLine,Math.max(0,cursorCol-1),Math.max(0,cursorCol-1));
  const stageRect=stage.getBoundingClientRect();const dest=[target.x-stageRect.x+6,target.y-stageRect.y+12];
  const initial=V?[985,1510]:[1690,880];
  const errorPoint=[err.x-stageRect.x+err.width*.65,err.bottom-stageRect.y+8];
  const causePoint=[denom.right-stageRect.x+7,denom.bottom-stageRect.y+7];
  const introPoint=[initial[0]+(errorPoint[0]-initial[0])*states.intro,initial[1]+(errorPoint[1]-initial[1])*states.intro];
  const start=[introPoint[0]+(causePoint[0]-introPoint[0])*states.causeMove,introPoint[1]+(causePoint[1]-introPoint[1])*states.causeMove];const m=states.move;
  let x=start[0]+(dest[0]-start[0])*m,y=start[1]+(dest[1]-start[1])*m;
  if(!legacy)y-=Math.sin(Math.PI*m)*(V?70:38);
  const park=V?[985,443]:[1690,370];
  if(t>=C.cursor_end){x=dest[0]+(park[0]-dest[0])*states.park;y=dest[1]+(park[1]-dest[1])*states.park;}
  x=snap(x);y=snap(y);$('cursor').style.transform='none';$('cursor').style.left=x+'px';$('cursor').style.top=y+'px';
  const area=$('codeArea').getBoundingClientRect();
  const caretLine=lines[Math.min(t<C.case?1:2,lines.length-1)];
  const caretCol=t<C.guard?4:t<C.case?Math.min(n,caretLine.textContent.length):t<C.return?8:t<C.zero?Math.min(n-D.guardLength,caretLine.textContent.length):16;
  const car=rangeRect(caretLine,caretCol,caretCol);
  Object.assign($('caret').style,{left:(car.x-area.x)+'px',top:(car.y-area.y+5)+'px',visibility:editing && Math.floor(t*2)%2===0?'visible':'hidden',opacity:1});
  $('position').textContent=`Ln ${t<C.case?2:3}, Col ${caretCol+1}`;
  window.VIOLET_STATE={t,variant,format:V?'v':'h',source:D.sources[n],prefix:n,typing:editing,
   failure:exception.textContent.trim(),denominator:denom.toJSON(),error:err.toJSON(),input:input.toJSON(),
   hold:t>=C.hold,sourceFont:parseFloat(getComputedStyle(source.querySelector('pre')).fontSize),
   errorFont:parseFloat(getComputedStyle(exception).fontSize),actualValues:D.actualValues,
   triggers:{empty:t>=C.empty,crash:t>=C.crash,cause:t>=C.cause,guard:t>=C.guard,case:t>=C.case,return:t>=C.return,zero:t>=C.zero}};
  gsap.ticker.sleep();
 }
 window.R=R;window.END=D.config.duration;window.SCENE_VARIANT=variant;
 document.fonts.ready.then(()=>{R(0);window.READY=true});
})();
