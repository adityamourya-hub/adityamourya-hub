'use strict';
const $ = selector => document.querySelector(selector);
const mode = $('#theme'), root = document.documentElement;
const menu = $('#menu'), nav = $('#nav');
mode.hidden=menu.hidden=false;
function paintTheme(){
  document.querySelector('meta[name="theme-color"]').content=root.dataset.theme==='dark'?'#151817':'#fcfcfa';
  mode.textContent=root.dataset.theme==='dark'?'Light mode':'Dark mode';
}
paintTheme();
mode.onclick=()=>{
  root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';
  try{localStorage.setItem('am-theme',root.dataset.theme)}catch{}
  paintTheme();
};
function expand(open){
  menu.setAttribute('aria-expanded',String(open));
  menu.textContent=open?'Close':'Menu';
  nav.classList.toggle('show',open);
}
menu.onclick=()=>expand(!nav.classList.contains('show'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))expand(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&nav.classList.contains('show')){expand(false);menu.focus()}
});
const events=[[0,0,1],[20,0,1],[40,0,1],[60,0,1],[1024,17,1],[1044,17,0],[1064,17,1],[1084,17,1],[1104,17,1],[1124,17,1]];
function spikes(t){
  const v={0:0,17:0};
  return events.filter(([,i,on])=>{
    v[i]+=on?256:-128;
    if(v[i]<t)return false;
    v[i]=0;return true;
  });
}
const chunkData={"1": {"kept": [0, 0, 0], "reset": [89994, 89994, 22506]}, "7": {"kept": [0, 0, 0], "reset": [89979, 89979, 5946]}, "32": {"kept": [0, 0, 0], "reset": [89904, 89904, 2311]}, "64": {"kept": [0, 0, 0], "reset": [89808, 89808, 1912]}, "123": {"kept": [0, 0, 0], "reset": [89631, 89631, 1318]}, "128": {"kept": [0, 0, 0], "reset": [89616, 89616, 1424]}, "256": {"kept": [0, 0, 0], "reset": [89216, 89232, 1196]}, "1024": {"kept": [0, 0, 0], "reset": [74482, 85648, 963]}, "4096": {"kept": [0, 0, 0], "reset": [65573, 70459, 283]}, "30000": {"kept": [0, 0, 0], "reset": [0, 0, 0]}};
const num=n=>n.toLocaleString('en-US');
function show(title,detail){return '<strong>'+title+'</strong>'+detail}
// Reported results from docs/figures/real_run_summary.json in the linked revision.
// Convert the rounded basis points to ten-thousandths before subtraction.
const scores = [["Always zero", 95535, 58772], ["Ridge", 95681, 58855], ["MLP", 97001, 59915], ["Jump network", 97285, 59735], ["Regime network", 97193, 59586], ["PCA + ridge", 95568, 58755], ["Autoencoder + ridge", 95554, 58749], ["Trimmed ensemble", 95717, 58829]];

function forecastTable(metric) {
  const column = metric === 'mae' ? 2 : 1;
  const ranking = [...scores].sort((a, b) => a[column] - b[column]);
  const base = scores[0][column];
  const precision = n => (n / 10000).toFixed(4);
  const rows = ranking.map(row => {
    const gap = row[column] - base;
    const label = gap === 0 ? 'Baseline' : (gap > 0 ? '+' : '−') + precision(Math.abs(gap));
    return `<tr><th scope="row">${row[0]}</th><td>${precision(row[column])}</td><td>${label}</td></tr>`;
  });
  return show(ranking[0][0] + ' ranks first',
    `<table><thead><tr><th scope="col">Model</th><th scope="col">${column === 2 ? 'MAE' : 'RMSE'}</th><th scope="col">vs zero</th></tr></thead>
     <tbody>${rows.join('')}</tbody></table>`);
}

// The two requests both read the empty calendar in the unprotected case.
function bookingExample(start, locked) {
  const overlap = Math.max(0, Math.min(45, start + 30) - start);
  const blocked = start === 0 || (overlap > 0 && locked);
  const note = !overlap ? 'Both appointments fit. The first ends by the time the second begins.'
    : locked ? 'B checks the calendar after A commits and finds the overlap.'
    : start === 0 ? 'The unique constraint rejects identical start times. It allows different start times.'
    : 'Both checks see a free slot. The start times differ, so the unique constraint lets both through.';
  const fmt = m => (m < 60 ? '10:' : '11:') + String(m % 60).padStart(2, '0');
  const line = (key, begin, duration, conflict) =>
    `<div class="agenda"><span>${key} &nbsp; ${fmt(begin)} – ${fmt(begin+duration)}</span>
      <div class="track" aria-hidden="true"><i class="${conflict?'refused':''}" style="left:${100*begin/90}%;width:${100*duration/90}%"></i></div>
      <span>${conflict ? 'Rejected' : 'Booked'}</span></div>`;
  return show((blocked ? 'One booking' : 'Two bookings') + (overlap && !blocked ? ' · '+overlap+' min double-booked' : ' · no conflict'),
    line('A',0,45,false) + line('B',start,30,blocked) + '<p>' + note + '</p>');
}

