// GARCH(1,1) — Bollerslev (1986), building on Engle (1982).
export const OMEGA = 0.02;
export const ALPHA1 = 0.15;
export const BETA1 = 0.8;

/** Long-run unconditional variance: omega / (1 - alpha1 - beta1) */
export const LONG_RUN_VARIANCE = OMEGA / (1 - ALPHA1 - BETA1);
export const LONG_RUN_VOL = Math.sqrt(LONG_RUN_VARIANCE);

/** sigma^2_t = omega + alpha1 * eps^2_{t-1} + beta1 * sigma^2_{t-1} */
export function nextVariance(prevVariance: number, prevShock: number): number {
  return OMEGA + ALPHA1 * prevShock * prevShock + BETA1 * prevVariance;
}

/** Standard normal draw via Box-Muller. */
export function standardNormal(): number {
  const u1 = Math.random();
  const u2 = Math.random();
  return Math.sqrt(-2 * Math.log(u1 || Number.EPSILON)) * Math.cos(2 * Math.PI * u2);
}

/** eps_t = sigma_t * z_t */
export function generateShock(variance: number): number {
  return Math.sqrt(variance) * standardNormal();
}

export interface Day {
  price: number;
  variance: number;
  volatility: number;
  shock: number;
}

export function generatePriceSeries(days: number, startPrice: number): Day[] {
  const series: Day[] = [];
  let variance = LONG_RUN_VARIANCE;
  let price = startPrice;

  for (let i = 0; i < days; i++) {
    const shock = generateShock(variance);
    price = price + shock;
    series.push({ price, variance, volatility: Math.sqrt(variance), shock });
    variance = nextVariance(variance, shock);
  }

  return series;
}

/** Margin % from the GARCH forecast, scaled around a 10% baseline. */
export function marginFromVolatility(volatility: number): number {
  return Math.min(25, Math.max(5, Math.round(10 + (volatility / LONG_RUN_VOL) * 8)));
}