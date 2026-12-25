"""Exports the names model to ExecuTorch at three precisions and measures each on this machine's CPU.

    pip install executorch==1.6.0
    python bench.py
"""
import json,os,statistics,time,warnings,torch
warnings.filterwarnings('ignore'); torch.set_num_threads(1)
from train import batchify,read
from torchao.quantization import quantize_,Int8DynamicActivationIntxWeightConfig
from torchao.quantization.granularity import PerAxis,PerGroup
from executorch.exir import to_edge_transform_and_lower,ExecutorchBackendConfig
from executorch.backends.xnnpack.partition.xnnpack_partitioner import XnnpackPartitioner
from executorch.runtime import Runtime
class Wrap(torch.nn.Module):
    def __init__(s,m): super().__init__(); s.m=m
    def forward(s,x): return s.m(x)
x,y=batchify(json.load(open('test.json'))); rt=Runtime.get(); out=[]
for name,bits in (('32-bit',32),('8-bit',8),('4-bit',4)):
    m=read('names.bin')
    if bits==8: quantize_(m,Int8DynamicActivationIntxWeightConfig(weight_dtype=torch.int8,weight_granularity=PerAxis(0)))
    if bits==4: quantize_(m,Int8DynamicActivationIntxWeightConfig(weight_dtype=torch.int4,weight_granularity=PerGroup(32)))
    ep=torch.export.export(Wrap(m),(x[:1],),strict=True)
    pte=to_edge_transform_and_lower(ep,partitioner=[XnnpackPartitioner()]).to_executorch()
    f=f'names-{bits}.pte'; open(f,'wb').write(pte.buffer)
    meth=rt.load_program(f).load_method('forward'); tot=cnt=0; ts=[]
    for i in range(50): meth.execute([x[:1]])
    for i in range(len(x)):
        a=x[i:i+1].contiguous(); t=time.perf_counter(); r=meth.execute([a])[0]; ts.append(time.perf_counter()-t)
        k=y[i]>=0; tot+=torch.nn.functional.cross_entropy(r[0][k],y[i][k],reduction='sum').item(); cnt+=int(k.sum())
    q=statistics.quantiles(ts,n=20); d=dict(name=name,bytes=os.path.getsize(f),loss=round(tot/cnt,4),p50_us=round(statistics.median(ts)*1e6,1),p95_us=round(q[18]*1e6,1)); out.append(d); print(d,flush=True)
