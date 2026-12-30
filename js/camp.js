import { calmMs, calmMode } from './calm-motion.js';

// Slot zero is the friend in front. Keep the arrangement while this group is on screen.
let group, arrangement;
const center = b => {
  const r = b.getBoundingClientRect();
  return {x:r.left+r.width/2, y:r.top+r.height/2, size:b.offsetWidth};
};
const clamp = (x,lo,hi) => Math.min(hi,Math.max(lo,x));

export function arrangeFriends(camp) {
  const friends = [...camp.querySelectorAll('button')];
  const signature = JSON.stringify(friends.map(b=>b.dataset.fib || b.id || 'guest'));
  const slots = friends.length===5 ? [50,30,70,10,90] : friends.length===4 ? [39,63,15,86] :
    friends.length===3 ? [48,21,76] : [43,74,16,90];
  if (group !== signature) {
    group = signature;
    arrangement = friends.map((_,i)=>i);
  }
  function place(b,slot) {
    arrangement[friends.indexOf(b)] = slot;
    b.dataset.slot = slot;
    b.style.left = slots[slot]+'%';
  }
  friends.forEach((b,i)=>place(b,arrangement[i]));
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let drag, skipClick=false;
  function land(b,from,height) {
    if(still.matches)return;
    const to=center(b), x=from.x-to.x, y=from.y-to.y, size=from.size/to.size;
    const at=(dx,dy)=>`${dx}px ${dy}px`;
    if(calmMode()){
      const duration=calmMs();
      if(duration)b.animate([
        {translate:at(x,y),scale:String(size)},
        {translate:'0px 0px',scale:'1'}
      ],{duration,easing:'ease-out'});
      return;
    }
    b.animate([
      {translate:at(x,y),scale:String(size)},
      {translate:at(x*.52,y*.52-height),scale:String((size+1)*.52),offset:.42},
      {translate:'0px 2px',scale:'1.09 .9',offset:.8},
      {translate:'0px 0px',scale:'1'}
    ],{duration:380,easing:'ease-out'});
  }
  camp.addEventListener('click',e=>{
    if(skipClick && e.detail){e.preventDefault();e.stopPropagation()}
  },true);
  camp.addEventListener('pointerdown',e=>{
    const b=e.target.closest('button');
    if(!b||drag||!e.isPrimary||e.button!==0)return;
    skipClick=false;
    for(const f of friends)f.getAnimations().forEach(a=>a.cancel());
    const r=camp.getBoundingClientRect(), c=center(b);
    drag={b,id:e.pointerId,x:e.clientX,y:e.clientY,r,c,slot:+b.dataset.slot};
    b.setPointerCapture(e.pointerId);
  });
  function follow(e){
    if(!drag||drag.id!==e.pointerId)return;
    const {b,c,r}=drag, dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!skipClick && Math.hypot(dx,dy)<7)return;
    skipClick=true;
    b.classList.add('carried');
    const x=clamp(c.x+dx,r.left+c.size*.31,r.right-c.size*.31);
    const y=clamp(c.y+dy,r.top+c.size*.30,r.bottom-c.size*.30);
    b.style.translate=`${x-c.x}px ${y-c.y}px`;
    const distance=i=>Math.abs(x-r.left-r.width*slots[i]/100);
    drag.slot=slots.reduce((best,_,i)=>distance(i)<distance(best)?i:best,0);
    camp.style.setProperty('--landing',slots[drag.slot]+'%');
    camp.classList.add('moving-friend');
  }
  camp.addEventListener('pointermove',follow);
  function finish(e){
    if(!drag||drag.id!==e.pointerId)return;
    const drop=e.type==='pointerup';
    if(drop)follow(e);
    const {b,slot}=drag;
    drag=null;
    if(!skipClick)return;
    const from=center(b), other=drop&&friends.find(f=>f!==b&&+f.dataset.slot===slot);
    const otherFrom=other&&center(other);
    b.classList.remove('carried');
    b.style.translate='';
    camp.classList.remove('moving-friend');
    if(other)place(other,+b.dataset.slot);
    if(drop)place(b,slot);
    if(other)land(other,otherFrom,28);
    land(b,from,drop?16:0);
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])camp.addEventListener(name,finish);
}
