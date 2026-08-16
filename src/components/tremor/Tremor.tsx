import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Anchor, Gauge, ShieldHalf, RotateCcw } from "lucide-react";
import {
  generatePriceSeries,
  nextVariance,
  marginFromVolatility,
  LONG_RUN_VARIANCE,
  LONG_RUN_VOL,
  type Day,
} from "@/lib/garch";
import { CountUp } from "./CountUp";
import { Horizon } from "./Horizon";
import { TheoryFooter } from "./TheoryFooter";
import { useReducedMotion } from "./useReducedMotion";

type Regime = "CALM" | "STORMY";

interface GameState {
  step: number;
  series: Day[];
  pausedIndex: number;
  prediction: Regime | null;
  actualRegime: Regime | null;
  marginGuess: number;
  actualMargin: number;
}

const DAYS = 40;
const START_PRICE = 100;

function freshState(step = 0): GameState {
  const series = generatePriceSeries(DAYS, START_PRICE);
  const lo = Math.floor(DAYS * 0.6);
  const hi = Math.floor(DAYS * 0.7);
  const pausedIndex = lo + Math.floor(Math.random() * (hi - lo + 1));
  const paused = series[pausedIndex]!;
  const forecast = nextVariance(paused.variance, paused.shock);

  return {
    step,
    series,
    pausedIndex,
    prediction: null,
    actualRegime: forecast > LONG_RUN_VARIANCE ? "STORMY" : "CALM",
    marginGuess: 12,
    actualMargin: marginFromVolatility(Math.sqrt(forecast)),
  };
}

