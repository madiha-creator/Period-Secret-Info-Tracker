import csv
import statistics
from functools import lru_cache
from pathlib import Path

from fastapi import FastAPI

app = FastAPI(title="Period Info Tracker Data Science API", docs_url=None, redoc_url=None, openapi_url=None)
DATA_FILE = Path(__file__).parent / "data" / "synthetic_cycles.csv"


def summarize_cycles(rows: list[tuple[str, int]]) -> dict[str, int | float | str | bool]:
    if not rows:
        raise ValueError("The synthetic cycle dataset is empty.")

    lengths = [length for _, length in rows]
    usual_range = sum(21 <= length <= 35 for length in lengths)
    return {
        "source": "SIMULATED data (not real people)",
        "personal_data_used": False,
        "users": len({user_id for user_id, _ in rows}),
        "cycles": len(lengths),
        "mean_cycle_length_days": round(statistics.mean(lengths), 1),
        "median_cycle_length_days": statistics.median(lengths),
        "min_cycle_length_days": min(lengths),
        "max_cycle_length_days": max(lengths),
        "cycles_21_to_35_days_percent": round(100 * usual_range / len(lengths), 1),
    }


@lru_cache(maxsize=1)
def benchmark() -> dict[str, int | float | str | bool]:
    with DATA_FILE.open(newline="", encoding="utf-8") as file:
        rows = [
            (row["user_id"], int(row["cycle_length"]))
            for row in csv.DictReader(file)
        ]
    return summarize_cycles(rows)


@app.get("/benchmark")
def read_benchmark() -> dict[str, int | float | str | bool]:
    return benchmark()
