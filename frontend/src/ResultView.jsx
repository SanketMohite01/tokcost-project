import { stripCostText } from "./fileUtils.js";
import Icon from "./Icon.jsx";
import PlatformCard from "./PlatformCard.jsx";
import CompressionCard from "./CompressionCard.jsx";
import RecommendationBanner from "./RecommendationBanner.jsx";

const fmt = (n) =>
  n === null || n === undefined ? "n/a" : Number(n).toLocaleString();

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
    <div className="panel">
      <div className="panel-title">Plans and limits</div>
      <div className="table-wrap">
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
                <td>{p.name}</td>
                <td>{p.context_window ? Number(p.context_window).toLocaleString() : "n/a"}</td>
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

  return (
    <section className="results-section" aria-label="Estimate results">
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

      <details className="panel summary-panel">
        <summary className="panel-title">Summary</summary>
        <div className="panel-body">{summary}</div>
      </details>

      <p className="small muted">
        {view.pricingLastVerified
          ? "Prices last verified " + view.pricingLastVerified + "."
          : "Costs use the prices in pricing_config.json. Verify them before relying on the numbers."}
        {view.saved === false && " This estimate was not saved (sign in to save history)."}
      </p>
    </section>
  );
}