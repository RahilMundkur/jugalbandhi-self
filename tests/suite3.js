const {makeEnv,calls}=require('./boot.js');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const {dom,logs}=makeEnv('ios');const w=dom.window;w.document.documentElement.scrollTo=()=>{};await sleep(2500);
 // make every context stick in 'interrupted' once, resume() never resolves for the first context
 let created=0;const Base=w.AudioContext;
 w.AudioContext=w.webkitAudioContext=class extends Base{constructor(){super();created++;if(created===1){this.state='interrupted';this.resume=()=>new Promise(()=>{});this.close=()=>{this.state='closed'}}}};
 w.openChapter(1);await sleep(80);calls.length=0;
 await w.toggleTTS();await sleep(2500);
 console.log('contexts created',created,'narration started',calls.some(c=>c[0]==='src.start'));
 process.exit(calls.some(c=>c[0]==='src.start')&&created>=2?0:1)})();
