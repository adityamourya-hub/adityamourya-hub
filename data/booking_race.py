"""Two requests, one calendar. Run with python3 booking_race.py (standard library).

This is a reduced SQLite example, independent of the FastAPI application.
Unsafe mode deliberately separates the availability read from the write.
A barrier makes both reads see the same empty calendar. Protected mode
starts both transactions at once and lets SQLite choose the first writer.
"""
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory
from threading import Barrier


def race(b_start, protected):
    with TemporaryDirectory() as tmp:
        db = Path(tmp) / "calendar.db"
        with closing(sqlite3.connect(db)) as c:
            c.execute("PRAGMA journal_mode=WAL")
            c.execute("CREATE TABLE visits (start INTEGER UNIQUE, finish INTEGER)")

        ready = Barrier(2, timeout=8)

        def book(start, finish):
            with closing(sqlite3.connect(db, isolation_level=None, timeout=5)) as c:
                if protected:
                    ready.wait()
                    c.execute("BEGIN IMMEDIATE")
                conflict = c.execute(
                    "SELECT 1 FROM visits WHERE start < ? AND finish > ?",
                    (finish, start),
                ).fetchone()
                if conflict:
                    c.rollback()
                    return "overlap"
                if not protected:
                    ready.wait()
                try:
                    c.execute("INSERT INTO visits VALUES (?, ?)", (start, finish))
                    c.commit()
                    return "booked"
                except sqlite3.IntegrityError:
                    return "duplicate start"

        with ThreadPoolExecutor(max_workers=2) as pool:
            a = pool.submit(book, 0, 45)
            b = pool.submit(book, b_start, b_start + 30)
            return sorted([a.result(), b.result()])


if __name__ == "__main__":
    for offset in (0, 15, 30, 45, 60):
        for locked in (False, True):
            outcomes = race(offset, locked)
            other = "booked"
            if offset < 45 and locked:
                other = "overlap"
            elif offset == 0:
                other = "duplicate start"
            assert outcomes == ["booked", other], (offset, locked, outcomes)
            print(f"B at +{offset:2} min, protected={locked!s:5}  {', '.join(outcomes)}")
