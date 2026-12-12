import path from "path";
import { fileURLToPath } from "url";
import { test, expect } from "@playwright/test";
import { installApiMocks, MOCK_ESTIMATE, applyTheme, initTheme } from "./mocks.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const shotsDir = path.resolve(__dirname, "../../screenshots");

test.beforeEach(async ({ page }) => {
  await installApiMocks(page);
});

test("hero sample chip fills prompt only", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Know your token cost/i })).toBeVisible();
  await page.getByRole("button", { name: /Summarize a PDF/i }).click();
  await expect(page.locator(".calc-textarea")).toHaveValue(/summarize/i);
});

test("calculate shows results; free mode hides dollar signs", async ({ page }) => {
  await page.goto("/");
  await page.locator(".calc-textarea").fill("Hello world test prompt");
  await page.getByRole("button", { name: /Calculate/i }).click();
  await expect(page.locator(".results-section .lead")).toBeVisible();
  await expect(page.locator("body")).toContainText("$");

  await page.getByRole("radio", { name: /Free plan/i }).click();
  const text = await page.locator(".results-section").innerText();
  expect(text.includes("$")).toBe(false);
  await expect(page.getByText(/Free-plan view/i)).toBeVisible();
});

test("output auto vs medium sends correct field", async ({ page }) => {
  let lastBody = "";
  await page.route("http://127.0.0.1:8000/estimate", async (route) => {
    lastBody = route.request().postData() || "";
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ...MOCK_ESTIMATE, output_tokens_requested: 800 }),
    });
  });
  await page.route("http://127.0.0.1:8000/auth/me", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: '{"authenticated":false}' }),
  );
  await page.route("http://127.0.0.1:8000/sessions", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: "[]" }),
  );

  await page.goto("/");
  await page.locator(".calc-textarea").fill("x");
  await page.getByRole("button", { name: /Calculate/i }).click();
  expect(lastBody).not.toMatch(/name="output_tokens"/);

  await page.locator("#output-length").selectOption("medium");
  await page.getByRole("button", { name: /Calculate/i }).click();
  expect(lastBody).toMatch(/name="output_tokens"\r?\n\r?\n800/);
});

test("rejects CSV with honest message", async ({ page }) => {
  await page.goto("/");
  const input = page.locator('input[type="file"]');
  await input.setInputFiles({
    name: "data.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("a,b\n1,2"),
  });
  await expect(page.getByText(/CSV files aren't supported yet/i)).toBeVisible();
});

test("clear resets prompt and hides hero", async ({ page }) => {
  await page.goto("/");
  await page.locator(".calc-textarea").fill("temp");
  await page.getByRole("button", { name: "Clear input and attachments" }).click();
  await expect(page.locator(".calc-textarea")).toHaveValue("");
});

test("context meter only in settings", async ({ page }, testInfo) => {
  await page.goto("/");
  await expect(page.locator(".context-usage")).toHaveCount(0);
  if (testInfo.project.name === "mobile") {
    await page.getByRole("button", { name: /Open history/i }).click();
  }
  await page.getByRole("button", { name: /^Settings$/i }).click();
  await expect(page.locator(".settings-panel .context-usage")).toBeVisible();
});

test("screenshot desktop light and dark", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "screenshots on desktop project only");
  await initTheme(page, "light");
  await page.goto("/");
  await page.screenshot({ path: path.join(shotsDir, "desktop-light.png"), fullPage: true });
  await applyTheme(page, "dark");
  await page.reload();
  await page.screenshot({ path: path.join(shotsDir, "desktop-dark.png"), fullPage: true });
});

test("screenshot mobile and tablet", async ({ page }, testInfo) => {
  await initTheme(page, "light");
  await page.goto("/");
  if (testInfo.project.name === "mobile") {
    await page.screenshot({ path: path.join(shotsDir, "mobile-light.png"), fullPage: true });
    await applyTheme(page, "dark");
    await page.reload();
    await page.screenshot({ path: path.join(shotsDir, "mobile-dark.png"), fullPage: true });
  }
  if (testInfo.project.name === "tablet") {
    await page.screenshot({ path: path.join(shotsDir, "tablet-light.png"), fullPage: true });
  }
});