// Manual review of the parcel clip in docs/REAL_FOOTAGE.md.
function parcelReplay(policy) {
  const tenths = [22,36,47,88,93,126,151,171,181,199];
  const extras = new Set([93,171,199]);
  const keep = t => policy === 'stop' ? t <= 164 : policy === 'audit' ? !extras.has(t) : true;
  const total = tenths.filter(keep).length;
  const times = tenths.map(t => {
    const label = (t/10).toFixed(1)+' s';
    return keep(t) ? '<span>'+label+'</span>' : '<s><span class="sr">Removed </span>'+label+'</s>';
  }).join('');
  const detail = policy === 'stop'
    ? 'Three crossings dropped. The one at 18.1 s was a real parcel. The duplicate at 9.3 s remains.'
    : policy === 'audit' ? 'The count at 18.1 s is back and the duplicate at 9.3 s is gone. One mailer is still missing.'
    : 'The manual count was eight. The crossing at 18.1 s is valid.';
  return show(total+' crossings kept', '<div class="crossings">'+times+'</div>'+detail);
}

function result(test,p){
  switch(test){
    case 'forecast':return forecastTable(p.metric);
    case 'booking':return bookingExample(p.startB,p.lock);
    case 'parcels':return parcelReplay(p.policy);
    case 'phase':{
      const times=[0,20,40,60].map(i=>i+p.start);
      let v=0,t=0;
      for(const a of times){if(a>=1024 && !t){v=Math.floor(v*15/16);t=1}v+=256}
      return show((v>=1024?'Spike':'Silent')+' · '+num(v)+' units before reset',times.join(', ')+' µs. '+(t?'The burst crosses a tick boundary.':'All four events land in one tick.'));
    }
    case 'chunks':{
      const [s,w,n]=chunkData[p.width][p.state];
      return show(num(n)+' spike flags changed',num(s)+' filtered values and '+num(w)+' power estimates differ.');
    }
    case 'slip':{
      const i=p.sensors;
      return show(['0.761','0.138','0.134'][i]+' m trajectory RMSE','Final position error '+['1.588','0.149','0.146'][i]+' m. '+['Wheel-only baseline.','623 mm less RMSE than wheels alone.','4 mm less RMSE than wheels and IMU.'][i]);
    }
    case 'memory':{
      const bytes=(16-p.reserved)*1048576;
      return show(num(Math.floor(bytes*8/p.bits))+' weights',num(bytes)+' bytes left for weights. '+num(p.reserved*1048576)+' bytes reserved.');
    }
    case 'listen':{
      const notes=p.hear==='input'?events:spikes(p.threshold);
      return show(notes.length+(p.hear==='input'?' inputs':notes.length===1?' spike':' spikes'),notes.length?notes.map(e=>e[0]).join(', ')+' µs.':'No event reaches the threshold.');
    }
    case 'assam':{
      const j=[24,48,72].indexOf(p.hours);
      const o={0:[80,100,100],80:[17,31,43],90:[8,16,24]}[p.cloud][j];
      return show('Radar '+[58,87,96][j]+'% · Optical '+o+'%','Window of '+p.hours+' hours. Rounded values from Table 3.');
    }
    case 'motion-state':{
      const raw=Math.sin(2*Math.PI*p.percent/100);
      const x=Math.abs(raw)<1e-12?0:raw;
      return show('Position difference '+(2*Math.abs(x)).toFixed(3),
        'Initial velocity +1 gives position '+x.toFixed(3)+
        '. Initial velocity −1 gives position '+(-x).toFixed(3)+'.');
    }
    case 'energy':{
      const h=p.step/100;
      let q=1,v=0,x=1,y=0;
      for(let i=0;i<p.steps;i++){[q,v]=[q+v*h,v-q*h];y-=x*h;x+=y*h}
      const fmt=n=>Math.abs(n)>1e5?n.toExponential(3):n.toFixed(3);
      return show('Forward Euler '+fmt((q*q+v*v-1)*100)+'%','Symplectic Euler '+fmt((x*x+y*y-1)*100)+'%. Step '+h+' over '+(p.steps*h).toFixed(2)+' time units.');
    }
    case 'drift':return show((p.bias*p.time**2/2000).toFixed(3)+' m of displacement error','Signed velocity error '+(p.bias*p.time/1000).toFixed(3)+' m/s.');
    case 'replay':{
      let x=0,v=0;
      for(let i=1;i<=p.stop;i++){v+=Number(i===p.fault);x+=v}
      return show(x?'First mismatch at frame '+p.fault:'Identical through frame '+p.stop,'At frame '+p.stop+' the position gap is '+x+' and the velocity gap is '+v+'.');
    }
    case 'room':return show(p.skew+'% correct using only the room','That is '+2*p.skew+' of 200 decisions. A fixed guess in the balanced third room scores 50%.');
    case 'deadline':return show('First come, first served · '+(p.duration+2)+' ms', (p.duration>2?'Misses by '+(p.duration-2)+' ms.':'Meets the deadline.')+' Earliest deadline first finishes the sensor update in 2 ms. Total work '+(p.duration+2)+' ms.');
    case 'decoder':{
      const x=p.xx>>3,y=p.yy>>3;
      return show('Neuron '+(y*16+x),'Patch column '+x+', row '+y+'. Pixels '+(8*x)+'–'+(8*x+7)+' horizontally and '+(8*y)+'–'+(8*y+7)+' vertically.');
    }
    case 'motion':return show((p.direction*1000/p.delay).toFixed(1)+' pixels per second for a single edge',(p.direction>0?[0,1,2,3]:[3,2,1,0]).map((x,i)=>'x='+x+' at '+i*p.delay+' ms').join(' · '));
    case 'geometry':{
      const turns=p.rate*p.cycles/100;
      return show('State error '+(2*Math.abs(Math.sin(Math.PI*turns))).toFixed(3)+' of 2','Energy error 0%. Accumulated phase difference '+(turns*360).toFixed(1)+'°.');
    }
    case 'carrier':return show(p.depth?'Sidebands at '+(220-p.mod)+' and '+(220+p.mod)+' Hz':'Only the 220 Hz carrier','Envelope depth '+p.depth+'%.');
    case 'score':return p.key==='id'?show('1 of 2 correct','A has a prediction. B is unknown.'):show('2 of 2 credited','A and B both use the only prediction. B has no recorded prediction.');
    case 'pack':{
      const v=(p.lo&15)|((p.hi&15)<<4), signed=n=>n>7?n-16:n;
      return show('0x'+v.toString(16).toUpperCase().padStart(2,'0')+' · '+v.toString(2).padStart(8,'0'),'Decoded low '+signed(v&15)+', high '+signed(v>>4)+'.');
    }
  }
}
let sound=null;
function stop(){
  if(sound){clearTimeout(sound.timer);sound.audio.close().catch(()=>{});sound=null}
  const button=$('.play');
  if(button)button.textContent='Play sound';
}
async function play(test,p){
  if(sound){stop();return}
  document.querySelectorAll('audio').forEach(el=>el.pause());
  const AC=window.AudioContext||window.webkitAudioContext;
  const ctx=new AC();
  const nowSound={audio:ctx};sound=nowSound;
  await ctx.resume();
  if(sound!==nowSound)return;
  const sr=ctx.sampleRate;
  const duration=test==='listen'?4:3;
  const buf=ctx.createBuffer(1,sr*duration,sr),d=buf.getChannelData(0);
  if(test==='listen'){
    const input=p.hear==='input';
    for(const [us,id,on] of input?events:spikes(p.threshold)){
      const at=Math.round(us*.003*sr),freq=(id===0?110:164.814)*(input?(on?2:0.5):1);
      for(let j=0;j<sr*.52&&at+j<d.length;j++){
        const t=j/sr,w=2*Math.PI*freq*t;
        d[at+j]+=(input ? .17 : .24)*Math.min(1,t/.003,(.52-t)/.02)*Math.exp(-t/(input ? .045 : .12))*(Math.sin(w)+.23*Math.sin(2*w)+.12*Math.sin(5*w));
      }
    }
  }else{
    for(let j=0;j<d.length;j++){
      const t=j/sr,env=1-p.depth/200*(1-Math.cos(2*Math.PI*p.mod*t));
      d[j]=.18*Math.min(1,t/.025,(duration-t)/.025)*env*Math.sin(440*Math.PI*t);
    }
  }
  const source=ctx.createBufferSource();source.buffer=buf;source.connect(ctx.destination);
  source.start();$('.play').textContent='Stop';
  nowSound.timer=setTimeout(stop,duration*1000+120);
}
const lab=$('.lab');
if(lab){
  const type=lab.dataset.test;
  function params(){
    return Object.fromEntries(Array.from(new FormData(lab),([k,v])=>[k,isNaN(Number(v))?v:Number(v)]));
  }
  function redraw(){
    stop();
    const p=params();
    for(const el of lab.querySelectorAll('input[type=range]'))el.previousElementSibling.textContent=num(Number(el.value))+el.dataset.unit;
    for(const el of lab.querySelectorAll('button[data-set]')){
      const on=p.start===Number(el.dataset.set);
      el.classList.toggle('active',on);el.setAttribute('aria-pressed',String(on));
    }
    $('.readout').innerHTML=result(type,p);
    if($('.play'))$('.play').disabled=type==='listen'&&p.hear==='spikes'&&!spikes(p.threshold).length;
  }
  lab.oninput=redraw;
  lab.onreset=()=>setTimeout(redraw,0);
  lab.onsubmit=e=>e.preventDefault();
  for(const b of lab.querySelectorAll('[data-set]'))b.onclick=()=>{$('#start').value=b.dataset.set;redraw()};
  if($('.play'))$('.play').onclick=()=>play(type,params()).catch(()=>{stop();$('.readout').textContent='Sound is unavailable in this browser.'});
  for(const a of document.querySelectorAll('audio'))a.onplay=stop;
  window.addEventListener('pagehide',stop);
  redraw();lab.hidden=false;
}
