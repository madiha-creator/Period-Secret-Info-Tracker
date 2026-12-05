"""Backtests ways to predict the next cycle length, picks the best, exports lib/model.js for the app.

Simulated data (default):   python train.py
Real data, dates:           python train.py --real file.csv --id-col ID --start-col START --end-col END
Real data, lengths only:    python train.py --real file.csv --id-col ID --order-col N --length-col LEN

The app predicts on the phone. This script only runs on a laptop, with no personal data.
"""
import argparse, json, datetime as dt
import numpy as np, pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

ap = argparse.ArgumentParser()
ap.add_argument('--real'); ap.add_argument('--id-col'); ap.add_argument('--start-col'); ap.add_argument('--end-col')
ap.add_argument('--length-col', help='column that already holds the cycle length in days'); ap.add_argument('--order-col', help='cycle number inside each person (1, 2, 3...)')
ap.add_argument('--inclusive', action='store_true', help='add 1 day if the end date is the last day of the cycle')
ap.add_argument('--out', default='../lib/model.js'); ap.add_argument('--facts-out', default='../lib/facts.js')
ap.add_argument('--credit', default='a public research dataset', help='who made the data, shown to users, e.g. "Marquette University (via Kaggle)"')
a = ap.parse_args()
WINDOW = 6

if a.real:
    raw = pd.read_csv(a.real)
    if a.id_col and a.length_col:
        order = pd.to_numeric(raw[a.order_col], errors='coerce') if a.order_col else raw.groupby(a.id_col).cumcount() + 1
        df = pd.DataFrame({'user_id': raw[a.id_col].astype(str), 'order': order, 'cycle_length': pd.to_numeric(raw[a.length_col], errors='coerce')})
        df = df.dropna().sort_values(['user_id', 'order'])
        run = df.groupby('user_id')['order'].transform(lambda x: (x.diff() != 1).cumsum())   # a missing cycle breaks the run
        df['user_id'] = df['user_id'] + '_' + run.astype(str)
    elif a.id_col and a.start_col and a.end_col:
        s, e = pd.to_datetime(raw[a.start_col], errors='coerce'), pd.to_datetime(raw[a.end_col], errors='coerce')
        df = pd.DataFrame({'user_id': raw[a.id_col], 'start': s, 'cycle_length': (e - s).dt.days + (1 if a.inclusive else 0)})
        df = df.dropna().sort_values(['user_id', 'start'])
    else:
        raise SystemExit('Columns found: %s\nPass --id-col with --length-col, or with --start-col and --end-col.' % list(raw.columns))
    source = 'real data from ' + a.credit
else:
    df = pd.read_csv('data/synthetic_cycles.csv')
    source = 'SIMULATED data (not real people)'

df = df[(df.cycle_length >= 15) & (df.cycle_length <= 90)]          # same filter as the app
seqs = {u: g.cycle_length.tolist() for u, g in df.groupby('user_id') if len(g) >= 4}
users = sorted(seqs); rng = np.random.default_rng(1); rng.shuffle(users)
cut = int(len(users) * 0.8); train_u, test_u = users[:cut], users[cut:]     # prior is learned on train users only

train_all = np.concatenate([seqs[u] for u in train_u])
prior_mean = float(train_all.mean())
within_sd = float(np.mean([np.std(seqs[u], ddof=1) for u in train_u]))

def shrunk(hist, k):
    h = hist[-WINDOW:]; n = len(h)
    return (n * np.mean(h) + k * prior_mean) / (n + k)

def half_width(hist, k):
    h = hist[-WINDOW:]; n = len(h)
    s = np.std(h, ddof=1) if n > 1 else 0.0
    return max(2, int(np.floor(1.5 * np.sqrt((n * s * s + k * within_sd ** 2) / (n + k)) + 0.5)))

methods = {'Population average': lambda h: prior_mean, 'Last cycle': lambda h: h[-1],
           'Own average (last 6)': lambda h: np.mean(h[-WINDOW:]), 'Own average + population (shrunk)': None}

