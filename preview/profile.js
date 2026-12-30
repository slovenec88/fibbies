// A new srcdoc may inherit the previous demo's open tab or workout.
history.replaceState({d:0},'',location.href.split('#')[0]);
// The review copy has its own persistent demo profile, even on a shared origin.
Object.defineProperty(window, 'localStorage', { value:parent.demoStore });
const firstDemo = !localStorage.getItem('limber.profile');
if (firstDemo) {
  localStorage.setItem('limber.settings', JSON.stringify({lang:'en',calm:true,voice:false,breathGuidance:'silent'}));
  localStorage.setItem('limber.profile', JSON.stringify({
    xp:420000, fibers:420000, chests:2, chestTrail:[0,1],
    fibs:['hippy','shelly','hippy','zenny'].map((sp,i)=>({k:sp+'@1',at:10+i}))
  }));
}
const request = window.fetch.bind(window);
window.fetch = (url,options) => typeof url==='string' && url.startsWith('js/sounds/') ?
  request(parent.getAudio(url), options) : Promise.resolve(new Response('{}',{status:404}));
localStorage.setItem('fibbies.safety-seen','1');
localStorage.setItem('limber.levels-v2','1');
// Resolve fragment-only navigation against this document instead of its file: parent.
for (const key of ['pushState','replaceState']) {
  const change = history[key].bind(history);
  history[key] = (state,title,url) => change(state,title,
    url?.startsWith('#') ? location.href.split('#')[0] + url : url);
}
