const {makeEnv,calls}=require('./boot.js');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const {dom,logs}=makeEnv('ios');const w=dom.window;w.document.documentElement.scrollTo=()=>{};await sleep(2500);
 w.openChapter(1);await sleep(80);
 const ps=w.document.querySelectorAll('#chapter-body p');const p=ps[1];
 const ev=n=>new w.Event(n,{bubbles:true,cancelable:true});
 p.dispatchEvent(ev('touchstart'));
 const pressing=w.document.body.classList.contains('lp-pressing');
 await sleep(650);
 const open=w.document.getElementById('action-sheet').classList.contains('open');
 const targets=w.document.querySelectorAll('#chapter-body p.lp-target').length;
 p.dispatchEvent(ev('touchend'));
 const stillSuppressed=w.document.body.classList.contains('lp-pressing');
 w.closeActionSheet();
 const cleared=!w.document.body.classList.contains('lp-pressing')&&w.document.querySelectorAll('.lp-target').length===0;
 // short tap cancels
 p.dispatchEvent(ev('touchstart'));p.dispatchEvent(ev('touchend'));await sleep(650);
 const noSheet=!w.document.getElementById('action-sheet').classList.contains('open')&&!w.document.body.classList.contains('lp-pressing');
 const cm=ev('contextmenu');p.dispatchEvent(cm);
 // translated block
 const sel=w.document.getElementById('langSelect');sel.value='es';sel.dispatchEvent(new w.Event('change',{bubbles:true}));await sleep(150);w.openChapter(1);await sleep(150);
 const tb=w.document.querySelector('#chapter-body .translation-block');let tOk=false,tText='';
 if(tb){tb.dispatchEvent(ev('touchstart'));await sleep(650);tOk=w.document.getElementById('action-sheet').classList.contains('open')&&tb.classList.contains('lp-target');tText=w.document.getElementById('action-sheet-preview').textContent;tb.dispatchEvent(ev('touchend'));w.closeActionSheet();}
 console.log('translated block pressed:',tOk,'| preview:',tText.slice(0,60),'| label leaked:',/Español|Spanish/i.test(tText));
 console.log({pressing,open,targets,stillSuppressed,cleared,noSheet,ctxPrevented:cm.defaultPrevented});
 const ok=tOk&&!/Español|Spanish/i.test(tText)&&pressing&&open&&targets===1&&stillSuppressed&&cleared&&noSheet&&cm.defaultPrevented;
 console.log(ok?'PASS':'FAIL');process.exit(ok?0:1)})();
