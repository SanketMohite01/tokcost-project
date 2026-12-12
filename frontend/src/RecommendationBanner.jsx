import ProviderIcon from "./ProviderIcon.jsx";
import { stripCostText } from "./fileUtils.js";

export default function RecommendationBanner({ row, reason, tier = "paid" }) {
  const free = tier === "free";
  const lead = free ? stripCostText(reason) : reason;

  if (!row) {
    return (
      <section className="rec-banner none" aria-label="Recommendation">
        <div className="rec-body">
          <div className="rec-eyebrow">No recommendation</div>
          <p className="rec-reason">{lead || "None of the platforms can take this input right now."}</p>
        </div>
      </section>
    );
  }

  const headline = free
    ? `${row.context_used_percent ?? 0}% of context`
    : row.est_cost_usd === null || row.est_cost_usd === undefined
      ? "n/a"
      : "$" + Number(row.est_cost_usd).toFixed(4);

  return (
    <section className="rec-banner" aria-label="Recommendation">
      <ProviderIcon platform={row.platform} />
      <div className="rec-body">
        <div className="rec-eyebrow">Best fit for this prompt</div>
        <div className="rec-title">
          <span>{row.name}</span>
          <span className="rec-model">{row.model}</span>
        </div>
        {lead && <p className="rec-reason">{lead}</p>}
      </div>
      <div className="rec-side">
        <div className="rec-value">{headline}</div>
        <a className="rec-open" href={row.url} target="_blank" rel="noopener noreferrer">
          Open {row.name} <span aria-hidden="true">↗</span>
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </div>
    </section>
  );
}