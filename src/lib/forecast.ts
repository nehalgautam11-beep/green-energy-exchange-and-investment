type SeriesPoint = { t: number; v: number };

function syntheticSeries(seed: number, base: number): SeriesPoint[] {
  const out: SeriesPoint[] = [];
  let x = seed;
  let value = base;
  for (let i = 0; i < 96; i++) {
    x = (x * 1664525 + 1013904223) >>> 0;
    const noise = ((x % 1000) / 1000 - 0.5) * (base * 0.012);
    const trend = Math.sin(i / 12) * (base * 0.01);
    value = Math.max(1, value + noise + trend);
    out.push({ t: i, v: Number(value.toFixed(2)) });
  }
  return out;
}

export function buildSyntheticMarket(base: number, seed: number) {
  return syntheticSeries(seed, base);
}

// Lightweight ARIMA(1,1,1)-style approximation for UI forecasting.
export function forecastArimaLike(series: SeriesPoint[], steps = 8) {
  if (series.length < 6) return [];
  const diff: number[] = [];
  for (let i = 1; i < series.length; i++) diff.push(series[i].v - series[i - 1].v);
  const meanDiff = diff.reduce((a, b) => a + b, 0) / diff.length;
  const phi = 0.55;
  const theta = 0.25;
  let last = series[series.length - 1].v;
  let prevErr = 0;
  const out: Array<{ step: number; price: number }> = [];
  for (let i = 1; i <= steps; i++) {
    const estDiff = meanDiff + phi * (diff[diff.length - 1] ?? 0) + theta * prevErr;
    const next = Math.max(1, Number((last + estDiff).toFixed(2)));
    prevErr = estDiff - meanDiff;
    out.push({ step: i, price: next });
    last = next;
  }
  return out;
}

