# Aditya Mourya

I study electronics at NSUT Delhi. I work on event-driven systems, numerical methods, and market data. In hardware I check state transitions against an independent model. In market research I use the same discipline to check what was observable at decision time and how fees and fill assumptions affect the result.

## Selected work

| Project | What I measured |
| :--- | :--- |
| [Crypto grid simulator](https://github.com/adityamourya-hub/quant_grid) | In one seven-day synthetic run, 470 orders produced 431 simulated fills. A 13.5% price rise took the market above the grid, leaving a short position and **−2.95 USDT** after modeled fees. The repo reports all 10 seeds. |
| [HamiltonianFlowNet](https://github.com/adityamourya-hub/hamiltonian-flow-net) | In a float64 check on 200 sampled points, the maximum entrywise error in the symplectic identity was **≤ 3 × 10⁻¹³**. A separate phase-space demo compares the canonical map with an unconstrained MLP. |
| [Five-stage RV32I core](https://github.com/adityamourya-hub/rv32i-pipelined-processor) | **40/40** official RV32I instruction tests passed in RTL simulation, with instruction retirement checked against an independent Python simulator. |
| [Event-driven RTL pipeline](https://github.com/adityamourya-hub/neuromorphic-lif-pipeline) | **Zero mismatches over 6,418 simulated cycles** against a bit-exact Python model. The project also tests the asynchronous FIFO at three clock ratios. |

## Market data note · BTCUSDT spot

I looked at how trading activity clustered over one UTC day on Binance, using the **15 December 2025** spot aggregate-trade archive.

![Binance BTCUSDT on 15 December 2025. Top panel shows the last trade in each minute. Bottom panel shows five-minute taker buy minus taker sell notional.](assets/btc-spot-tape.png)

| Measure | Result |
| :--- | ---: |
| Aggregate records / underlying trades | 1,479,934 / 6,747,167 |
| Gross matched notional | 1.733 billion USDT |
| Seller-initiated share of notional | 51.50% |
| First-to-last trade return | −1.97% |
| Busiest UTC minute by trade count | 27,951 trades at 15:03 |

A buyer-maker record counts as seller-initiated. I sum price × size for notional and use the inclusive trade-ID spans for the underlying trade count. The 15:03 burst is the kind of interval I'd use to stress-test replay throughput. For a fill study I'd pair this trade tape with synchronized quotes or order-book updates, then model latency, queue position, and fees. [Source archive](https://data.binance.vision/data/spot/daily/aggTrades/BTCUSDT/BTCUSDT-aggTrades-2025-12-15.zip) · [Reproduction script](research/btc_trade_tape.py)

<details>
<summary>Reproduce the figure and numbers</summary>

From this repository with Python 3.11 or newer:

```bash
python -m pip install matplotlib
python research/btc_trade_tape.py
```

The script fetches the dated archive and checks its SHA-256 before reading it.

</details>

## How I choose a data API

| Source | Where it helps |
| :--- | :--- |
| [Binance aggregate trades](https://developers.binance.com/docs/binance-spot-api-docs/rest-api/market-data-endpoints#compressedaggregate-trades-list) | The public archive gives me reproducible crypto trade replay, aggressor-side flow, and burst-rate measurements. A book feed is needed for spreads and resting liquidity. |
| [Databento MBO](https://databento.com/docs/schemas/mbo) | For supported venues, order-level add, cancel, and execution messages let me rebuild the book and simulate queue position and passive fills. |
| [OANDA v20 pricing](https://developer.oanda.com/rest-live-v20/pricing-ep/) | Timestamped broker bid/ask prices are useful for measuring the spreads a spot FX or XAU/USD strategy would see on that feed. The pricing stream is sampled. |
| [FRED/ALFRED](https://fred.stlouisfed.org/docs/api/fred/realtime_period.html) | Vintage data lets me align macro features with what was published at the time, avoiding look-ahead from later revisions. |
| [IBKR Web API](https://www.interactivebrokers.com/campus/ibkr-api-page/web-api-trading/) | Paper trading is where I'd test order-state transitions and error handling for my [IBKR gateway prototype](https://github.com/adityamourya-hub/interactive-brokers-web-api). |

<details>
<summary>More engineering projects</summary>

- [APB UART IP](https://github.com/adityamourya-hub/apb-uart-ip)
- [FPGA DVS event filter](https://github.com/adityamourya-hub/fpga_dvs_event_processing)
- [LiDAR–IMU–wheel fusion](https://github.com/adityamourya-hub/lidar_imu_sensor)
- [GPS-spoofing detection](https://github.com/adityamourya-hub/gps_spoofing_detection)
- [Frontier-exploration AMR](https://github.com/adityamourya-hub/exploration_amr)
- [micro-ROS obstacle rover](https://github.com/adityamourya-hub/microros-obstacle-rover)
- [Conveyor tracker](https://github.com/adityamourya-hub/tracker-gaurdex.ai)
- [Hybrid GA–AOA scheduler](https://github.com/adityamourya-hub/hybrid-ga-aoa-scheduling)
- [Bilingual voice agent](https://github.com/adityamourya-hub/physio-voice-agent)

</details>
