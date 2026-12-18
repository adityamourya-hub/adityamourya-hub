/* op8: two short stereo studies. The player and download use the same PCM. */
(() => {
  'use strict';
  const rate = 44100, frames = 8 * rate;
  const tau = 2 * Math.PI;
  const at = seconds => Math.round(seconds * rate);
  const pitch = midi => 440 * 2 ** ((midi - 69) / 12);
  const stereo = () => [new Float32Array(frames), new Float32Array(frames)];

  // A unit sine in a decaying envelope. The level falls 60 dB in t60 seconds.
  function mode(samples, frequency, amplitude, t60, attack) {
    const angle = tau * frequency / rate;
    const loss = Math.exp(Math.log(0.001) / (rate * t60));
    const a = 2 * loss * Math.cos(angle), b = loss * loss;
    const n = Math.min(samples.length, at(1.5 * t60));
    let previous = 0, value = Math.sin(angle) * amplitude * loss;
    for (let i = 1; i < n; i++) {
      samples[i] += value * Math.min(1, i / attack);
      const next = a * value - b * previous;
      previous = value;
      value = next;
    }
  }

  function metal(timbre, decay) {
    const channels = stereo();
    const ratios = timbre === 'plate' ? [1,1.48,2.09,2.56,3.91,5.43,8.12] : [1,2,3,4,5,6,7];
    const levels = [1,.48,.34,.23,.17,.12,.08];
    const t60 = {short:.18, medium:.75, long:2.4}[decay];
    // Positions in sixteenth notes, pitch, strike velocity, stereo position.
    const hits = [[0,50,1,0],[3,62,.32,.48],[6,57,.63,-.35],[7,57,.21,-.32],
      [10,53,.46,.24],[14,62,.35,.38],[16,50,.94,-.1],[21,65,.42,.35],
      [24,57,.71,-.3],[27,53,.34,.32],[30,48,.53,-.16]];
    const voices = new Map();
    function strike(note) {
      if (voices.has(note)) return voices.get(note);
      const signal = new Float32Array(at(t60 * 1.5));
      ratios.forEach((r,i) => mode(signal,pitch(note)*r,levels[i],t60/(1+.25*i),at(.0015)));
      // The short noisy attack is identical for both sets of overtones.
      let seed = 1024 + note, last = 0;
      for (let i=0; i<at(.036); i++) {
        seed = (Math.imul(1664525,seed)+1013904223) >>> 0;
        const n = seed/2147483648-1;
        signal[i] += .25*(n-last)*Math.exp(-i/(.004*rate))*Math.min(1,i/16);
        last=n;
      }
      voices.set(note,signal);
      return signal;
    }
    for (const offset of [0,32]) for (const [beat,note,velocity,pan] of hits) {
      const signal = strike(note), start = at((beat+offset)/8);
      for (let c=0; c<2; c++) {
        const gain=.25*velocity*Math.sqrt(1+(c===0?-pan:pan));
        const end=Math.min(signal.length,frames-start);
        for(let i=0; i<end; i++) channels[c][start+i]+=gain*signal[i];
      }
    }
    return channels;
  }

  function delay(spacing, feedback) {
    const dry = new Float32Array(frames);
    for (const [time,note,attack] of [[0,50,1],[.75,57,.76],[1.75,60,.72],[3,64,.82]]) {
      const sound = new Float32Array(at(.9));
      const hz=pitch(note);
      mode(sound,hz,.23*attack,.85,at(.010));
      mode(sound,hz*2,.09*attack,.5,at(.008));
      mode(sound,hz*3.002,.055*attack,.32,at(.006));
      mode(sound,hz*6,.037*attack,.18,at(.004));
      // Taper to silence before the second half, including for the last note.
      const start=at(time);
      for (let i=0;i<sound.length;i++) dry[start+i]+=sound[i]*Math.min(1,(sound.length-i)/300);
    }
    const left=dry.slice(),right=dry.slice();
    if (feedback === 'dry') return [left,right];
    const gain = {single:0,soft:.40,dense:.72}[feedback];
    const lag = at(Number(spacing)/1000);
    const cutoff = 1-Math.exp(-tau*1600/rate);
    let a=0,b=0;
    for (let i=lag; i<frames; i++) {
      const j=i-lag;
      // Only the wet part switches channels. The dry signal feeds the left tap once.
      a += cutoff * (.78*dry[j]+gain*(right[j]-dry[j])-a);
      b += cutoff * (gain*(left[j]-dry[j])-b);
      left[i]+=a;
      right[i]+=b;
    }
    return [left,right];
  }

  function wav(channels) {
    const bytes = new ArrayBuffer(44+frames*4);
    const view = new DataView(bytes);
    const label=(i,text)=>{for(let k=0;k<text.length;k++)view.setUint8(i+k,text.charCodeAt(k))};
    const u32=(i,v)=>view.setUint32(i,v,true);
    const u16=(i,v)=>view.setUint16(i,v,true);
    label(0,'RIFF');u32(4,bytes.byteLength-8);label(8,'WAVE');label(12,'fmt ');
    u32(16,16);u16(20,1);u16(22,2);u32(24,rate);u32(28,rate*4);u16(32,4);u16(34,16);
    label(36,'data');u32(40,frames*4);
    for(let i=0;i<frames;i++) {
      const gain = Math.min(1,(frames-1-i)/at(.055));
      for(let c=0;c<2;c++) {
        const sample = channels[c][i]*gain;
        view.setInt16(44+4*i+2*c,Math.round(32767*Math.max(-1,Math.min(1,sample))),true);
      }
    }
    return new Blob([bytes],{type:'audio/wav'});
  }

  const players = [...document.querySelectorAll('audio')];
  players.forEach(player => player.addEventListener('play', () => {
    players.forEach(other => {if(other!==player) other.pause()});
  }));
  for(const section of document.querySelectorAll('[data-piece]')) {
    const player=section.querySelector('audio'), save=section.querySelector('.save');
    const [first,second]=section.querySelectorAll('select');
    const name=section.dataset.piece;
    const sound=name==='metal'?metal:delay;
    let url='';
    function update() {
      const wasPlaying=!player.paused && !player.ended;
      const old=url;
      const dry=second.value==='dry';
      first.disabled=dry;
      url=URL.createObjectURL(wav(sound(first.value,second.value)));
      save.href=player.src=url;
      save.download=['op8',name,...(dry?[]:[first.value]),second.value].join('-')+'.wav';
      if(old)URL.revokeObjectURL(old);
      if(wasPlaying) player.play().catch(()=>{ /* Native controls remain available. */ });
    }
    function render() {
      try {
        update();
        section.hidden=false;
      } catch {
        section.className='instrument-error';
        section.textContent='Audio rendering is unavailable in this browser. Ten Events is available as a recording below.';
        section.hidden=false;
      }
    }
    section.addEventListener('change',render);
    render();
  }
})();
