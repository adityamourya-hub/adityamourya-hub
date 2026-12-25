'use strict';
// Replays one 8 x 8 block recorded from the RTL simulation. Row 0 of the data is one clock
// before the first multiplication, and cell (r, c) starts r + c clocks after cell (0, 0).
fetch('data/tpu-tile.json').then(r=>r.json()).then(({rows})=>{
  const box=document.getElementById('replay'),grid=box.querySelector('.pes'),t=box.querySelector('input');
  const play=box.querySelector('.play'),say=box.querySelector('.readout');
  const cells=rows[0].map(()=>grid.appendChild(document.createElement('span')));
  let timer=0;
  t.max=rows.length-1;
  function draw(){
    const now=+t.value;let busy=0,done=0;
    cells.forEach((cell,i)=>{
      const k=now-1-(i>>3)-(i&7),state=k<0?'':k<64?'on':'done';
      busy+=state==='on';done+=state==='done';
      cell.className=state;
      cell.textContent=state?(rows[now][i]/100).toFixed(2):'';
    });
    say.innerHTML=`<strong>Clock ${now}</strong>${busy} of 64 cells multiplying, ${done} finished`;
  }
  function stop(){clearInterval(timer);timer=0;play.textContent='Play'}
  play.onclick=()=>{
    if(timer)return stop();
    if(+t.value===rows.length-1)t.value=0;
    play.textContent='Pause';
    timer=setInterval(()=>{t.value=+t.value+1;draw();if(+t.value===rows.length-1)stop()},130);
  };
  t.oninput=()=>{stop();draw()};
  box.hidden=false;draw();
}).catch(()=>{});
