"""Check tick-phase sensitivity of the first four events in two_patches.csv."""
import csv
from pathlib import Path
import sys

root = Path(sys.argv[1]).resolve()
sys.path.insert(0, str(root))
from python_reference.lif_model import Decoder, LIFCore

with (root / "examples/two_patches.csv").open() as f:
    events = [tuple(map(int, row)) for row in list(csv.reader(f))[1:5]]
assert [t for t,x,y,p in events]==[0,20,40,60]
d = Decoder()
rows = []
for start in range(1 << d.tick_shift):
    neuron = LIFCore()
    fires = 0
    for t,x,y,pol in events:
        cell, weight, tick = d.decode(x,y,pol,t+start)
        assert (cell,weight)==(0,256)
        fires += neuron.process(cell,weight,tick)
    rows.append((start,start+60,fires,neuron.v[0]))
with open('phase.csv','w',newline='') as f:
    writer=csv.writer(f)
    writer.writerow(['start_us','end_us','spikes','final_charge_after_reset'])
    writer.writerows(rows)
print('Offset 963 and 964 us:',rows[963:965])
print('Firing offsets:',sum(x[2] for x in rows),'of',len(rows))
assert [x[0] for x in rows if not x[2]]==list(range(964,1024))
assert rows[963]==(963,1023,1,0) and rows[964]==(964,1024,0,976)
