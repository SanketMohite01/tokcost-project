import Icon from "./Icon.jsx";

const SAMPLES = [
  {
    label: "PDF + Python Review",
    prompt:
      "Review the attached PDF and Python file. Identify risks, edge cases, and suggest concrete improvements.",
    hint: "Attach a PDF and a .py file to get real token counts for both.",
  },
  {
    label: "DOCX Literature Edit",
    prompt:
      "Edit this literature review for clarity and structure. Keep every citation and number unchanged.",
    hint: "Attach a .docx file to count tokens for the full document.",
  },
  {
    label: "Image + Prompt",
    prompt: "Describe what is in this image and list any text you can read.",
    hint: "Attach an image (PNG, JPG, WebP, or GIF) for platform-specific image tokens.",
  },
];

export default function Hero({ guest, onSample }) {
  return (
    <section className="hero" id="hero">
      <div className="hero-copy">
        <h1>Know your token cost before you hit send.</h1>
        <p className="muted">
          Compute exact input, output, and file tokens across ChatGPT, Claude, and Gemini—so you
          never waste free-tier limits or overpay. TokenCost never submits your prompt for you.
        </p>
        {guest && (
          <p className="small muted">No account needed. Sign in only to save your history.</p>
        )}
      </div>
      <div className="hero-side">
        <p className="small muted hero-chips-label">Try a sample task</p>
        <div className="hero-chips">
          {SAMPLES.map((s) => (
            <button
              key={s.label}
              type="button"
              className="hero-chip"
              onClick={() => onSample(s.prompt, s.hint)}
            >
              {s.label}
            </button>
          ))}
        </div>
        <ul className="hero-stats">
          <li>
            <span className="hero-stat-num">3</span>
            platforms compared
          </li>
          <li>
            <span className="hero-stat-num">4</span>
            file types (PDF, DOCX, code, images)
          </li>
          <li>
            <Icon name="shield_lock" size={18} />
            0 prompts auto-sent
          </li>
        </ul>
      </div>
    </section>
  );
}