import { useState } from "react";
import { Link } from "react-router-dom";
import ThemeToggle, { setThemeMode } from "./ThemeToggle.jsx";
import Icon from "./Icon.jsx";
import ContextUsage from "./ContextUsage.jsx";
import { DEFAULTS } from "./settingsStore.js";

export default function SettingsPanel({
  open,
  onClose,
  user,
  authLoading,
  loginUrl,
  logout,
  isAdmin,
  settings,
  onChangeSettings,
  onClearContext,
  switchAccountUrl,
  onSwitchAccount,
  conversationContext,
  draftPrompt,
}) {
  const [theme, setTheme] = useState(
    () => document.documentElement.getAttribute("data-theme") || "light",
  );

  if (!open) return null;

  function set(key, value) {
    onChangeSettings({ [key]: value });
  }

  function pickTheme(next) {
    setThemeMode(next);
    setTheme(next);
  }

  return (
    <>
      <div className="settings-scrim" onClick={onClose} />
      <div className="settings-panel" role="dialog" aria-label="Settings" id="settings">
        <div className="settings-head">
          <h2>Settings</h2>
          <button type="button" className="icon-ghost" onClick={onClose} aria-label="Close settings">
            <Icon name="close" />
          </button>
        </div>

        <section className="settings-section">
          <h3 className="settings-label">Appearance</h3>
          <div className="settings-row">
            <span>Theme</span>
            <div className="seg theme-seg" role="radiogroup" aria-label="Theme">
              <button
                type="button"
                role="radio"
                aria-checked={theme === "light"}
                className={"seg-btn" + (theme === "light" ? " on" : "")}
                onClick={() => pickTheme("light")}
              >
                Light
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={theme === "dark"}
                className={"seg-btn" + (theme === "dark" ? " on" : "")}
                onClick={() => pickTheme("dark")}
              >
                Dark
              </button>
            </div>
          </div>
          <div className="settings-row">
            <span className="small muted">Quick toggle</span>
            <ThemeToggle />
          </div>
          <label className="settings-check">
            <input
              type="checkbox"
              checked={settings.sidebarHidden}
              onChange={(e) => set("sidebarHidden", e.target.checked)}
            />
            Hide sidebar (more space for estimates)
          </label>
        </section>

        <section className="settings-section">
          <h3 className="settings-label">Display</h3>
          <label className="settings-field">
            <span className="small">Currency</span>
            <select
              value={settings.currency || "USD"}
              onChange={(e) => set("currency", e.target.value)}
            >
              <option value="USD">USD ($)</option>
              <option value="INR">INR (₹)</option>
              <option value="EUR">EUR (€)</option>
            </select>
          </label>
          <p className="small muted">
            Currency is a display preference. API prices in config are still USD until you convert.
          </p>
          <label className="settings-field">
            <span className="small">Tokenizer precision</span>
            <select
              value={settings.tokenizerPrecision || "exact"}
              onChange={(e) => set("tokenizerPrecision", e.target.value)}
            >
              <option value="exact">Exact (provider APIs when available)</option>
              <option value="approx">Approximate (faster local estimate)</option>
            </select>
          </label>
          <p className="small muted">
            Approximate mode is a preference note for now; Calculate still uses the server tokenizers.
          </p>
          <label className="settings-check">
            <input
              type="checkbox"
              checked={settings.blockAutoSubmit !== false}
              onChange={(e) => set("blockAutoSubmit", e.target.checked)}
            />
            Block auto-submission (TokenCost never sends prompts to model providers)
          </label>
        </section>

        <section className="settings-section">
          <h3 className="settings-label">Account</h3>
          {authLoading ? (
            <p className="small muted">Loading…</p>
          ) : user ? (
            <>
              <p className="small">{user.email}</p>
              <p className="small muted">Role: {user.role}</p>
              {isAdmin && (
                <Link className="settings-link" to="/admin" onClick={onClose}>
                  Open admin dashboard
                </Link>
              )}
              <button type="button" className="settings-btn" onClick={logout}>
                Sign out
              </button>
              <button type="button" className="settings-btn" onClick={onSwitchAccount}>
                Sign in with another Google account
              </button>
            </>
          ) : (
            <>
              <p className="small muted">
                Sign in to save history, pin chats, and sync settings across this browser.
              </p>
              <a className="settings-btn primary" href={loginUrl}>
                Sign in with Google
              </a>
              <a className="settings-btn" href={switchAccountUrl}>
                Choose Google account…
              </a>
            </>
          )}
        </section>

        <section className="settings-section">
          <h3 className="settings-label">Context (like Cursor)</h3>
          <label className="settings-check">
            <input
              type="checkbox"
              checked={settings.contextEnabled}
              onChange={(e) => set("contextEnabled", e.target.checked)}
            />
            Use conversation context for compression
          </label>
          <label className="settings-field">
            <span className="small">Max context messages</span>
            <select
              value={settings.maxContextMessages}
              onChange={(e) => set("maxContextMessages", Number(e.target.value))}
            >
              {[2, 4, 6, 8].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="settings-field">
            <span className="small">Context size budget (chars)</span>
            <select
              value={settings.contextCharBudget}
              onChange={(e) => set("contextCharBudget", Number(e.target.value))}
            >
              {[2000, 4000, 6000, 8000].map((n) => (
                <option key={n} value={n}>
                  {n.toLocaleString()}
                </option>
              ))}
            </select>
          </label>
          <p className="small muted">
            Defaults: {DEFAULTS.maxContextMessages} messages,{" "}
            {DEFAULTS.contextCharBudget.toLocaleString()} chars. Context stays in this browser
            session only.
          </p>
          <ContextUsage
            messages={conversationContext}
            draftText={draftPrompt}
            enabled={settings.contextEnabled}
            charBudget={settings.contextCharBudget}
            maxMessages={settings.maxContextMessages}
          />
          <button type="button" className="settings-btn" onClick={onClearContext}>
            Clear conversation context
          </button>
        </section>
      </div>
    </>
  );
}