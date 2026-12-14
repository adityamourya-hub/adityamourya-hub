"""Reproduce the BTCUSDT spot tape figure and summary from the public archive."""

import argparse
import csv
from datetime import datetime, timezone
from hashlib import file_digest
from io import TextIOWrapper
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.request import urlretrieve
from zipfile import ZipFile

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.ticker import FuncFormatter


DAY = "2025-12-15"
STEM = f"BTCUSDT-aggTrades-{DAY}"
URL = f"https://data.binance.vision/data/spot/daily/aggTrades/BTCUSDT/{STEM}.zip"
SHA256 = "f1a68039d86027bf8c8c394c3132b359442269b81cfdcc9993faa77913304bf3"
START_US = int(datetime.fromisoformat(DAY).replace(tzinfo=timezone.utc).timestamp()) * 1_000_000
MINUTES_PER_DAY = 24 * 60
MINUTES_PER_BAR = 5


def summarize(archive):
    with archive.open("rb") as zipped:
        if file_digest(zipped, "sha256").hexdigest() != SHA256:
            raise ValueError("Archive SHA-256 differs from the pinned source.")

    closes = [None] * MINUTES_PER_DAY
    trades = [0] * MINUTES_PER_DAY
    buy_notional = [0.0] * MINUTES_PER_DAY
    sell_notional = [0.0] * MINUTES_PER_DAY
    first_price = None
    previous_id = None
    previous_timestamp = None
    groups = 0

    with ZipFile(archive) as source, source.open(f"{STEM}.csv") as member:
        for row in csv.reader(TextIOWrapper(member, encoding="utf-8")):
            group_id, price, size, first, last, timestamp, buyer_maker, _ = row
            group_id, first, last, timestamp = map(int, (group_id, first, last, timestamp))
            minute = (timestamp - START_US) // 60_000_000
            if not 0 <= minute < MINUTES_PER_DAY or last < first:
                raise ValueError(f"Unexpected trade group {group_id}.")
            if previous_id is not None and (
                group_id != previous_id + 1 or timestamp < previous_timestamp
            ):
                raise ValueError(f"Unexpected sequence at trade group {group_id}.")

            price = float(price)
            notional = price * float(size)
            if buyer_maker == "True":
                sell_notional[minute] += notional
            elif buyer_maker == "False":
                buy_notional[minute] += notional
            else:
                raise ValueError(f"Unexpected buyer-maker flag: {buyer_maker}")

            if first_price is None:
                first_price = price
            closes[minute] = price
            trades[minute] += last - first + 1
            previous_id, previous_timestamp = group_id, timestamp
            groups += 1

    if any(close is None for close in closes):
        raise ValueError("The archive is missing at least one minute of trades.")

    total_notional = sum(buy_notional) + sum(sell_notional)
    peak_minute = max(range(MINUTES_PER_DAY), key=trades.__getitem__)
    print(f"Aggregate records: {groups:,}")
    print(f"Underlying trades (sum of inclusive ID spans): {sum(trades):,}")
    print(f"Gross matched notional: {total_notional:,.2f} USDT")
    print(f"Seller-initiated share of notional: {sum(sell_notional) / total_notional:.2%}")
    print(f"First to last trade: {first_price:,.2f} to {closes[-1]:,.2f} USDT")
    print(f"First-to-last return: {closes[-1] / first_price - 1:+.2%}")
    print(f"Peak trade count: {trades[peak_minute]:,} at {peak_minute // 60:02d}:{peak_minute % 60:02d} UTC")

    net_flow = [
        (sum(buy_notional[start:start + MINUTES_PER_BAR])
         - sum(sell_notional[start:start + MINUTES_PER_BAR])) / 1_000_000
        for start in range(0, MINUTES_PER_DAY, MINUTES_PER_BAR)
    ]
    return closes, net_flow


def plot(closes, net_flow):
    plt.rcParams.update({
        "font.family": "DejaVu Sans",
        "font.size": 10,
        "text.color": "#172436",
        "axes.labelcolor": "#304359",
        "xtick.color": "#42566d",
        "ytick.color": "#42566d",
        "savefig.facecolor": "#ffffff",
    })
    fig, (price_ax, flow_ax) = plt.subplots(
        2, 1, sharex=True, figsize=(9.6, 4.9), height_ratios=(1.15, 1)
    )
    fig.subplots_adjust(left=0.11, right=0.975, top=0.80, bottom=0.15, hspace=0.34)
    fig.text(0.11, 0.933, "BTCUSDT spot trade tape", fontsize=19, fontweight="bold")
    fig.text(0.11, 0.875, "Binance  |  15 December 2025  |  One UTC day", color="#42566d")

    price_ax.plot([(minute + 1) / 60 for minute in range(MINUTES_PER_DAY)],
                  closes, color="#234c80", linewidth=1.4)
    price_ax.set_ylabel("Trade price (USDT)")
    price_ax.yaxis.set_major_formatter(FuncFormatter(lambda value, _: f"{value:,.0f}"))
    price_ax.set_title("Last observed trade in each minute", loc="left", fontsize=10, pad=7)

    width = MINUTES_PER_BAR / 60
    flow_ax.bar([bar * width for bar in range(len(net_flow))], net_flow,
                width=width * 0.9, align="edge",
                color=["#13766d" if value >= 0 else "#b04b35" for value in net_flow])
    flow_ax.axhline(0, color="#8594a4", linewidth=0.8)
    flow_ax.set_ylabel("Net flow (M USDT)")
    flow_ax.set_title("Taker buy minus taker sell notional per 5 minutes", loc="left",
                      fontsize=10, pad=7)
    flow_ax.set_xticks(range(0, 25, 4), [f"{hour:02d}:00" for hour in range(0, 25, 4)])
    flow_ax.set_xlim(0, 24)
    flow_ax.set_xlabel("UTC")
    for axis in (price_ax, flow_ax):
        axis.set_axisbelow(True)
        axis.grid(axis="y", color="#dde4ec", linewidth=0.7)
        axis.tick_params(length=0, pad=5)
        for spine in axis.spines.values():
            spine.set_visible(False)

    output = Path(__file__).resolve().parents[1] / "assets" / "btc-spot-tape.png"
    fig.savefig(output, dpi=145)
    plt.close(fig)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, help="Use a local copy of the source ZIP.")
    args = parser.parse_args()
    if args.archive is not None:
        plot(*summarize(args.archive))
        return
    with TemporaryDirectory() as temp:
        archive = Path(temp) / f"{STEM}.zip"
        urlretrieve(URL, archive)
        plot(*summarize(archive))


if __name__ == "__main__":
    main()
