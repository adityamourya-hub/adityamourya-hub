// CPU-only state continuity test for FlashRT. Uses the three tones in tests/dsp.cpp.
#include <algorithm>
#include <cmath>
#include <iostream>
#include <vector>
#include "dsp.hpp"

int main() {
  using namespace flash::dsp;
  constexpr size_t n=30000, channels=3;
  const double tones[]={30,1000,10000};
  std::vector<float> input(n*channels);
  for(size_t t=0;t<n;++t) for(size_t c=0;c<channels;++c)
    input[t*channels+c]=std::sin(6.28318530718*tones[c]*t/30000.);
  std::vector<Sample> baseline(input.size()),out(input.size());
  Frontend ref(channels);
  ref.process(input.data(),baseline.data(),n);
  std::cout << "chunk_frames,state,signal_diffs,power_diffs,spike_diffs,total_channel_samples\n";
  for(auto width:{1,7,32,64,123,128,256,1024,4096,30000}) {
    for(bool reset:{false,true}) {
      Frontend persistent(channels);
      for(size_t t=0;t<n;t+=width) {
        size_t length=std::min(size_t(width),n-t);
        auto run=[&](Frontend& f) {
          f.process(input.data()+t*channels,out.data()+t*channels,length);
        };
        if (reset) { Frontend fresh(channels); run(fresh); }
        else run(persistent);
      }
      size_t signals=0,powers=0,spikes=0;
      for(size_t j=0;j<input.size();++j) {
        signals+=out[j].signal!=baseline[j].signal;
        powers+=out[j].power!=baseline[j].power;
        spikes+=out[j].spike!=baseline[j].spike;
      }
      std::cout << width << ',' << (reset?"reset":"kept") << ',' << signals << ','
                << powers << ',' << spikes << ',' << input.size() << '\n';
      if((!reset || width==30000) && (signals||powers||spikes))return 1;
      if(reset && width==128 && !spikes)return 2;
    }
  }
}
