import { useState } from "react";
import { ChevronDown } from "lucide-react";

export function TheoryFooter() {
  const [open, setOpen] = useState(false);

  return (
    <footer className="mx-auto mt-20 w-full max-w-3xl px-6 pb-20">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="mx-auto flex items-center gap-2 rounded-xl px-4 py-2 text-sm text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        Curious about the theory?
        <ChevronDown
          className={`h-4 w-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>

      {open && (
        <div className="rise-in card-soft mt-6 space-y-6 p-8 text-left">
          <p className="text-[15px] leading-relaxed text-muted-foreground">
            Built on Robert Engle&apos;s GARCH(1,1) model, which won the 2003 Nobel Prize in
            Economic Sciences, and shows that volatility clusters — large price shocks tend to be
            followed by more large shocks, and calm periods tend to persist — even when price
            direction itself is unpredictable.
          </p>

          <pre className="overflow-x-auto rounded-2xl bg-secondary p-6 font-mono text-[13px] leading-7 text-foreground">
{`σ²ₜ = ω + α₁·ε²ₜ₋₁ + β₁·σ²ₜ₋₁
εₜ = σₜ·zₜ,      zₜ ~ N(0, 1)
stationarity:    α₁ + β₁ < 1
long-run var:    σ̄² = ω / (1 − α₁ − β₁)
parameters:      ω = 0.02,  α₁ = 0.15,  β₁ = 0.80`}
          </pre>

          <p className="text-[15px] leading-relaxed text-muted-foreground">
            Why this mattered: before Engle&apos;s 1982 paper, most financial models assumed
            volatility was constant, a simplification that consistently underestimated risk during
            turbulent periods and overestimated it during calm ones. GARCH-family models, later
            extended by Tim Bollerslev, became the standard tool for forecasting time-varying
            volatility, and are now embedded in risk systems, margining engines, and option-pricing
            desks at essentially every major bank and exchange globally. Engle shared the 2003 Nobel
            Prize with Clive Granger, who was recognized for related work on analyzing economic time
            series with trends. GARCH remains one of the most directly and continuously applied
            pieces of Nobel-winning economics in daily financial practice — unlike theories that
            mainly shape policy debates, it runs quietly inside production risk systems right now.
          </p>
        </div>
      )}
    </footer>
  );
}