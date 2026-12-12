export const MAX_FILES = 5;
export const MAX_BYTES = 10 * 1024 * 1024;

export const ACCEPT =
  ".pdf,.docx,.txt,.py,.java,.js,.cpp,.c,.html,.css,.png,.jpg,.jpeg,.webp,.gif";

const EXT_KIND = {
  pdf: "pdf",
  docx: "docx",
  txt: "text",
  py: "code",
  java: "code",
  js: "code",
  cpp: "code",
  c: "code",
  html: "code",
  css: "code",
  png: "image",
  jpg: "image",
  jpeg: "image",
  webp: "image",
  gif: "image",
};

export function fileKind(name) {
  const ext = (name.split(".").pop() || "").toLowerCase();
  if (ext === "csv") return "csv";
  return EXT_KIND[ext] || "unknown";
}

export function iconFor(kind) {
  switch (kind) {
    case "pdf":
    case "docx":
    case "text":
      return "article";
    case "code":
      return "code";
    case "image":
      return "image";
    default:
      return "attach_file";
  }
}

export function formatSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

export function roughTokens(text) {
  if (!text) return 0;
  return Math.ceil(text.length / 4);
}

export const OUTPUT_OPTIONS = [
  { id: "auto", label: "Auto (by task)", tokens: null },
  { id: "short", label: "Short (~300 tokens)", tokens: 300 },
  { id: "medium", label: "Medium (~800 tokens)", tokens: 800 },
  { id: "long", label: "Long (~1,500 tokens)", tokens: 1500 },
];

export function outputTokensForChoice(choice) {
  const opt = OUTPUT_OPTIONS.find((o) => o.id === choice);
  return opt && typeof opt.tokens === "number" ? opt.tokens : undefined;
}

export function validateIncoming(existing, incoming) {
  const next = existing.slice();
  let message = "";

  for (const f of incoming) {
    const kind = fileKind(f.name);
    if (kind === "csv") {
      message =
        "CSV files aren't supported yet. Save it as a .txt file to count it as plain text.";
      continue;
    }
    if (kind === "unknown") {
      message = `Unsupported file type: ${f.name}`;
      continue;
    }
    if (f.size === 0) {
      message = `${f.name} is empty.`;
      continue;
    }
    if (f.size > MAX_BYTES) {
      message = `${f.name} is larger than 10 MB`;
      continue;
    }
    if (next.length >= MAX_FILES) {
      message = `You can attach up to ${MAX_FILES} files`;
      continue;
    }
    if (next.some((x) => x.name === f.name && x.size === f.size)) {
      continue;
    }
    next.push(f);
  }

  return { files: next, message };
}

export const TIER_KEY = "tokcost_tier";

export function loadTier() {
  try {
    const v = localStorage.getItem(TIER_KEY);
    return v === "free" ? "free" : "paid";
  } catch (e) {
    return "paid";
  }
}

export function saveTier(tier) {
  localStorage.setItem(TIER_KEY, tier === "free" ? "free" : "paid");
}

export function stripCostText(text) {
  if (!text) return "";
  return text
    .replace(/,?\s*estimated\s+\$\d[\d.,]*/gi, "")
    .replace(/\$\d[\d.,]*/g, "")
    .replace(/\s+/g, " ")
    .trim();
}