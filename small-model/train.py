"""Trains a small character-level transformer on a public list of first names: 2 layers, 1 head, 16 positions, width 64.

    git clone --depth 1 https://github.com/karpathy/makemore
    pip install torch numpy
    python train.py            # about 7 minutes on two CPU cores
"""
import json,math,random,time,numpy as np,torch,torch.nn as nn,torch.nn.functional as F
torch.manual_seed(1);random.seed(1);torch.set_num_threads(2)
T,D,L,M=16,64,2,128; ABC='.abcdefghijklmnopqrstuvwxyz'
def split():
    words=sorted(set(w for w in open('makemore/names.txt').read().split() if len(w)<T)); random.shuffle(words); n=len(words)
    return words[:n//10],words[n//10:n//5],words[n//5:]
def batchify(ws):
    x=torch.zeros(len(ws),T,dtype=torch.long); y=torch.full((len(ws),T),-1)
    for i,w in enumerate(ws):
        s=[0]+[ABC.index(c) for c in w]; x[i,:len(s)]=torch.tensor(s); y[i,:len(s)]=torch.tensor(s[1:]+[0])
    return x,y
class Norm(nn.Module):
    def __init__(s): super().__init__(); s.g=nn.Parameter(torch.ones(D))
    def forward(s,x): return s.g*x*torch.rsqrt((x*x).mean(-1,keepdim=True)+1e-5)
class Block(nn.Module):
    def __init__(s):
        super().__init__(); s.n1,s.n2=Norm(),Norm()
        s.q,s.k,s.v,s.o=(nn.Linear(D,D,bias=False) for _ in range(4)); s.a=nn.Linear(D,M,bias=False); s.b=nn.Linear(M,D,bias=False)
        s.register_buffer('mask',torch.triu(torch.full((T,T),-1e9),1),persistent=False)
    def forward(s,x):
        h=s.n1(x); t=h.shape[1]; w=torch.softmax(s.q(h)@s.k(h).transpose(1,2)/8+s.mask[:t,:t],-1); x=x+s.o(w@s.v(h))
        return x+s.b(F.relu(s.a(s.n2(x))))
class Net(nn.Module):
    def __init__(s): super().__init__(); s.te=nn.Embedding(27,D); s.pe=nn.Embedding(T,D); s.bs=nn.ModuleList(Block() for _ in range(L)); s.n=Norm(); s.out=nn.Linear(D,27,bias=False)
    def forward(s,x):
        h=s.te(x)+s.pe.weight[:x.shape[1]]
        for b in s.bs: h=b(h)
        return s.out(s.n(h))
def order():
    o=['te.weight','pe.weight']
    for i in range(L): o+=[f'bs.{i}.{k}' for k in ('n1.g','n2.g','q.weight','k.weight','v.weight','o.weight','a.weight','b.weight')]
    return o+['n.g','out.weight']
def save(m,f): np.concatenate([m.state_dict()[k].numpy().astype('<f4').ravel() for k in order()]).tofile(f)
def read(f):
    m=Net(); flat=torch.from_numpy(np.fromfile(f,'<f4').copy()); s=m.state_dict(); at=0
    for k in order(): n=s[k].numel(); s[k]=flat[at:at+n].view(s[k].shape); at+=n
    m.load_state_dict(s); return m.eval()
def loss(m,d): return F.cross_entropy(m(d[0]).view(-1,27),d[1].view(-1),ignore_index=-1)
if __name__=='__main__':
    test,val,train=split(); tr,va,te=map(batchify,(train,val,test)); m=Net(); print('params',sum(p.numel() for p in m.parameters()),len(train),len(val),len(test))
    opt=torch.optim.AdamW(m.parameters(),1e-3,weight_decay=.05); N=12000; best=9; t0=time.time()
    for i in range(N):
        for g in opt.param_groups: g['lr']=2e-3*min(1,(i+1)/300)*max(.02,.5*(1+math.cos(3.14159*i/N)))
        j=torch.randint(len(train),(256,)); l=loss(m,(tr[0][j],tr[1][j])); opt.zero_grad(); l.backward(); opt.step()
        if i%500==499:
            with torch.no_grad(): v=loss(m,va).item()
            if v<best: best=v; save(m,'names.bin')
            print(i+1,round(l.item(),4),round(v,4),round(time.time()-t0),flush=True)
    m=read('names.bin')
    with torch.no_grad(): print('test',loss(m,te).item())
    json.dump(test,open('test.json','w'))
