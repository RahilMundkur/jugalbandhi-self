// 3.5.0 reflection features: Reflect card, journaling, My reflections, reminder prompt, backup.
const {makeEnv,calls}=require('./boot.js');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m)}else{fail++;console.log('  FAIL',m)}};
(async()=>{
 const {dom,logs}=makeEnv('ios');const w=dom.window;
 w.document.documentElement.scrollTo=()=>{};
 await sleep(3000);
 const D=w.document;w.alert=()=>{};
 const setLang=async l=>{const s=D.getElementById('langSelect');s.value=l;s.dispatchEvent(new w.Event('change',{bubbles:true}));await sleep(60);};
 // appendix lists a question for all 32 chapters; no per-chapter card
 ok(!D.getElementById('reflect-card'),'no per-chapter Ponder card');
 w.openReflectQuestions();await sleep(20);
 let qs=D.querySelectorAll('#reflections-modal .rq-q');
 ok(qs.length===32&&[...qs].every(q=>q.textContent.length>15),'appendix shows 32 questions');
 ok(D.getElementById('reflections-modal').textContent.includes('AI Questions to Ponder'),'appendix title');
 ok(D.getElementById('btn-reflect-questions')&&D.getElementById('btn-reflect-questions').textContent==='AI Questions to Ponder'&&![...D.querySelectorAll('.matter-nav-item')].some(e=>e.textContent.includes('AI Questions to Ponder')),'link under Reading Progress, not in contents');
 w.closeReflections();
 // all languages: UI strings resolve (never empty / never key name)
 const langs=['en','es','fr','de','it','pt','ru','zh','zh-tw','ja','ko','ar','he','hi','th','vi','ta','sa','gom','my','ur','fa'];
 let badUi=[];
 for(const l of langs){await setLang(l);w.openChapter(3);await sleep(10);
   for(const k of ['rf_title','rf_write','rf_tag','rf_mine','rf_none','rf_appendix']){const v=w._tt(k);if(!v||v===k||v.length<2)badUi.push(l+':'+k);}
   if(l!=='en'&&w._tt('rf_appendix')==='AI Questions to Ponder')badUi.push(l+':appendix-untranslated');}
 ok(badUi.length===0,'reflection UI strings translated '+JSON.stringify(badUi.slice(0,8)));
 await setLang('en');
 // write a reflection
 w.openChapter(7);await sleep(30);
 const before=JSON.parse(w.localStorage.getItem('jb_annotations')||'[]').length;
 const pr=w.writeReflection(7);await sleep(60);
 const input=D.getElementById('note-modal-input');ok(!!input,'note sheet opened');
 ok(D.getElementById('note-modal-title').textContent===w._tt('rf_tag'),'sheet title is "Reflection"');
 ok(D.getElementById('note-modal-context').textContent.includes('forgave'),'prompt shown as context');
 input.value='I forgive myself.';D.getElementById('note-modal-save').click();await pr;await sleep(30);
 const after=JSON.parse(w.localStorage.getItem('jb_annotations')||'[]');
 const r=after.filter(a=>a.reflect);
 ok(after.length===before+1&&r.length===1&&r[0].chNum===7&&r[0].note==='I forgive myself.'&&r[0].paraIdx===null,'reflection saved as annotation');
 ok(D.getElementById('chapter-notes-list').textContent.includes('I forgive myself.')&&D.querySelector('.reflect-tag'),'appears in My Notes with Reflection tag');
 // cancel / empty does not save
 const pr2=w.writeReflection();await sleep(40);D.getElementById('note-modal-input').value='   ';D.getElementById('note-modal-save').click();await pr2;await sleep(20);
 ok(JSON.parse(w.localStorage.getItem('jb_annotations')).filter(a=>a.reflect).length===1,'empty reflection not saved');
 // second reflection on another chapter, My reflections list
 w.openChapter(24);await sleep(20);const pr3=w.writeReflection();await sleep(40);D.getElementById('note-modal-input').value='Second.';D.getElementById('note-modal-save').click();await pr3;await sleep(20);
 w.openReflections();await sleep(20);
 const items=D.querySelectorAll('#reflections-modal .rf-item');
 ok(items.length===2,'My reflections lists both '+items.length);
 ok(items[0].textContent.includes('Second.')&&items[1].textContent.includes('I forgive myself.'),'newest first');
 ok(items[0].querySelector('.rf-ch').textContent.includes('Companionship'),'shows chapter title');
 // edit + delete from the list
 const id=JSON.parse(w.localStorage.getItem('jb_annotations')).filter(a=>a.reflect)[0].id;
 const pe=w.editReflection(id);await sleep(40);D.getElementById('note-modal-input').value='Edited.';D.getElementById('note-modal-save').click();await pe;await sleep(20);
 ok(JSON.parse(w.localStorage.getItem('jb_annotations')).find(a=>a.id===id).note==='Edited.','edit reflection');
 w.deleteReflection(id);await sleep(10);
 ok(D.querySelectorAll('#reflections-modal .rf-item').length===1,'delete reflection');
 // empty state
 const only=JSON.parse(w.localStorage.getItem('jb_annotations')).filter(a=>a.reflect)[0].id;w.deleteReflection(only);
 ok(D.querySelector('#reflections-modal .rf-empty'),'empty state');
 w.closeReflections();ok(D.getElementById('reflections-modal').style.display==='none','closes');
 // backup includes reflections
 w.openChapter(2);await sleep(10);const p4=w.writeReflection();await sleep(40);D.getElementById('note-modal-input').value='keep me';D.getElementById('note-modal-save').click();await p4;
 const data=w._gatherBackupData().data;ok(data.jb_annotations&&data.jb_annotations.includes('keep me')&&data.jb_annotations.includes('"reflect":true'),'backup includes reflections');
 // reminder body includes prompt, in app language
 calls.length=0;await w.toggleReminder();await sleep(200);
 const sched=calls.filter(c=>c[0]==='LN'&&c[1]==='schedule');
 const ns=sched.length?sched[sched.length-1][2].notifications:[];
 ok(ns.length===14&&ns.every(n=>n.body.includes('\n')&&n.body.split('\n')[1].startsWith('Ponder: ')),'notification body = passage + "Ponder: prompt"');
 console.log('   sample:',JSON.stringify(ns[0]&&ns[0].body.slice(0,200)));
 ok(ns.every(n=>n.extra&&n.extra.chapter&&n.extra.reflect),'notification carries chapter + reflect flag');
 // language change reschedules reminder
 calls.length=0;await setLang('es');await sleep(1900);
 ok(calls.some(c=>c[0]==='LN'&&c[1]==='schedule'),'reminders rescheduled after language change');
 await w.toggleReminder();await sleep(50);
 // tap -> opens the chapter
 w.__lnCb&&w.__lnCb({notification:{extra:{chapter:9,reflect:true}}});await sleep(700);
 ok(w.eval('currentChapter')===9,'tap opens chapter');
 // writing from the appendix saves against that chapter and marks it done
 w.openReflectQuestions();await sleep(10);
 const pw=w.writeReflection(20);await sleep(40);D.getElementById('note-modal-input').value='From appendix.';D.getElementById('note-modal-save').click();await pw;await sleep(30);
 ok(JSON.parse(w.localStorage.getItem('jb_annotations')).some(a=>a.reflect&&a.chNum===20&&a.note==='From appendix.'),'appendix writes reflection for chapter 20');
 ok(D.getElementById('reflections-modal').textContent.includes('✓'),'answered chapter marked');
 const errs=logs.filter(l=>/JSDOMERR|console.error/.test(l)&&!/scrollTo/.test(l));
 ok(errs.length===0,'no errors '+JSON.stringify(errs.slice(0,3)));
 console.log('\n'+pass+' passed, '+fail+' failed');process.exit(fail?1:0);
})();
