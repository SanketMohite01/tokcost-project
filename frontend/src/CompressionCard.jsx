import { useState } from "react";
import { compress } from "./api.js";

const MODES = [
  { id: "light", label: "Light", hint: "Removes politeness filler only." },
  { id: "balanced", label: "Balanced", hint: "Filler, wordy phrases, and repeated words." },
  {
    id: "aggressive",
    label: "Aggressive (AI)",
    hint: "Gemini rewrites it; numbers and key terms are checked.",
  },
];

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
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

export default function CompressionCard({
  compression,
  originalPrompt,
  onUsePrompt,
  signedIn,
  loginUrl,
  contextMessages,
}) {
  const [results, setResults] = useState(() => ({
    [compression?.mode || "balanced"]: compression || {},
  }));
  const [mode, setMode] = useState(compression?.mode || "balanced");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [copied, setCopied] = useState(false);
  const [applied, setApplied] = useState(false);
  const [open, setOpen] = useState(false);
  const comp = results[mode] || {};

  async function pick(next) {
    setProblem("");
    setMode(next);
    if (results[next]) return;
    if (next === "aggressive" && !signedIn) return;
    setBusy(true);
    try {
      const data = await compress(originalPrompt, next, contextMessages);
      setResults((prev) => ({ ...prev, [next]: data }));
    } catch (e) {
      setProblem(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function onCopy() {
    if (comp.compressed && (await copyText(comp.compressed))) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  }

  function apply() {
    if (!comp.compressed) return;
    onUsePrompt(comp.compressed, { recalculate: true });
    setApplied(true);
  }

  function restore() {
    onUsePrompt(originalPrompt, { recalculate: true });
    setApplied(false);
  }

  const lockedAi = mode === "aggressive" && !signedIn;
  const hint = MODES.find((m) => m.id === mode)?.hint;

  return (
    <div className="panel compression-card">
      <div className="panel-head">
        <span className="panel-title">Compressed prompt</span>
        <div className="seg" role="radiogroup" aria-label="Compression strength">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={mode === m.id}
              className={"seg-btn" + (mode === m.id ? " on" : "")}
              onClick={() => pick(m.id)}
              disabled={busy}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>
      <p className="small muted compression-summary">{hint}</p>

      {lockedAi ? (
        <p className="small">
          Aggressive mode uses Gemini and needs an account.{" "}
          <a className="inline-link" href={loginUrl}>
            Sign in with Google
          </a>{" "}
          to try it.
        </p>
      ) : busy ? (
        <p className="small muted" aria-live="polite">
          Compressing…
        </p>
      ) : (
        <>
          {problem && <p className="small warn-text">{problem}</p>}
          <div className="savings">
            <span className="savings-num">{comp.percent || 0}%</span>
            <span className="small muted">
              {comp.saved_tokens > 0
                ? `${comp.raw_tokens} → ${comp.compressed_tokens} tokens (saves ${comp.saved_tokens})`
                : "Already concise for this mode."}
            </span>
          </div>
          <p className="small compression-summary">{comp.summary}</p>

          {(comp.retained_notes || []).length > 0 && (
            <ul className="retained-notes small muted">
              {comp.retained_notes.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          )}

          {open && (
            <div className="diff-grid">
              <div>
                <div className="small muted diff-label">Original</div>
                <div className="panel-body compression-body">{originalPrompt}</div>
              </div>
              <div>
                <div className="small muted diff-label">Compressed</div>
                <div className="panel-body compression-body">{comp.compressed}</div>
              </div>
            </div>
          )}

          <div className="panel-actions">
            {applied ? (
              <button type="button" className="ghost" onClick={restore}>
                Restore original
              </button>
            ) : (
              <button
                type="button"
                className="ghost primary"
                onClick={apply}
                disabled={!comp.saved_tokens}
              >
                Apply to prompt
              </button>
            )}
            <button type="button" className="ghost" onClick={onCopy} disabled={!comp.compressed}>
              {copied ? "Copied" : "Copy"}
            </button>
            <button
              type="button"
              className="ghost"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
            >
              {open ? "Hide" : "Compare"} side by side
            </button>
          </div>
        </>
      )}
    </div>
  );
}