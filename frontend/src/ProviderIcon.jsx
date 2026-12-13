/**
 * Brand marks for ChatGPT (OpenAI), Claude (Anthropic), and Gemini (Google).
 * Inline SVG with official brand colors — no external CDN.
 */
export default function ProviderIcon({ platform, size = 28 }) {
  const common = {
    width: size,
    height: size,
    className: "provider-icon",
    "aria-hidden": true,
  };

  if (platform === "chatgpt") {
    return (
      <svg {...common} viewBox="0 0 24 24" role="img">
        <title>ChatGPT</title>
        <path
          fill="#10A37F"
          d="M22.282 9.821a5.985 5.985 0 0 0-.516-4.91 6.046 6.046 0 0 0-6.51-2.9A6.065 6.065 0 0 0 4.981 4.18a5.985 5.985 0 0 0-3.998 2.9 6.046 6.046 0 0 0 .743 7.097 5.98 5.98 0 0 0 .51 4.911 6.051 6.051 0 0 0 6.515 2.9A5.985 5.985 0 0 0 13.26 24a6.056 6.056 0 0 0 5.772-4.206 5.99 5.99 0 0 0 3.997-2.9 6.056 6.056 0 0 0-.747-7.073zM13.26 22.5a4.476 4.476 0 0 1-2.876-1.04l.141-.081 4.779-2.76a.795.795 0 0 0 .392-.681v-6.737l2.02 1.168a.071.071 0 0 1 .038.052v5.583a4.504 4.504 0 0 1-4.494 4.496zM3.6 18.304a4.47 4.47 0 0 1-.535-3.014l.142.085 4.783 2.762a.771.771 0 0 0 .78 0l5.843-3.373v2.332a.08.08 0 0 1-.033.062L9.74 19.95a4.5 4.5 0 0 1-6.14-1.646zM2.34 7.896a4.485 4.485 0 0 1 2.366-1.973V11.6a.766.766 0 0 0 .388.676l5.815 3.355-2.02 1.168a.076.076 0 0 1-.071 0l-4.83-2.786A4.504 4.504 0 0 1 2.34 7.872zm16.597 3.855-5.833-3.387L15.119 7.2a.076.076 0 0 1 .071 0l4.83 2.791a4.494 4.494 0 0 1-.676 8.105v-5.678a.79.79 0 0 0-.407-.667zm2.01-3.023-.141-.085-4.775-2.782a.776.776 0 0 0-.785 0L9.409 9.23V6.897a.066.066 0 0 1 .028-.061l4.83-2.787a4.5 4.5 0 0 1 6.68 4.66zm-12.64 4.135-2.02-1.164a.08.08 0 0 1-.038-.057V6.075a4.5 4.5 0 0 1 7.375-3.453l-.142.08L8.704 5.46a.795.795 0 0 0-.393.681zm1.097-2.365 2.602-1.5 2.607 1.5v2.999l-2.597 1.5-2.607-1.5z"
        />
      </svg>
    );
  }

  if (platform === "claude") {
    // Anthropic Claude mark (stylized asterisk / burst) in brand coral
    return (
      <svg {...common} viewBox="0 0 24 24" role="img">
        <title>Claude</title>
        <path
          fill="#D97757"
          d="M12.75 2.5h-1.5l-.55 6.35-5.05-3.9-.95 1.15 5.2 3.2-5.2 3.2.95 1.15 5.05-3.9.55 6.35h1.5l.55-6.35 5.05 3.9.95-1.15-5.2-3.2 5.2-3.2-.95-1.15-5.05 3.9L12.75 2.5z"
        />
      </svg>
    );
  }

  return (
    <svg {...common} viewBox="0 0 24 24" role="img">
      <title>Gemini</title>
      <defs>
        <linearGradient id="tokcostGemini" x1="2" y1="2" x2="22" y2="22">
          <stop stopColor="#1A73E8" />
          <stop offset="0.45" stopColor="#7B61FF" />
          <stop offset="0.75" stopColor="#E8710A" />
          <stop offset="1" stopColor="#F9AB00" />
        </linearGradient>
      </defs>
      <path
        fill="url(#tokcostGemini)"
        d="M12 2.2c.55 4.55 2.85 8.05 7.15 10.8C14.85 15.75 12.55 19.25 12 23.8c-.55-4.55-2.85-8.05-7.15-10.8C9.15 10.25 11.45 6.75 12 2.2z"
      />
    </svg>
  );
}