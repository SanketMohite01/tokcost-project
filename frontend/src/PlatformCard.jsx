import ProviderIcon from "./ProviderIcon.jsx";
import Icon from "./Icon.jsx";
import { stripCostText } from "./fileUtils.js";

const fmt = (n) =>
  n === null || n === undefined ? "n/a" : Number(n).toLocaleString();
const money = (n) =>
  n === null || n === undefined ? "n/a" : "$" + Number(n).toFixed(4);
const compact = (n) =>
  n >= 1000000 ? n / 1000000 + "M" : n >= 1000 ? Math.round(n / 1000) + "K" : String(n);

function ContextBar({ percent, fits }) {
  const pct = Math.min(100, percent || 0);
  const level = !fits ? "high" : pct >= 70 ? "warn" : "ok";
  return (
    <div className="ctx-bar" role="img" aria-label={`Uses ${percent}% of context window`}>
      <div className={"ctx-fill " + level} style={{ width: Math.max(pct, 1.5) + "%" }} />
    </div>
  );
}

export default function PlatformCard({
  p,
  best,
  reason,
  alternativeReason,
  tier = "paid",
}) {
  const unavailable = !p.available || p.input_tokens === null || p.input_tokens === undefined;
  const free = tier === "free";
  const displayReason = free ? stripCostText(reason) : reason;
  const displayAlt = free ? stripCostText(alternativeReason) : alternativeReason;

  return (
    <div className={"pcard" + (best ? " best" : "") + (p.fits_context === false ? " over" : "")}>
      <div className="pcard-top">
        <div className="pcard-brand">
          <ProviderIcon platform={p.platform} />
          <div>
            <span className="pname">{p.name}</span>
            <div className="pmodel muted small">{p.model}</div>
            {p.tokenizer && (
              <div className="ptokenizer muted small">{p.tokenizer}</div>
            )}
          </div>
        </div>
        {best && <span className="badge">Best value</span>}
        {p.fits_context === false && <span className="badge danger">Too long</span>}
      </div>

      {unavailable ? (
        <div className="pcost small warn-text">
          {p.unavailable_reason || "Token count unavailable right now"}
        </div>
      ) : (
        <>
          <div className="pcost">
            {free ? (
              <>
                {p.context_used_percent ?? 0}%
                <span className="pcost-unit"> of context</span>
              </>
            ) : (
              money(p.est_cost_usd)
            )}
          </div>
          {!free && <div className="small muted pcard-metric-label">estimated API cost</div>}
          <div className="pcard-metrics mono">
            <div>
              <span className="metric-label">In</span> {fmt(p.input_tokens)}
              {p.approximate_tokens ? " ≈" : ""}
            </div>
            <div>
              <span className="metric-label">Out</span> ~{fmt(p.est_output_tokens)}
            </div>
            <div>
              <span className="metric-label">Total</span>{" "}
              {fmt((p.input_tokens || 0) + (p.est_output_tokens || 0))}
            </div>
          </div>
          {p.context_window && (
            <>
              <ContextBar percent={p.context_used_percent} fits={p.fits_context} />
              <div className="small muted">
                {fmt(p.input_tokens + p.est_output_tokens)} of {compact(p.context_window)} tokens
              </div>
            </>
          )}
        </>
      )}

      {best && displayReason && <p className="small card-reason">{displayReason}</p>}
      {!best && displayAlt && <p className="small muted card-reason">{displayAlt}</p>}

      <div className="small muted tier">
        {free ? p.free_limit || p.free_tier : p.paid_price || p.paid_tier}
      </div>
      <a className="plink" href={p.url} target="_blank" rel="noopener noreferrer">
        Open {p.name}
        <Icon name="open_in_new" size={14} />
      </a>
    </div>
  );
}