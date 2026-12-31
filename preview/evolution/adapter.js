// Bundled only in the review file. Exercise the app's own dialogs, saves and completion path.
(() => {
  const families = ['hippy', 'zenny', 'quaddy'];
  const mergeDialog = $('#merge-fx');
  function family(profile, sp) {
    const forms = [1, 2, 3, 4].map(stage => sp + '@' + stage);
    const sleeper = forms.find(key => awakeCount(profile, key) < countOf(profile, key));
    const pair = forms.find(key => awakeCount(profile, key) >= 2 && parseKey(key).stage < MAX_STAGE);
    const key = sleeper || pair || forms.reverse().find(key => countOf(profile, key));
    const stage = parseKey(key).stage;
    return { sp, key, stage, sleeping: !!sleeper, name: fibbie(sp).name };
  }
  function select(sp) {
    if (merging) return;
    if (albumPage.hidden) showTab('album');
    openFib(family(loadProfile(), sp).key);
    fibSheet.scrollTop = 0;
  }
  function update() {
    const p = loadProfile();
    const rows = families.map(sp => family(p, sp));
    const current = fibSheet.open && fibKey ? parseKey(fibKey).sp : null;
    const phase = mergeDialog.open ? ($('.mx.snap') ? 'reveal' : 'pull') :
      !current ? 'album' : $('#fs-merge') ? 'ready' : $('.fs-stage .sleeping') ? 'rest' :
      $('.fs-max') ? 'done' : 'browse';
    parent.paint({
      current, phase, rows, calm: calmMode(), resting: p.fibs.filter(f => f.sleeping).length,
      inAlbum: currentView === 'home' && (!topDialog() || [fibSheet,mergeDialog].includes(topDialog())),
    });
  }
  function finishPractice(mindful) {
    if (merging) return;
    const key = loadProfile().fibs.find(f => f.sleeping)?.k;
    if (!key) return;
    const result = bankSession({
      routine: mindful ? {id:'slow',cat:'breath'} : {id:'two-minute',cat:'quick'},
      total:120, activeSeconds:() => 120, moves:[{secs:120}], skips:0, habitat:'reef',
    }, Date.now());
    if (!result?.reward?.chest) throw Error('Practice was not credited');
    pendingCatch = null;
    renderHome();
    if (albumPage.hidden) showTab('album');
    openFib(justWoke.has(fibKey) ? fibKey : key);
    fibSheet.scrollTop = 0;
    update();
  }
  function mode(calm) {
    if (calm === calmMode()) return;
    // Re-arm an uncommitted pull after the old dialog has completely closed.
    if (mergeDialog.open && !$('.mx.snap')) {
      mergeDialog.addEventListener('close', () => {
        if (fibSheet.open && $('#fs-merge')) doMerge();
      }, {once:true});
    }
    if (mergeDialog.open) $('.e-close', mergeDialog).click();
    $('#set-calm').click();
    update();
  }
  window.demo = {
    select, finishPractice, mode,
    avatar: row => critterSVG(fibbie(row.sp, row.stage), {sleeping:row.sleeping}),
  };
  const observer = new MutationObserver(update);
  observer.observe($('#fib-info'), {childList:true});
  for (const dialog of document.querySelectorAll('dialog')) {
    observer.observe(dialog, { attributes:true, attributeFilter:['open'] });
  }
  observer.observe(mergeDialog, {childList:true});
  new MutationObserver(() => {
    const pair = $('.mx', mergeDialog);
    if (pair) observer.observe(pair, { attributes:true, attributeFilter:['class'] });
  }).observe(mergeDialog, {childList:true});
  observer.observe(albumPage, {attributes:true, attributeFilter:['hidden']});
  observer.observe($('#view-home'), {attributes:true, attributeFilter:['class']});
  document.addEventListener('calm-change', update);
  select('hippy');
  update();
})();
