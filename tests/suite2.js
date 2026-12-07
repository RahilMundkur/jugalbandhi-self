const {makeEnv,calls}=require('./boot.js');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 for(const plat of ['android','web']){
  calls.length=0;const {dom,logs}=makeEnv(plat);const w=dom.window;w.document.documentElement.scrollTo=()=>{};
  if(plat==='web'){delete w.Capacitor.Plugins.MediaControls;delete w.Capacitor.Plugins.LocalNotifications;}
  await sleep(2500);
  w.openChapter(1);await sleep(80);
  calls.length=0;
  if(plat==='web'){ // web: audio via relative path fetch (404 stub) → expect missing-pack modal, not crash
    await w.toggleTTS();await sleep(300);
  } else { await w.toggleTTS();await sleep(400); }
  const kinds=[...new Set(calls.map(c=>c[0]+':'+c[1]))];
  console.log(plat,'bgOK',w._mcBackgroundOK,'reminderRowShown',w.document.getElementById('reminder-row').style.display!=='none','calls',kinds.slice(0,10).join(','));
  if(plat==='android'){console.log(' android notif permission asked:',calls.some(c=>c[0]==='LN'&&c[1]==='requestPermissions'),' readFile used:',calls.some(c=>c[1]==='readFile'),' getFileUri used:',calls.some(c=>c[1]==='getFileUri'));}
  console.log(' errors:',logs.filter(l=>/JSDOMERR/.test(l)&&!/scrollTo/.test(l)).slice(0,3));
 }
 process.exit(0)})();
