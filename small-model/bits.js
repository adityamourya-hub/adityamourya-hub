// node small-model/bits.js   Loss on 2,949 names the model never saw, at each weight size.
const fs=require('fs'),path=require('path'),N=require('../names.js'),here=f=>path.join(__dirname,f);
const raw=fs.readFileSync(here('names.bin')),buf=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length);
const words=JSON.parse(fs.readFileSync(here('test.json')));
for(const bits of[32,8,6,5,4,3,2]){
  const m=N.load(buf,bits);let s=7;const random=()=>(s=s*16807%2147483647)/2147483647;
  console.log(String(bits).padStart(2),'bits',String(m.bytes).padStart(7),'bytes  loss',N.loss(m,words).toFixed(4),' ',Array.from({length:8},()=>N.name(m,'',.8,random)).join(' '));
}
