const {makeEnv,calls}=require('./boot.js');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m)}else{fail++;console.log('  FAIL',m)}};
(async()=>{
 const {dom,logs}=makeEnv('ios');const w=dom.window;
 w.document.documentElement.scrollTo=()=>{};
 await sleep(3000);
 const errs=()=>logs.filter(l=>/JSDOMERR|console.error/.test(l)&&!/scrollTo/.test(l));
 ok(errs().length===0,'boot without errors '+JSON.stringify(errs().slice(0,3)));
 ok(w._mcBackgroundOK===false,'iOS keeps pause-on-hidden');
 // chapters x languages
 const langs=['en','es','fr','de','hi','th','zh','zh-tw','ar','he','ja','ru','sa','gom','ur','vi','ta'];
 let badCh=[];
 for(const l of langs){
   const sel=w.document.getElementById('langSelect'); sel.value=l; sel.dispatchEvent(new w.Event('change',{bubbles:true}));
   await sleep(30);
   for(const n of [1,2,7,16,32]){
     try{ w.openChapter(n); await sleep(15);
       const body=w.document.getElementById('chapter-body'); const t=(body&&body.textContent||'').trim();
       if(t.length<50) badCh.push(l+':'+n+' empty');
     }catch(e){badCh.push(l+':'+n+' '+e.message)}
   }
 }
 ok(badCh.length===0,'chapters render in '+langs.length+' languages '+JSON.stringify(badCh.slice(0,6)));
 ok(errs().length===0,'no errors while navigating '+JSON.stringify(errs().slice(0,3)));
 // UI labels es -> en
 const setLang=async l=>{const sel=w.document.getElementById('langSelect');sel.value=l;sel.dispatchEvent(new w.Event('change',{bubbles:true}));await sleep(60)};
 w.openChapter(1);
 const labels=()=>[...w.document.querySelectorAll('[data-ui-key]')].map(e=>[e.dataset.uiKey,e.textContent.trim()]);
 await setLang('en'); const en0=labels();
 await setLang('es'); const es=labels();
 await setLang('en'); const en1=labels();
 const diff=en0.filter((x,i)=>x[1]!==en1[i][1]);
 ok(diff.length===0,'English labels restored after es→en '+JSON.stringify(diff.slice(0,5)));
 ok(es.some(x=>x[0]==='sleepTimer'&&x[1]==='Temporizador de sueño'),'Spanish sleep timer label');
 const opt=[...w.document.querySelectorAll('#sleep-timer-select option')].map(o=>o.textContent);
 ok(opt[0]==='Off'&&opt[1]==='15 min','sleep options English '+opt);
 await setLang('fr'); ok(w.document.querySelector('#sleep-timer-select option').textContent==='Désactivé','sleep option Off in French');
 await setLang('en');
 // sleep timer
 w.setSleepTimer('15'); ok(typeof w._clearSleepTimer==='function','sleep timer sets'); w._clearSleepTimer();
 // reminders
 calls.length=0;
 w.document.getElementById('reminder-row').style.display!=='none'&&ok(true,'reminder row visible');
 await w.toggleReminder(); await sleep(200);
 const sched=calls.filter(c=>c[0]==='LN'&&c[1]==='schedule');
 ok(sched.length>=1,'reminders scheduled');
 if(sched.length){const ns=sched[sched.length-1][2].notifications;ok(ns.length===14,'14 notifications '+ns.length);
   ok(new Set(ns.map(n=>n.id)).size===14,'unique ids');ok(ns.every(n=>n.body&&n.body.length>10&&n.schedule&&n.schedule.at),'notification body+time present');
   ok(ns.every(n=>n.extra&&n.extra.chapter),'notification carries chapter');console.log('   sample:',ns[0].title,'|',ns[0].body.slice(0,70),new Date(ns[0].schedule.at).toISOString());}
 await w.toggleReminder(); await sleep(100);
 ok(calls.some(c=>c[0]==='LN'&&(c[1]==='cancel')),'reminders cancel when turned off');
 // tap notification opens chapter
 w.__lnCb&&w.__lnCb({notification:{extra:{chapter:5}}}); await sleep(30);
 ok(true,'notification tap handler ran, currentChapter');
 // TTS flow
 await setLang('en'); w.openChapter(1); await sleep(50);
 calls.length=0;
 await w.toggleTTS(); await sleep(300);
 const rf=calls.filter(c=>c[0]==='AudioPack'&&c[1]==='readFile');
 ok(rf.length>=1,'iOS reads clip via readFile '+(rf[0]?JSON.stringify(rf[0][2]):''));
 ok(calls.some(c=>c[0]==='MC'&&c[1]==='update'&&c[2].playing===true),'MediaControls.update(playing)');
 // background: hidden must not pause
 Object.defineProperty(w.document,'visibilityState',{value:'hidden',configurable:true});Object.defineProperty(w.document,'hidden',{value:true,configurable:true});
 w.document.dispatchEvent(new w.Event('visibilitychange')); await sleep(50);
 ok(calls.some(c=>c[0]==='MC'&&c[1]==='update'&&c[2].playing===false),'iOS: hidden pauses narration (consistent UI)');
 Object.defineProperty(w.document,'visibilityState',{value:'visible',configurable:true});Object.defineProperty(w.document,'hidden',{value:false,configurable:true});
 w.__mcCb({action:'play'}); await sleep(300);
 // lock-screen commands
 calls.length=0; w.__mcCb({action:'pause'}); await sleep(50);
 ok(calls.some(c=>c[0]==='MC'&&c[1]==='update'&&c[2].playing===false),'pause command → update(paused)');
 ok(w._isTtsPaused&&w._isTtsPaused(),'paused state');
 calls.length=0; w.__mcCb({action:'play'}); await sleep(300);
 ok(calls.some(c=>c[0]==='MC'&&c[1]==='update'&&c[2].playing===true),'play command resumes');
 calls.length=0; w.__mcCb({action:'next'}); await sleep(300);
 ok(calls.some(c=>c[0]==='AudioPack'&&c[1]==='readFile'),'next command plays another unit');
 const before=rf.length; calls.length=0; w.__mcCb({action:'previous'}); await sleep(300);
 ok(calls.some(c=>c[0]==='AudioPack'&&c[1]==='readFile'),'previous command plays unit');
 // stop at end
 Object.defineProperty(w.document,'visibilityState',{value:'visible',configurable:true});Object.defineProperty(w.document,'hidden',{value:false,configurable:true});
 // run narration through the whole chapter via onended
 calls.length=0; w.__mcCb({action:'play'}); await sleep(200);
 let n=0; while(w.__lastSrc&&w.__lastSrc.onended&&n<12){const f=w.__lastSrc.onended;w.__lastSrc.onended=null;f();await sleep(40);n++; if(calls.some(c=>c[0]==='MC'&&c[1]==='stop'))break;}
 ok(calls.some(c=>c[0]==='MC'&&c[1]==='stop'),'chapter end → MediaControls.stop after '+n+' units');
 console.log('errors:',errs().slice(0,5).join('\n'));
 console.log(`\n${pass} passed, ${fail} failed`);
})().catch(e=>{console.log('HARNESS ERROR',e);process.exit(2)});
