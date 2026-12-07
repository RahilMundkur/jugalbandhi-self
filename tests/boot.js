const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync('/sessions/loving-happy-feynman/mnt/jugalbandhi-self/index.html','utf8');
const calls=[];global.calls=calls;
function makeEnv(platform){
  const logs=[];const vc=new VirtualConsole();
  vc.on('jsdomError',e=>logs.push('JSDOMERR '+(e.detail&&e.detail.stack||e.message).split('\n').slice(0,3).join(' | ')));
  vc.on('error',(...a)=>logs.push('console.error '+a.join(' ').slice(0,200)));
  vc.on('warn',(...a)=>logs.push('console.warn '+a.join(' ').slice(0,160)));
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://localhost/index.html',virtualConsole:vc,
   beforeParse(w){
    w.matchMedia=w.matchMedia||(q=>({matches:false,media:q,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}}));
    Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent},set(v){this.textContent=v},configurable:true});
    w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};
    w.IntersectionObserver=class{observe(){}unobserve(){}disconnect(){}};
    w.ResizeObserver=class{observe(){}unobserve(){}disconnect(){}};
    w.HTMLCanvasElement.prototype.getContext=()=>null;
    w.HTMLMediaElement.prototype.play=function(){calls.push(['audio.play']);return Promise.resolve()};
    w.HTMLMediaElement.prototype.pause=function(){calls.push(['audio.pause'])};
    class Ctx{constructor(){this.state='running';this._t0=Date.now();this.destination={};}
      get currentTime(){return (Date.now()-this._t0)/1000}
      resume(){this.state='running';return Promise.resolve()}
      decodeAudioData(b,cb){const d={duration:2,length:2,numberOfChannels:1,sampleRate:8000};if(cb){cb(d);return;}return Promise.resolve(d)}
      createBufferSource(){const s={buffer:null,playbackRate:{value:1},connect(){},start(){calls.push(['src.start']);},stop(){},onended:null};w.__lastSrc=s;return s}
      createGain(){return {gain:{value:1,setValueAtTime(){},linearRampToValueAtTime(){}},connect(){}}}}
    w.AudioContext=Ctx;w.webkitAudioContext=Ctx;
    const mk=(n)=>new Proxy({},{get:(t,k)=>k==='then'?undefined:(...a)=>{calls.push([n,k,...a]);return Promise.resolve(({getStatus:{status:'available'},readFile:{data:Buffer.from('ID3fake').toString('base64')},checkPermissions:{display:'granted'},requestPermissions:{display:'granted'},getPending:{notifications:[]}})[k]||{})}});
    const P={AudioPack:mk('AudioPack'),MediaControls:new Proxy({},{get:(t,k)=>k==='then'?undefined:(k==='addListener'?(ev,cb)=>{w.__mcCb=cb;calls.push(['MC','addListener',ev]);return Promise.resolve({remove(){}})}:(...a)=>{calls.push(['MC',k,...a]);return Promise.resolve({})})}),
      LocalNotifications:new Proxy({},{get:(t,k)=>k==='then'?undefined:(k==='addListener'?(ev,cb)=>{w.__lnCb=cb;return Promise.resolve({remove(){}})}:(...a)=>{calls.push(['LN',k,...a]);return Promise.resolve(({checkPermissions:{display:'granted'},requestPermissions:{display:'granted'}})[k]||{})})}),
      Haptics:mk('Haptics'),Share:mk('Share'),Filesystem:mk('Filesystem'),App:new Proxy({},{get:(t,k)=>k==='then'?undefined:(k==='addListener'?(ev,cb)=>{(w.__app=w.__app||{})[ev]=cb;return Promise.resolve({remove(){}})}:()=>Promise.resolve({}))}),CrashReport:mk('CrashReport'),SplashScreen:mk('Splash'),ScreenOrientation:mk('SO'),Preferences:mk('Pref')};
    w.Capacitor={isNativePlatform:()=>platform!=='web',getPlatform:()=>platform,Plugins:P,convertFileSrc:u=>u,registerPlugin:(n)=>P[n]};
    w.fetch=async(u)=>({ok:false,status:404,json:async()=>({}),text:async()=>'' ,arrayBuffer:async()=>new ArrayBuffer(8)});
    w.navigator.vibrate=()=>true;
   }});
  return {dom,logs};
}
module.exports={makeEnv,calls};
if(require.main===module){
  const {dom,logs}=makeEnv('ios');
  setTimeout(()=>{const w=dom.window;console.log('title',w.document.title,'chapters',typeof w.openChapter,'cap',!!w.Capacitor);console.log(logs.slice(0,15).join('\n'));console.log('logs',logs.length);console.log('mcOK',w._mcBackgroundOK, calls.filter(c=>c[0]==='MC').slice(0,3));process.exit(0)},4000);
}
