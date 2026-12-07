const {makeEnv,calls}=require('./boot.js');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const {dom,logs}=makeEnv('ios');const w=dom.window;w.document.documentElement.scrollTo=()=>{};await sleep(2500);
 w.openChapter(1);await sleep(80);
 // 1) stuck context: first context never advances; watchdog must rebuild
 let created=0;const Base=w.AudioContext;
 w.AudioContext=w.webkitAudioContext=class extends Base{constructor(){super();created++;if(created===1){Object.defineProperty(this,'currentTime',{get:()=>0});}}};
 calls.length=0;await w.toggleTTS();await sleep(3500);
 const starts=calls.filter(c=>c[0]==='src.start').length;
 console.log('stuck ctx: contexts',created,'starts',starts);
 // 2) highlight/pause then play-from-here button on 3rd paragraph
 w._ttsPauseIfPlaying();await sleep(50);
 const wraps=w.document.querySelectorAll('#chapter-body .para-wrap');calls.length=0;
 await w.ttsStartFrom(wraps[2]);await sleep(500);
 const rf=calls.filter(c=>c[0]==='AudioPack'&&c[1]==='readFile').map(c=>c[2].paragraph);
 console.log('play-from-here reads',rf.join(','));
 w._ttsPauseIfPlaying();await sleep(50);calls.length=0;await w.toggleTTS();await sleep(500);
 console.log('resume after pause starts',calls.filter(c=>c[0]==='src.start').length);
 const ok=created>=2&&starts>=2&&rf.length>0&&calls.some(c=>c[0]==='src.start');
 console.log(ok?'PASS':'FAIL');process.exit(ok?0:1)})();
