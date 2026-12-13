// Local dev: 127.0.0.1 (OAuth cookies).
// Production: set VITE_API_URL on Vercel to your Render API URL.
// OAuth must hit Render directly (not vercel.app/api proxy).
const PROD_API_DEFAULT = "https://tokcost-api.onrender.com";
const BASE =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://127.0.0.1:8000" : PROD_API_DEFAULT);

const defaultFetch = { credentials: "include" };

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(BASE + path, { ...defaultFetch, ...options });
  } catch (e) {
    throw new Error(
      "Cannot reach the TokenCost server. Check that the backend is running.",
    );
  }
  if (!res.ok) {
    let detail = "Request failed (" + res.status + ")";
    try {
      const body = await res.json();
      if (typeof body.detail === "string") detail = body.detail;
      else if (Array.isArray(body.detail))
        detail = body.detail.map((d) => d.msg).join(", ");
    } catch (e) {
      /* keep default message */
    }
    throw new Error(detail);
  }
  if (res.status === 204) return null;
  return res.json();
}

export function getLoginUrl({ pickAccount = false } = {}) {
  const q = pickAccount ? "?pick_account=1" : "";
  return BASE + "/auth/google/login" + q;
}

export function authMe() {
  return request("/auth/me");
}

export function logout() {
  return request("/auth/logout", { method: "POST" });
}

export function compress(prompt, mode, contextMessages) {
  const body = { prompt, mode };
  if (contextMessages && contextMessages.length > 0) {
    body.context_json = JSON.stringify(contextMessages);
  }
  return request("/compress", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function estimate(prompt, files, contextMessages, outputTokens) {
  const form = new FormData();
  form.append("prompt", prompt);
  files.forEach((f) => form.append("files", f));
  if (contextMessages && contextMessages.length > 0) {
    form.append("context_json", JSON.stringify(contextMessages));
  }
  if (typeof outputTokens === "number" && !Number.isNaN(outputTokens)) {
    form.append("output_tokens", String(outputTokens));
  }
  return request("/estimate", { method: "POST", body: form });
}

export function listSessions() {
  return request("/sessions");
}

export function getSession(id) {
  return request("/sessions/" + id);
}

export function updateSession(id, { title, pinned } = {}) {
  const body = {};
  if (title !== undefined) body.title = title;
  if (pinned !== undefined) body.pinned = pinned;
  return request("/sessions/" + id, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function renameSession(id, title) {
  return updateSession(id, { title });
}

export function pinSession(id, pinned) {
  return updateSession(id, { pinned });
}

export function deleteSession(id) {
  return request("/sessions/" + id, { method: "DELETE" });
}

export function adminStats() {
  return request("/admin/stats");
}

export function adminListUsers() {
  return request("/admin/users");
}

export function adminSetRole(userId, role) {
  return request("/admin/users/" + userId, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role }),
  });
}

export function viewFromEstimate(data, prompt, files, extra = {}) {
  return {
    sessionId: data.session_id,
    saved: data.saved,
    userMessage: {
      text: prompt,
      files: files.map((f) => ({ filename: f.name })),
    },
    promptTokens: data.prompt.tokens,
    compression: data.compression,
    files: data.files,
    totals: data.totals,
    platforms: data.platforms,
    recommended: data.recommended,
    reason: data.reason,
    alternatives: data.alternatives || [],
    summary: data.summary,
    pricingLastVerified: data.pricing_last_verified,
    taskType: data.task_type,
    outputTokensRequested: data.output_tokens_requested ?? extra.outputTokensRequested ?? null,
    outputChoice: extra.outputChoice || "auto",
  };
}

export function viewFromSession(s) {
  const meta = s.meta || {};
  const fallbackCompression = {
    compressed: s.compressed_prompt || "",
    raw_tokens: 0,
    compressed_tokens: 0,
    saved_tokens: 0,
    percent: 0,
    summary: "",
    context_messages_used: 0,
    retained_notes: [],
  };
  let outputChoice = "auto";
  const req = meta.output_tokens_requested;
  if (req === 300) outputChoice = "short";
  else if (req === 800) outputChoice = "medium";
  else if (req === 1500) outputChoice = "long";

  return {
    sessionId: s.id,
    saved: true,
    userMessage: {
      text: s.prompt_text === "(files only)" ? "" : s.prompt_text,
      files: (s.files || []).map((f) => ({ filename: f.filename })),
    },
    promptTokens: meta.prompt_tokens || {},
    compression: meta.compression || fallbackCompression,
    files: s.files || [],
    totals: meta.totals || {},
    platforms: meta.platforms || [],
    recommended: s.recommended_platform,
    reason: meta.reason || "",
    alternatives: meta.alternatives || [],
    summary: s.summary || "",
    pricingLastVerified: meta.pricing_last_verified || null,
    taskType: meta.task_type,
    outputTokensRequested: meta.output_tokens_requested ?? null,
    outputChoice,
  };
}