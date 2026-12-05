'use client';
import { useEffect, useState } from 'react';

export default function DataScience() {
  const [benchmark, setBenchmark] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/data-science/benchmark')
      .then(async (res) => {
        if (!res.ok) throw new Error('The benchmark is unavailable right now.');
        return res.json();
      })
      .then(setBenchmark)
      .catch((err) => setError(err.message));
  }, []);

  return (
    <main>
      <a href="/">Back to Notes</a>
      <h1>Model lab</h1>
      <p>This service summarizes the bundled synthetic dataset only. It never receives your cycle dates.</p>
      {error && <p role="alert">{error}</p>}
      {!benchmark && !error && <p role="status">Loading the synthetic benchmark…</p>}
      {benchmark && (
        <section className="card" aria-live="polite">
          <h2>Dataset snapshot</h2>
          <p><b>{benchmark.source}</b></p>
          <ul>
            <li>{benchmark.users.toLocaleString()} simulated people and {benchmark.cycles.toLocaleString()} simulated cycles</li>
            <li>Mean cycle length: {benchmark.mean_cycle_length_days} days</li>
            <li>Median cycle length: {benchmark.median_cycle_length_days} days</li>
            <li>Range: {benchmark.min_cycle_length_days}–{benchmark.max_cycle_length_days} days</li>
            <li>{benchmark.cycles_21_to_35_days_percent}% of synthetic cycles were 21–35 days</li>
          </ul>
          <p><small>This demonstration is not medical evidence or medical advice.</small></p>
        </section>
      )}
    </main>
  );
}
