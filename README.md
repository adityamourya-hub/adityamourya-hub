# Aditya Mourya

I build digital circuits and real-time software for processing sensor signals. ECE at NSUT, Delhi.

### [What makes a neuron fire in Verilog?](https://github.com/adityamourya-hub/neuromorphic-lif-pipeline)

Each input adds 300 to the membrane potential. The threshold is 1,000. Watch `v_mem` climb, then look at `spike` on the clock edge where the neuron resets.

[![Verilog simulation showing membrane potential accumulating and resetting when the neuron fires](https://raw.githubusercontent.com/adityamourya-hub/neuromorphic-lif-pipeline/main/docs/demo/lif_neuron_waveform.png)](https://github.com/adityamourya-hub/neuromorphic-lif-pipeline/blob/main/docs/demo/lif_neuron_waveform.png)

Icarus Verilog simulation · [Reproduce the trace](https://github.com/adityamourya-hub/neuromorphic-lif-pipeline/blob/main/scripts/demo/make_demo.sh) · [Explore the Python and RTL checks](https://github.com/adityamourya-hub/neuromorphic-lif-pipeline/blob/main/scripts/run_regression.sh)

### More experiments

- [Event camera filter](https://github.com/adityamourya-hub/fpga_dvs_event_processing) — How much noise can a circuit reject by checking when nearby pixels last fired?
- [FlashRT](https://github.com/adityamourya-hub/-FlashRT) — C++20 experiments with fixed-size buffers and deadline-aware scheduling for streaming signals.