def evaluate(k):
    err = {m: [] for m in methods}; covered = []
    for u in test_u:
        L = seqs[u]
        for i in range(2, len(L)):                       # needs 2 past cycles, like the app
            hist, actual = L[:i], L[i]
            for m, f in methods.items():
                p = shrunk(hist, k) if f is None else f(hist)
                err[m].append(abs(p - actual))
            covered.append(abs(shrunk(hist, k) - actual) <= half_width(hist, k))
    return {m: float(np.mean(v)) for m, v in err.items()}, float(np.mean(covered)), err

ks = [0, 1, 2, 3, 4, 6, 8, 12]
scores = {k: evaluate(k)[0]['Own average + population (shrunk)'] for k in ks}
best_k = min(scores, key=scores.get)
mae, coverage, err = evaluate(best_k)
print('Source:', source); print('Users: train %d, test %d | cycles: %d' % (len(train_u), len(test_u), len(df)))
print('Prior mean %.1f days, typical within-person sd %.1f, best shrink k = %d' % (prior_mean, within_sd, best_k))
for m, v in mae.items(): print('  MAE %-36s %.2f days' % (m, v))
print('  Predicted range covered the real length %.0f%% of the time' % (coverage * 100))

model = {'source': source, 'trained_on': dt.date.today().isoformat(), 'users': len(users), 'cycles': int(len(df)),
         'priorMean': round(prior_mean, 2), 'withinSd': round(within_sd, 2), 'shrinkK': best_k, 'window': WINDOW,
         'backtestMae': {m: round(v, 2) for m, v in mae.items()}, 'rangeCoverage': round(coverage, 3)}
open(a.out, 'w').write('// Written by data-science/train.py. Do not edit by hand.\nexport default ' + json.dumps(model, indent=2) + ';\n')
print('Wrote', a.out)

if a.real and a.id_col and a.length_col:      # facts that Didi quotes before it falls back to AI
    def spread(col_prefix):
        cols = [c for c in raw.columns if c.lower().startswith(col_prefix.lower())]
        v = pd.to_numeric(raw[cols[0]], errors='coerce').dropna() if cols else pd.Series(dtype=float)
        v = v[(v >= 1) & (v <= 60)]
        return None if len(v) < 30 else {'median': int(v.median()), 'p25': int(v.quantile(.25)), 'p75': int(v.quantile(.75)), 'n': int(len(v))}
    L = df.cycle_length
    pct = lambda m: round(float(m.mean()) * 100)
    facts = {'credit': a.credit, 'cycles': int(len(L)), 'women': int(raw[a.id_col].nunique()),
             'cycle': {'median': int(L.median()), 'p10': int(L.quantile(.1)), 'p25': int(L.quantile(.25)), 'p75': int(L.quantile(.75)), 'p90': int(L.quantile(.9)),
                       'pctIn21to35': pct((L >= 21) & (L <= 35)), 'pctOutside21to35': pct((L < 21) | (L > 35)), 'pctOver35': pct(L > 35), 'pctOver45': pct(L > 45),
                       'withinSd': round(within_sd, 1)},
             'ovulationDay': spread('EstimatedDayofO'), 'lutealLength': spread('LengthofLutealPh')}
    open(a.facts_out, 'w').write('// Written by data-science/train.py from the real dataset. Do not edit by hand.\nexport default ' + json.dumps(facts, indent=2) + ';\n')
    print('Wrote', a.facts_out)

fig, ax = plt.subplots(1, 2, figsize=(11, 4))
ax[0].hist(df.cycle_length.clip(upper=60), bins=range(15, 62), color='#0f0f0f'); ax[0].set_title('Cycle lengths (days)'); ax[0].set_xlabel('days')
ax[1].barh(list(mae), list(mae.values()), color='#2563ff'); ax[1].set_title('Backtest error (lower is better)'); ax[1].set_xlabel('mean absolute error, days')
fig.suptitle('Data: ' + source, fontsize=9); fig.tight_layout(); fig.savefig('outputs/analysis.png', dpi=150)
