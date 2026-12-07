// Reflection translations completeness
const fs=require('fs');
const s=fs.readFileSync(__dirname+'/../reader.html','utf8');
const m=s.match(/const _REFLECT_TR = (\{.*?\});  \/\/ lang/s);
const tr=JSON.parse(m[1]);
const en=JSON.parse(s.match(/const _REFLECT_EN = (\{.*?\});/s)?.[1]||'null');
let fail=0;const ck=(c,msg)=>{if(!c){fail++;console.log('FAIL',msg)}};
ck(Object.keys(tr).length===35,'35 languages, got '+Object.keys(tr).length);
for(const [l,o] of Object.entries(tr)){
  for(let i=1;i<=32;i++){const p=o[String(i)];ck(p&&p.trim().length>8,l+' '+i+' missing');ck(!p||p.length<=200,l+' '+i+' too long '+(p||'').length);ck(!p||!/[A-Za-z]{6,}/.test(p)||['es','fr','de','it','pt','nl','sv','pl','tr','id','vi'].includes(l),l+' '+i+' has latin text');}
}
console.log(fail?fail+' failed':'reflect translations complete: 35 x 32');
process.exit(fail?1:0);
