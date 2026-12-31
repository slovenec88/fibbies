import { calmMs, calmMode } from './calm-motion.js';

// Each spot is [horizontal center, distance from the bottom, size] in
// hundredths of the camp width. The lead is first and the chest starts last.
const spots = {
  2: [[49, 2, 41], [81, 5, 24]],
  3: [[48, 3, 34], [20, 6, 26], [78, 5, 26]],
  4: [[39, 3, 30], [63, 7, 25], [16, 8, 24], [85, 5, 24]],
  5: [[47.5, 1, 41], [25, 7, 23], [68.5, 13, 21], [10, 10, 19], [87.5, 4, 21]],
};

// Keep the arrangement while this group is on screen.
let group, arrangement;
const center = b => {
  const r = b.getBoundingClientRect();
  return {x:r.left+r.width/2, y:r.top+r.height/2, size:b.offsetWidth};
};
const clamp = (x,lo,hi) => Math.min(hi,Math.max(lo,x));

export function arrangeFriends(camp) {
  const friends = [...camp.querySelectorAll('button')];
  const signature = JSON.stringify(friends.map(b=>b.dataset.fib || b.id || 'guest'));
  const slots = spots[friends.length];
  if (group !== signature) {
    group = signature;
    arrangement = friends.map((_,i)=>i);
  }
  function place(b,slot) {
    arrangement[friends.indexOf(b)] = slot;
    b.dataset.slot = slot;
    const [x, foot, size] = slots[slot];
    b.style.left = x+'%';
    b.style.setProperty('--foot', foot);
    b.style.setProperty('--size', size);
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
    const unit=r.width/100;
    const distance=([cx,foot,size])=>Math.hypot(x-r.left-cx*unit,r.bottom-y-(foot+size/2)*unit);
    drag.slot=slots.reduce((best,spot,i)=>distance(spot)<distance(slots[best])?i:best,0);
    const [cx,foot]=slots[drag.slot];
    camp.style.setProperty('--landing',cx+'%');
    camp.style.setProperty('--rise',foot);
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
