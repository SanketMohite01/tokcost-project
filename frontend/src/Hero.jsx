import Icon from "./Icon.jsx";

const SAMPLES = [
  {
    label: "Summarize a PDF",
    prompt: "Summarize the key points from the attached document in bullet form.",
    hint: "Attach a PDF to get real token counts for it.",
  },
  {
    label: "Review Python code",
    prompt: "Review this Python code for bugs, edge cases, and suggest improvements.",
    hint: "Attach a .py file to count tokens for the full source.",
  },
  {
    label: "Describe an image",
    prompt: "Describe what is in this image and list any text you can read.",
    hint: "Attach an image (PNG, JPG, WebP, or GIF) for platform-specific image tokens.",
  },
];

export default function Hero({ guest, onSample, fileCount }) {
  return (
    <section className="hero">
      <div className="hero-copy">
        <h1>Know your token cost before you hit send.</h1>
        <p className="muted">
          Compare ChatGPT, Claude, and Gemini on the same prompt and files. TokenCost
          never submits your prompt to those providers for you.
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
            <Icon name="compare_arrows" size={18} />
            3 platforms compared
          </li>
          <li>
            <Icon name="description" size={18} />
            4 file types supported (PDF, DOCX, code, images)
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