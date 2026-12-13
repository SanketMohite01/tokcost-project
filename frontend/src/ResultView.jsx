import { useState } from "react";
import { stripCostText } from "./fileUtils.js";
import Icon from "./Icon.jsx";
import PlatformCard from "./PlatformCard.jsx";
import CompressionCard from "./CompressionCard.jsx";
import RecommendationBanner from "./RecommendationBanner.jsx";

const fmt = (n) =>
  n === null || n === undefined ? "n/a" : Number(n).toLocaleString();

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (e2) {
      return false;
    }
  }
}

function Stat({ label, value }) {
  return (
    <div className="stat">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
    </div>
  );
}

function LimitsTable({ platforms }) {
  if (!platforms.length) return null;
  return (
    <div className="panel limits-panel" id="limits">
      <div className="panel-title">Usage limits reference</div>
      <div className="table-wrap limits-desktop">
        <table>
          <thead>
            <tr>
              <th>Platform</th>
              <th>Context window</th>
              <th>Free plan</th>
              <th>Paid plan</th>
            </tr>
          </thead>
          <tbody>
            {platforms.map((p) => (
              <tr key={p.platform}>
                <td>
                  {p.name}
                  <div className="small muted">{p.model}</div>
                </td>
                <td className="mono">
                  {p.context_window ? Number(p.context_window).toLocaleString() : "n/a"}
                </td>
                <td className="text-cell">{p.free_limit || p.free_tier}</td>
                <td className="text-cell">
                  <a
                    className="inline-link"
                    href={p.pricing_url || p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {p.paid_price || p.paid_tier}
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="limits-mobile">
        {platforms.map((p) => (
          <article key={p.platform} className="limit-card">
            <h4>
              {p.name} <span className="muted small">{p.model}</span>
            </h4>
            <dl>
              <div>
                <dt>Context</dt>
                <dd className="mono">
                  {p.context_window ? Number(p.context_window).toLocaleString() : "n/a"}
                </dd>
              </div>
              <div>
                <dt>Free</dt>
                <dd>{p.free_limit || p.free_tier}</dd>
              </div>
              <div>
                <dt>Paid</dt>
                <dd>
                  <a className="inline-link" href={p.pricing_url || p.url} target="_blank" rel="noopener noreferrer">
                    {p.paid_price || p.paid_tier}
                  </a>
                </dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
      <p className="small muted">
        Free limits change with demand and are not published as token numbers.
      </p>
    </div>
  );
}

function outputLabel(view) {
  if (view.outputTokensRequested) {
    return `Output: ~${view.outputTokensRequested.toLocaleString()} tokens (set by you)`;
  }
  return "Output: estimated by task";
}

export default function ResultView({
  view,
  tier = "paid",
  onUsePrompt,
  onNewCalculation,
  signedIn,
  loginUrl,
  contextMessages,
}) {
  const rec = view.recommended;
  const recRow = view.platforms.find((p) => p.platform === rec);
  const promptTok = rec ? view.promptTokens[rec] : null;
  const totalTok = rec ? view.totals[rec] : null;
  const fileTok =
    promptTok !== null &&
    promptTok !== undefined &&
    totalTok !== null &&
    totalTok !== undefined
      ? totalTok - promptTok
      : null;
  const comp = view.compression || {};
  const hasPrompt = view.userMessage.text.trim().length > 0;
  const free = tier === "free";

  const altMap = {};
  (view.alternatives || []).forEach((a) => {
    altMap[a.platform] = free ? stripCostText(a.reason) : a.reason;
  });

  const summary = free ? stripCostText(view.summary) : view.summary;
  const planChip = free ? "Free plan" : "Paid API";
  const bannerReason = free ? stripCostText(view.reason) : view.reason;
  const [copied, setCopied] = useState(false);

  const sessionLine = (() => {
    const recName = recRow ? `${recRow.name} (${recRow.model})` : "n/a";
    const files = (view.files || []).map((f) => f.filename).join(", ") || "none";
    const tok = recRow
      ? `${fmt(recRow.input_tokens)} in · ~${fmt(recRow.est_output_tokens)} out`
      : "";
    return [
      `TokenCost session`,
      `Prompt: ${(view.userMessage.text || "").slice(0, 120)}`,
      `Files: ${files}`,
      `Best fit: ${recName}`,
      tok,
      free ? "View: Free plan (costs hidden)" : `Est. cost: ${recRow ? "$" + Number(recRow.est_cost_usd).toFixed(4) : "n/a"}`,
      summary,
    ]
      .filter(Boolean)
      .join("\n");
  })();

  async function onCopySummary() {
    if (await copyText(sessionLine)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }
  }

  return (
    <section className="results-section" id="comparison" aria-label="Estimate results">
      <div className="results-header">
        <div className="results-chips">
          <span className="result-chip">Showing: {planChip}</span>
          <span className="result-chip muted">{outputLabel(view)}</span>
        </div>
        <button type="button" className="btn-outlined small-btn" onClick={onNewCalculation}>
          <Icon name="add" size={16} />
          New calculation
        </button>
      </div>

      {free && (
        <p className="free-notice small">
          Free-plan view: dollar costs are hidden. The recommendation still ranks providers by
          estimated API cost. It is not yet based on free-plan limits.
        </p>
      )}

      <RecommendationBanner row={recRow} reason={bannerReason} tier={tier} />

      <div className="stats">
        <Stat label="Prompt tokens" value={fmt(promptTok)} />
        <Stat label="File tokens" value={fmt(fileTok)} />
        <Stat label="Saved by compression" value={(comp.percent || 0) + "%"} />
      </div>

      <div className="pgrid">
        {view.platforms.map((p) => (
          <PlatformCard
            key={p.platform}
            p={p}
            tier={tier}
            best={p.platform === rec}
            reason={p.platform === rec ? bannerReason : undefined}
            alternativeReason={altMap[p.platform]}
          />
        ))}
      </div>

      {hasPrompt && (
        <CompressionCard
          compression={comp}
          originalPrompt={view.userMessage.text}
          onUsePrompt={onUsePrompt}
          signedIn={signedIn}
          loginUrl={loginUrl}
          contextMessages={contextMessages}
        />
      )}

      {view.files.length > 0 && (
        <div className="panel">
          <div className="panel-title">Files</div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>File</th>
                  <th>ChatGPT</th>
                  <th>Claude</th>
                  <th>Gemini</th>
                </tr>
              </thead>
              <tbody>
                {view.files.map((f, i) => (
                  <tr key={f.filename + i}>
                    <td>
                      {f.filename}
                      {f.warning && <div className="small warn">{f.warning}</div>}
                    </td>
                    <td>{fmt(f.tokens && f.tokens.chatgpt)}</td>
                    <td>{fmt(f.tokens && f.tokens.claude)}</td>
                    <td>{fmt(f.tokens && f.tokens.gemini)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <LimitsTable platforms={view.platforms} />

      <div className="session-summary-bar panel">
        <div className="session-summary-copy">
          <Icon name="description" size={20} />
          <div>
            <div className="panel-title">Session summary</div>
            <p className="small muted session-summary-text">{summary}</p>
          </div>
        </div>
        <button type="button" className="btn-primary" onClick={onCopySummary}>
          <Icon name="content_copy" size={16} />
          {copied ? "Copied" : "Copy summary"}
        </button>
      </div>

      <p className="small muted">
        {view.pricingLastVerified
          ? "Prices last verified " + view.pricingLastVerified + "."
          : "Costs use the prices in pricing_config.json. Verify them before relying on the numbers."}
        {view.saved === false && " This estimate was not saved (sign in to save history)."}
      </p>
    </section>
  );
}