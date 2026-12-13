import { useEffect, useRef, useState } from "react";
import Icon from "./Icon.jsx";
import {
  ACCEPT,
  OUTPUT_OPTIONS,
  formatSize,
  iconFor,
  fileKind,
  roughTokens,
  validateIncoming,
} from "./fileUtils.js";

export default function Calculator({
  prompt,
  onPromptChange,
  files,
  onFilesChange,
  restoredFiles,
  outputChoice,
  onOutputChange,
  tier,
  onTierChange,
  hint,
  onHintChange,
  loading,
  onCalculate,
  onClear,
  problem,
  onProblemChange,
}) {
  const inputRef = useRef(null);
  const promptRef = useRef(prompt);
  const submittingRef = useRef(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);

  useEffect(() => {
    promptRef.current = prompt;
  }, [prompt]);

  function addFiles(list) {
    const { files: next, message } = validateIncoming(files, Array.from(list));
    onFilesChange(next);
    if (message) onProblemChange(message);
    else onProblemChange("");
    if (next.length > files.length) onHintChange("");
  }

  async function calculate() {
    if (submittingRef.current || loading) return;
    if (!prompt.trim() && files.length === 0) {
      onProblemChange("Type a prompt or attach a file first");
      return;
    }
    submittingRef.current = true;
    try {
      await onCalculate();
    } finally {
      submittingRef.current = false;
    }
  }

  function toggleMic() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      onProblemChange("Voice input isn't supported in this browser. Try Chrome or Edge.");
      return;
    }
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const rec = new SR();
    rec.lang = "en-US";
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (event) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      transcript = transcript.trim();
      if (!transcript) return;
      const base = promptRef.current.trim();
      onPromptChange(base ? `${base} ${transcript}` : transcript);
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed") {
        onProblemChange("Microphone permission was blocked.");
      } else if (e.error === "no-speech") {
        onProblemChange("No speech detected. Try again.");
      } else {
        onProblemChange("Could not capture speech.");
      }
      setListening(false);
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    onProblemChange("");
    rec.start();
  }

  const rough = roughTokens(prompt);

  return (
    <section
      className="calculator-card"
      aria-label="Token calculator"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        addFiles(e.dataTransfer.files || []);
      }}
    >
      <div className="calc-head">
        <Icon name="calculate" size={22} />
        <h2>Estimate tokens &amp; cost</h2>
      </div>

      {hint && !files.length && (
        <p className="calc-hint small muted" role="status">
          {hint}
        </p>
      )}

      <label className="sr-only" htmlFor="calc-prompt">
        Prompt
      </label>
      <textarea
        id="calc-prompt"
        className="calc-textarea"
        value={prompt}
        placeholder="Describe what you want the model to do…"
        rows={5}
        onChange={(e) => onPromptChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            calculate();
          }
        }}
      />
      <p
        className="small muted calc-rough"
        title="Rough live guess: characters ÷ 4. Official counts come from each provider when you calculate."
      >
        {prompt.length.toLocaleString()} chars, about {rough.toLocaleString()} tokens (rough
        estimate)
      </p>

      {files.length > 0 && (
        <div className="file-chips">
          {files.map((f, i) => (
            <span className="file-chip" key={f.name + f.size + i}>
              <Icon name={iconFor(fileKind(f.name))} size={18} />
              <span className="file-chip-name">{f.name}</span>
              <span className="file-chip-size mono">{formatSize(f.size)}</span>
              <button
                type="button"
                className="file-chip-remove"
                aria-label={`Remove ${f.name}`}
                onClick={() => onFilesChange(files.filter((_, j) => j !== i))}
              >
                <Icon name="close" size={16} />
              </button>
            </span>
          ))}
        </div>
      )}

      {restoredFiles && restoredFiles.length > 0 && !files.length && (
        <p className="small muted restored-files">
          Saved files: {restoredFiles.join(", ")}. File contents aren&apos;t stored. Attach the
          files again to recalculate.
        </p>
      )}

      <div className="calc-prefs">
        <label className="calc-field">
          <span className="small">Expected output</span>
          <select
            id="output-length"
            value={outputChoice}
            onChange={(e) => onOutputChange(e.target.value)}
          >
            {OUTPUT_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <div className="calc-field">
          <span className="small">Plan view</span>
          <div className="segmented" role="radiogroup" aria-label="Plan view">
            <button
              type="button"
              role="radio"
              aria-checked={tier === "paid"}
              className={tier === "paid" ? "active" : ""}
              onClick={() => onTierChange("paid")}
            >
              Paid API / Pro
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={tier === "free"}
              className={tier === "free" ? "active" : ""}
              onClick={() => onTierChange("free")}
            >
              Free Tier
            </button>
          </div>
        </div>
      </div>

      {problem && <div className="calc-problem small">{problem}</div>}

      {listening && (
        <div className="mic-strip" role="status" aria-live="polite">
          <span className="mic-dot" />
          Listening… speak clearly. Click Mic again to stop.
        </div>
      )}

      <div className="calc-actions">
        <button
          type="button"
          className="btn-outlined"
          onClick={() => inputRef.current?.click()}
        >
          <Icon name="attach_file" size={18} />
          Attach
        </button>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPT}
          hidden
          onChange={(e) => {
            addFiles(e.target.files || []);
            e.target.value = "";
          }}
        />
        <button
          type="button"
          className={"btn-outlined" + (listening ? " mic-active" : "")}
          onClick={toggleMic}
          aria-pressed={listening}
        >
          <Icon name="mic" size={18} />
          Mic
        </button>
        <button
          type="button"
          className="icon-ghost calc-clear"
          aria-label="Clear input and attachments"
          onClick={onClear}
        >
          <Icon name="undo" size={20} />
        </button>
        <button
          type="button"
          className="btn-primary"
          disabled={loading}
          onClick={calculate}
        >
          {loading ? (
            <>
              <span className="spinner-inline" /> Calculating…
            </>
          ) : (
            <>
              <Icon name="bolt" size={18} />
              Calculate
            </>
          )}
        </button>
      </div>
    </section>
  );
}