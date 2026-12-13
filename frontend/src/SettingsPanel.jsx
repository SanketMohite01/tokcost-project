import { useState } from "react";
import { Link } from "react-router-dom";
import { setThemeMode } from "./ThemeToggle.jsx";
import Icon from "./Icon.jsx";
import ContextUsage from "./ContextUsage.jsx";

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
          <h3 className="settings-label">Theme</h3>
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
        </section>

        <section className="settings-section">
          <h3 className="settings-label">Account</h3>
          {authLoading ? (
            <p className="small muted">Loading…</p>
          ) : user ? (
            <>
              <p className="small">{user.email}</p>
              {isAdmin && (
                <Link className="settings-link" to="/admin" onClick={onClose}>
                  Open admin dashboard
                </Link>
              )}
              <button type="button" className="settings-btn" onClick={logout}>
                Sign out
              </button>
              <button type="button" className="settings-btn" onClick={onSwitchAccount}>
                Use another Google account
              </button>
            </>
          ) : (
            <>
              <p className="small muted">Sign in to save estimate history.</p>
              <a className="settings-btn primary" href={loginUrl}>
                Sign in with Google
              </a>
            </>
          )}
        </section>

        <section className="settings-section">
          <h3 className="settings-label">Context</h3>
          <label className="settings-check">
            <input
              type="checkbox"
              checked={settings.contextEnabled}
              onChange={(e) => set("contextEnabled", e.target.checked)}
            />
            Use recent prompts for compression
          </label>
          <ContextUsage
            messages={conversationContext}
            draftText={draftPrompt}
            enabled={settings.contextEnabled}
            charBudget={settings.contextCharBudget}
            maxMessages={settings.maxContextMessages}
          />
          <button type="button" className="settings-btn" onClick={onClearContext}>
            Clear context
          </button>
        </section>
      </div>
    </>
  );
}