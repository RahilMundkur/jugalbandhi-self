const {makeEnv,calls}=require('./boot.js');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const {dom}=makeEnv('android');const w=dom.window;w.document.documentElement.scrollTo=()=>{};
 w.fetch=async()=>({ok:true,status:200,arrayBuffer:async()=>new ArrayBuffer(16)});await sleep(2500);
 w.openChapter(1);await sleep(80);calls.length=0;await w.toggleTTS();await sleep(400);
 const upd=calls.some(c=>c[0]==='MC'&&c[1]==='update'&&c[2].playing===true);const perm=calls.some(c=>c[0]==='LN'&&c[1]==='requestPermissions');
 Object.defineProperty(w.document,'visibilityState',{value:'hidden',configurable:true});Object.defineProperty(w.document,'hidden',{value:true,configurable:true});
 calls.length=0;w.document.dispatchEvent(new w.Event('visibilitychange'));await sleep(150);
 const paused=calls.some(c=>c[0]==='MC'&&c[1]==='update'&&c[2].playing===false);
 console.log({upd,perm,paused,bgOK:w._mcBackgroundOK});const ok=upd&&perm&&paused&&w._mcBackgroundOK===false;console.log(ok?'PASS':'FAIL');process.exit(ok?0:1)})();
