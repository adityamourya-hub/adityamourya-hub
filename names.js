'use strict';
// A character-level transformer in plain JavaScript: 2 layers, 1 head, 16 positions, width 64.
// Works in a browser (window.Names) and in Node (require('./names.js')).
(root=>{
const D=64,M=128,T=16,ABC='.abcdefghijklmnopqrstuvwxyz';

// Round a weight matrix to `bits` bits. Every 32 neighbours share one scale.
function round(w,bits){
  if(bits>=32)return w;
  const out=new Float32Array(w.length),lo=-(2**(bits-1)),hi=-lo-1;
  for(let g=0;g<w.length;g+=32){
    let max=1e-9;
    for(let i=g;i<g+32;i++)max=Math.max(max,Math.abs(w[i]));
    const step=max/((hi-lo)/2);
    for(let i=g;i<g+32;i++)out[i]=Math.min(hi,Math.max(lo,Math.round(w[i]/step)))*step;
  }
  return out;
}
function load(buffer,bits=32){
  const all=new Float32Array(buffer);let at=0,big=0;
  const take=n=>all.subarray(at,at+=n),mat=n=>{big+=n;return round(take(n),bits)};
  const m={te:take(27*D),pe:take(T*D),blocks:[]};
  for(let i=0;i<2;i++)m.blocks.push({n1:take(D),n2:take(D),q:mat(D*D),k:mat(D*D),v:mat(D*D),o:mat(D*D),a:mat(M*D),b:mat(D*M)});
  m.n=take(D);m.out=mat(27*D);
  m.count=all.length;
  m.bytes=bits>=32?all.length*4:Math.ceil(big*bits/8+big/32*4+(all.length-big)*4);
  return m;
}
function times(w,x){                          // matrix times vector, the job my chip does
  const n=x.length,y=new Float32Array(w.length/n);
  for(let r=0;r<y.length;r++){let s=0;for(let c=0,i=r*n;c<n;c++)s+=w[i+c]*x[c];y[r]=s}
  return y;
}
function norm(g,x){
  let s=0;for(const a of x)s+=a*a;
  const k=1/Math.sqrt(s/D+1e-5);return x.map((a,i)=>a*g[i]*k);
}
function softmax(x,heat=1){
  const max=Math.max(...x),e=Array.from(x,a=>Math.exp((a-max)/heat)),s=e.reduce((a,b)=>a+b);
  return e.map(a=>a/s);
}
// Feed one letter. `past` keeps the keys and values of the letters before it.
function step(m,letter,past){
  const t=past.length;let x=new Float32Array(D);
  for(let i=0;i<D;i++)x[i]=m.te[letter*D+i]+m.pe[t*D+i];
  past.push([]);
  m.blocks.forEach((b,l)=>{
    const h=norm(b.n1,x),q=times(b.q,h);
    past[t][l]={k:times(b.k,h),v:times(b.v,h)};
    const look=softmax(past.map(p=>{let s=0;for(let i=0;i<D;i++)s+=q[i]*p[l].k[i];return s/8}));
    const mix=new Float32Array(D);
    look.forEach((a,j)=>{for(let i=0;i<D;i++)mix[i]+=a*past[j][l].v[i]});
    const o=times(b.o,mix);x=x.map((a,i)=>a+o[i]);
    const f=times(b.b,times(b.a,norm(b.n2,x)).map(a=>Math.max(0,a)));x=x.map((a,i)=>a+f[i]);
  });
  return times(m.out,norm(m.n,x));
}
function name(m,start='',heat=.8,random=Math.random){
  const past=[];let out=step(m,0,past),word='';
  for(const c of start){word+=c;out=step(m,ABC.indexOf(c),past)}
  while(past.length<T){
    let r=random(),i=0;const p=softmax(out,heat);
    while(i<26&&(r-=p[i])>0)i++;
    if(!i)break;
    word+=ABC[i];if(past.length<T)out=step(m,i,past);
  }
  return word;
}
// Average surprise per letter, in nats. Lower means the model finds real names more natural.
function loss(m,words){
  let sum=0,n=0;
  for(const w of words){
    const past=[];let out=step(m,0,past);
    for(const c of w+'.'){const i=ABC.indexOf(c);sum-=Math.log(softmax(out)[i]);n++;if(past.length<T)out=step(m,i,past)}
  }
  return sum/n;
}
const api={load,step,name,loss,softmax,ABC};
if(typeof module!=='undefined')module.exports=api;else root.Names=api;
})(globalThis);
