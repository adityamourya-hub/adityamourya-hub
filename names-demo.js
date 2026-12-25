'use strict';
const namesBox=document.getElementById('names');
if(namesBox)fetch('small-model/names.bin').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(file=>{
  const start=namesBox.querySelector('input'),bits=namesBox.querySelector('select');
  const made=namesBox.querySelector('.made'),told=namesBox.querySelector('.told');
  let model;
  const load=()=>{model=Names.load(file,Number(bits?bits.value:namesBox.dataset.bits))};
  function run(){
    const first=start.value.toLowerCase().replace(/[^a-z]/g,'');
    const t=performance.now(),list=[];let letters=0;
    for(let i=0;i<40;i++){const n=Names.name(model,first);letters+=n.length+1;list.push(n)}
    const took=performance.now()-t;
    made.replaceChildren(...list.slice(0,8).flatMap(n=>{const s=document.createElement('span');s.textContent=n?n[0].toUpperCase()+n.slice(1):'(nothing)';return[s,' ']}));
    told.textContent=`${model.count.toLocaleString('en-US')} numbers in ${Math.round(model.bytes/1000)} KB. `+(took>0?`Your device just wrote about ${(Math.round(letters/took*10)*100).toLocaleString('en-US')} letters a second.`:'');
    if(!navigator.onLine)told.textContent+=' You’re offline.';
  }
  namesBox.querySelector('button').onclick=run;
  start.onkeydown=e=>{if(e.key==='Enter')run()};
  if(bits)bits.onchange=()=>{load();run()};
  addEventListener('offline',run);
  load();run();namesBox.hidden=false;
}).catch(()=>{});
