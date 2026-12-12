export const MOCK_ESTIMATE = {
  session_id: "00000000-0000-0000-0000-000000000001",
  saved: false,
  output_tokens_requested: null,
  task_type: "general",
  pricing_last_verified: null,
  prompt: { tokens: { chatgpt: 42, claude: 40, gemini: 41 } },
  compression: {
    compressed: "hello",
    raw_tokens: 42,
    compressed_tokens: 40,
    saved_tokens: 2,
    percent: 5,
    summary: "Light trim",
    context_messages_used: 0,
    retained_notes: [],
  },
  files: [],
  totals: { chatgpt: 42, claude: 40, gemini: 41 },
  platforms: [
    {
      platform: "chatgpt",
      available: true,
      input_tokens: 42,
      est_output_tokens: 800,
      est_cost_usd: 0.012,
      reason: null,
      note: "Paid API pricing (placeholder).",
      free_note: "Free tier limits vary.",
    },
    {
      platform: "claude",
      available: true,
      input_tokens: 40,
      est_output_tokens: 800,
      est_cost_usd: 0.009,
      note: "Paid API pricing (placeholder).",
      free_note: "Free tier limits vary.",
    },
    {
      platform: "gemini",
      available: true,
      input_tokens: 41,
      est_output_tokens: 800,
      est_cost_usd: 0.004,
      reason: null,
      note: "Paid API pricing (placeholder).",
      free_note: "Free tier limits vary.",
    },
  ],
  recommended: "gemini",
  reason: "Best fit for this task with estimated $0.004 per request.",
  alternatives: [
    { platform: "claude", reason: "Slightly higher estimated $0.009." },
  ],
  summary: "One request is roughly estimated $0.004 on Gemini.",
};

export function installApiMocks(page, { estimateBody = MOCK_ESTIMATE, delayEstimate = 0 } = {}) {
  const base = "http://127.0.0.1:8000";

  return page.route(`${base}/**`, async (route) => {
    const url = route.request().url();
    const path = url.replace(base, "");

    if (path === "/auth/me") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ authenticated: false }),
      });
    }
    if (path === "/sessions" && route.request().method() === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([]),
      });
    }
    if (path.startsWith("/admin/")) {
      return route.fulfill({ status: 403, body: "forbidden" });
    }
    if (path === "/estimate" && route.request().method() === "POST") {
      if (delayEstimate) await new Promise((r) => setTimeout(r, delayEstimate));
      let body = { ...estimateBody };
      const postData = route.request().postData() || "";
      if (postData.includes("output_tokens")) {
        const m = postData.match(/name="output_tokens"\r?\n\r?\n(\d+)/);
        if (m) {
          const n = Number(m[1]);
          body = {
            ...body,
            output_tokens_requested: n,
            platforms: body.platforms.map((p) => ({ ...p, est_output_tokens: n })),
          };
        }
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
    }
  });
}

export async function applyTheme(page, theme) {
  await page.evaluate((t) => {
    localStorage.setItem("tokcost_theme", t);
    document.documentElement.setAttribute("data-theme", t);
  }, theme);
}

export async function initTheme(page, theme) {
  await page.addInitScript((t) => {
    localStorage.setItem("tokcost_theme", t);
  }, theme);
}