export function Tremor() {
  const reduced = useReducedMotion();
  const [state, setState] = useState<GameState>(() => freshState());
  const [visible, setVisible] = useState(2);
  const [revealed, setRevealed] = useState(false);
  const [marginRevealed, setMarginRevealed] = useState(false);
  const rafRef = useRef<number | null>(null);

  const { step, series, pausedIndex, prediction, actualRegime, marginGuess, actualMargin } = state;
  const pausedDay = series[pausedIndex]!;

  const reset = useCallback(() => {
    setState(freshState(0));
    setVisible(2);
    setRevealed(false);
    setMarginRevealed(false);
  }, []);

  // Animate the horizon line forward to a target index.
  const animateTo = useCallback(
    (target: number, durationMs: number) => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      const from = visible;
      if (reduced) {
        setVisible(target);
        return;
      }
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / durationMs);
        setVisible(Math.round(from + (target - from) * t));
        if (t < 1) rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    },
    [visible, reduced],
  );

  useEffect(() => () => void (rafRef.current && cancelAnimationFrame(rafRef.current)), []);

  // Screen 1: watch the sea for ~15s
  useEffect(() => {
    if (step !== 1) return;
    animateTo(pausedIndex + 1, reduced ? 0 : 15000);
    const id = setTimeout(() => setState((s) => ({ ...s, step: 2 })), reduced ? 1200 : 15400);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const lastFive = useMemo(
    () => series.slice(Math.max(0, pausedIndex - 4), pausedIndex + 1),
    [series, pausedIndex],
  );

  const choose = (choice: Regime) => {
    setState((s) => ({ ...s, prediction: choice }));
    setRevealed(true);
    animateTo(series.length, reduced ? 0 : 2600);
  };

  const correct = prediction === actualRegime;

  return (
    <div className="min-h-screen bg-background">
      <main className="mx-auto w-full max-w-3xl px-6 pt-16 pb-4 sm:pt-24">
        {step === 0 && (
          <section className="rise-in text-center">
            <p className="text-xs tracking-[0.35em] text-muted-foreground uppercase">
              GARCH(1,1) · Engle, Nobel 2003
            </p>
            <h1 className="font-display mt-6 text-6xl leading-[0.95] font-semibold tracking-tight sm:text-8xl">
              Tremor
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Can you predict tomorrow&apos;s weather — not the direction, just how wild it&apos;ll
              be?
            </p>
            <button
              onClick={() => setState((s) => ({ ...s, step: 1 }))}
              className="mt-10 rounded-2xl bg-primary px-9 py-4 text-sm font-medium tracking-wide text-primary-foreground shadow-[var(--shadow-soft)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
            >
              Start
            </button>
          </section>
        )}

        {step >= 1 && step <= 3 && (
          <section className="rise-in">
            <div className="card-soft overflow-hidden p-2 sm:p-4">
              <Horizon
                series={series}
                visibleCount={visible}
                markerIndex={step >= 2 ? pausedIndex : null}
              />
            </div>
          </section>
        )}

        {step === 1 && (
          <section className="mt-10 text-center">
            <h2 className="font-display text-3xl font-semibold">Watch the sea</h2>
            <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
              Forty days of price, drawn by a real GARCH(1,1) process. Just watch — the rhythm
              matters more than any single day.
            </p>
          </section>
        )}

        {step === 2 && (
          <section className="mt-10">
            <h2 className="font-display text-center text-3xl font-semibold">
              Predict the weather
            </h2>

            <div className="mt-8 grid grid-cols-5 gap-3">
              {lastFive.map((d, i) => (
                <div key={i} className="card-soft px-2 py-4 text-center">
                  <p className="text-[10px] tracking-widest text-muted-foreground uppercase">
                    Day {pausedIndex - lastFive.length + 2 + i}
                  </p>
                  <p className="font-display mt-1 text-lg font-semibold sm:text-2xl">
                    <CountUp value={d.volatility} decimals={2} />
                  </p>
                  <p className="text-[10px] text-muted-foreground">σ</p>
                </div>
              ))}
            </div>

            {!revealed ? (
              <>
                <p className="mt-8 text-center text-lg">Will tomorrow be calm or stormy?</p>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <button
                    onClick={() => choose("CALM")}
                    className="rounded-2xl bg-calm px-6 py-6 font-display text-2xl font-semibold text-calm-foreground shadow-[var(--shadow-soft)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    CALM
                  </button>
                  <button
                    onClick={() => choose("STORMY")}
                    className="rounded-2xl bg-storm px-6 py-6 font-display text-2xl font-semibold text-storm-foreground shadow-[var(--shadow-soft)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    STORMY
                  </button>
                </div>
              </>
            ) : (
              <div className="rise-in card-soft mt-8 p-8 text-center">
                <p className="text-xs tracking-[0.3em] text-muted-foreground uppercase">
                  The model says {actualRegime}
                </p>
                <p className="font-display mt-3 text-2xl leading-snug font-semibold">
                  {correct
                    ? `You read the swell right — the sea turned ${actualRegime!.toLowerCase()}.`
                    : `The sea turned ${actualRegime!.toLowerCase()} instead — the last few days were quietly pointing there.`}
                </p>
                <p className="mt-4 text-muted-foreground">
                  Recent volatility predicts near-future volatility — Engle&apos;s whole discovery
                  in one moment. Notice you weren&apos;t asked to guess up or down, just how wild
                  the ride would be.
                </p>
                <button
                  onClick={() => setState((s) => ({ ...s, step: 3 }))}
                  className="mt-8 rounded-2xl bg-primary px-8 py-3.5 text-sm font-medium text-primary-foreground shadow-[var(--shadow-soft)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  Set the margin
                </button>
              </div>
            )}
          </section>
        )}

        {step === 3 && (
          <section className="mt-10">
            <h2 className="font-display text-center text-3xl font-semibold">Set the margin</h2>
            <p className="mx-auto mt-3 max-w-lg text-center text-muted-foreground">
              You&apos;ve seen the sea. How much deposit would you demand tonight?
            </p>

            <div className="card-soft mt-8 p-8">
              <label
                htmlFor="margin"
                className="flex items-baseline justify-between text-sm text-muted-foreground"
              >
                Required Margin %
                <span className="font-display text-4xl font-semibold text-foreground">
                  <CountUp value={marginGuess} suffix="%" />
                </span>
              </label>
              <input
                id="margin"
                type="range"
                min={5}
                max={25}
                step={1}
                value={marginGuess}
                disabled={marginRevealed}
                onChange={(e) =>
                  setState((s) => ({ ...s, marginGuess: Number(e.target.value) }))
                }
                className="mt-6 h-2 w-full cursor-pointer appearance-none rounded-full bg-secondary accent-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              />
              <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                <span>5%</span>
                <span>25%</span>
              </div>

              {!marginRevealed ? (
                <button
                  onClick={() => setMarginRevealed(true)}
                  className="mt-8 w-full rounded-2xl bg-primary px-8 py-3.5 text-sm font-medium text-primary-foreground shadow-[var(--shadow-soft)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  Lock it in
                </button>
              ) : (
                <div className="rise-in mt-8 border-t border-border pt-8 text-center">
                  <p className="text-xs tracking-[0.3em] text-muted-foreground uppercase">
                    GARCH says
                  </p>
                  <p className="font-display mt-2 text-6xl font-semibold text-primary">
                    <CountUp value={actualMargin} suffix="%" duration={900} />
                  </p>
                  <p className="mt-5 text-muted-foreground">
                    Real exchanges do exactly this — when GARCH predicts higher volatility, required
                    margin rises. You just set a real risk parameter.
                  </p>
                  <button
                    onClick={() => setState((s) => ({ ...s, step: 4 }))}
                    className="mt-8 rounded-2xl bg-primary px-8 py-3.5 text-sm font-medium text-primary-foreground shadow-[var(--shadow-soft)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    Where this runs
                  </button>
                </div>
              )}
            </div>

            <p className="mt-4 text-center text-xs text-muted-foreground">
              Long-run σ̄ = <CountUp value={LONG_RUN_VOL} decimals={2} /> · forecast σ ={" "}
              <CountUp value={Math.sqrt(nextVariance(pausedDay.variance, pausedDay.shock))} decimals={2} />
            </p>
          </section>
        )}

        {step === 4 && (
          <section className="rise-in">
            <h2 className="font-display text-center text-3xl font-semibold">
              Where this actually runs
            </h2>

            <div className="mt-10 space-y-4">
              {[
                {
                  Icon: Gauge,
                  title: "Margin requirements",
                  body: "Futures exchanges like NSE, CME and MCX recalculate margin daily using volatility forecasts like this one, so the deposit requirement rises before a storm hits rather than after.",
                },
                {
                  Icon: Anchor,
                  title: "Option pricing",
                  body: "Black–Scholes needs a volatility input to price any option, and in practice that number usually comes from a GARCH-style forecast rather than a guess — the quiet link between the two most-used models in derivatives.",
                },
                {
                  Icon: ShieldHalf,
                  title: "Portfolio risk limits",
                  body: "Risk desks use volatility forecasts like this to answer how much could we lose today with 95% confidence, a number that has to update daily because risk itself isn't constant.",
                },
              ].map(({ Icon, title, body }, i) => (
                <div
                  key={title}
                  className="card-soft rise-in flex gap-5 p-7"
                  style={{ animationDelay: `${i * 220}ms` }}
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <div>
                    <h3 className="font-display text-xl font-semibold">{title}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{body}</p>
                  </div>
                </div>
              ))}
            </div>

            <p className="font-display mx-auto mt-10 max-w-xl text-center text-xl leading-snug font-semibold">
              One volatility forecast. Three real jobs on a trading desk, recalculated every single
              morning, at every major exchange in the world.
            </p>

            <div className="mt-10 text-center">
              <button
                onClick={reset}
                className="inline-flex items-center gap-2 rounded-2xl border border-border bg-card px-8 py-3.5 text-sm font-medium shadow-[var(--shadow-soft)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <RotateCcw className="h-4 w-4" aria-hidden />
                Retry with a new sea
              </button>
            </div>
          </section>
        )}
      </main>

      <TheoryFooter />
    </div>
  );
}