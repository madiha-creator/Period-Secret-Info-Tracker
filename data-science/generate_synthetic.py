"""Makes SIMULATED cycle data for demos and tests. It is not real people's data.
Run: python generate_synthetic.py
"""
import numpy as np, pandas as pd

rng = np.random.default_rng(7)
rows = []
for user in range(1, 501):
    mean = np.clip(rng.normal(29, 3.5), 22, 40)       # each person has her own usual length
    sd = np.clip(rng.lognormal(np.log(2.5), 0.4), 1, 6)  # and her own steadiness
    start = pd.Timestamp('2022-01-01') + pd.Timedelta(days=int(rng.integers(0, 60)))
    for n in range(1, 13):
        length = int(round(rng.normal(mean, sd)))
        if rng.random() < 0.05:                        # now and then a cycle is far off
            length += int(rng.choice([-1, 1]) * rng.integers(7, 15))
        length = max(length, 15)
        rows.append((user, n, start.date().isoformat(), length))
        start += pd.Timedelta(days=length)

pd.DataFrame(rows, columns=['user_id', 'cycle_no', 'cycle_start', 'cycle_length']).to_csv('data/synthetic_cycles.csv', index=False)
print(len(rows), 'simulated cycles written to data/synthetic_cycles.csv')
