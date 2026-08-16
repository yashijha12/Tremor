import { createFileRoute } from "@tanstack/react-router";
import { Tremor } from "@/components/tremor/Tremor";

const title = "Tremor — Predict Tomorrow's Volatility";
const description =
  "An interactive walk through Engle's Nobel-winning GARCH(1,1) model: watch volatility cluster, predict the weather, and set a real margin.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Tremor,
});
