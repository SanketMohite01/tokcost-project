import { useCallback, useEffect, useState } from "react";
import Sidebar from "./Sidebar.jsx";
import Icon from "./Icon.jsx";
import Hero from "./Hero.jsx";
import Calculator from "./Calculator.jsx";
import ResultView from "./ResultView.jsx";
import SettingsPanel from "./SettingsPanel.jsx";
import { useAuth } from "./AuthContext.jsx";
import { loadSettings, saveSettings } from "./settingsStore.js";
import {
  outputTokensForChoice,
  loadTier,
  saveTier,
} from "./fileUtils.js";
import {
  estimate,
  listSessions,
  getSession,
  deleteSession,
  renameSession,
  pinSession,
  viewFromEstimate,
  viewFromSession,
} from "./api.js";

function ResultsSkeleton() {
  return (
    <div className="results-skeleton" aria-busy="true" aria-label="Loading results">
      <div className="skel-card" />
      <div className="skel-card" />
      <div className="skel-card" />
    </div>
  );
}

export default function App() {
  const {
    user,
    loading: authLoading,
    loginUrl,
    switchAccountUrl,
    logout,
    isAdmin,
  } = useAuth();
  const [settings, setSettings] = useState(loadSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [view, setView] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [files, setFiles] = useState([]);
  const [restoredFiles, setRestoredFiles] = useState([]);
  const [outputChoice, setOutputChoice] = useState("auto");
  const [tier, setTier] = useState(loadTier);
  const [hint, setHint] = useState("");
  const [calcProblem, setCalcProblem] = useState("");
  const [conversationContext, setConversationContext] = useState([]);

  const maxContextMessages = settings.maxContextMessages;

  const refresh = useCallback(async () => {
    if (!user) {
      setSessions([]);
      return;
    }
    try {
      setSessions(await listSessions());
    } catch (e) {
      setError(e.message);
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  function updateSettings(partial) {
    setSettings(saveSettings(partial));
  }

  function newCalculation() {
    setView(null);
    setActiveId(null);
    setError("");
    setSidebarOpen(false);
    setPrompt("");
    setFiles([]);
    setRestoredFiles([]);
    setHint("");
    setCalcProblem("");
    setConversationContext([]);
  }

  async function runCalculate(promptOverride) {
    const promptText = typeof promptOverride === "string" ? promptOverride : prompt;
    setError("");
    setLoading(true);
    try {
      const contextForApi = settings.contextEnabled
        ? conversationContext.slice(-maxContextMessages)
        : [];
      const outputTokens = outputTokensForChoice(outputChoice);
      const data = await estimate(promptText, files, contextForApi, outputTokens);
      const nextView = viewFromEstimate(data, promptText, files, {
        outputChoice,
        outputTokensRequested: data.output_tokens_requested,
      });
      setView(nextView);
      setActiveId(data.session_id);

      setConversationContext((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.role === "user" && last.content === promptText) {
          return [
            ...prev.slice(0, -1),
            last,
            {
              role: "assistant",
              content: data.summary || data.reason || "Estimate complete.",
            },
          ].slice(-maxContextMessages);
        }
        return [
          ...prev,
          { role: "user", content: promptText },
          {
            role: "assistant",
            content: data.summary || data.reason || "Estimate complete.",
          },
        ].slice(-maxContextMessages);
      });

      if (user) refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  function clearCalculator() {
    setPrompt("");
    setFiles([]);
    setRestoredFiles([]);
    setHint("");
    setCalcProblem("");
    setView(null);
    setActiveId(null);
    setError("");
  }

  async function openSession(id) {
    if (!user) {
      setError("Sign in with Google to open saved estimates.");
      return;
    }
    setError("");
    try {
      const s = await getSession(id);
      setView(viewFromSession(s));
      setActiveId(id);
      setPrompt(s.prompt_text === "(files only)" ? "" : s.prompt_text);
      setFiles([]);
      setRestoredFiles((s.files || []).map((f) => f.filename));
      const meta = s.meta || {};
      if (meta.output_tokens_requested) {
        const match = [300, 800, 1500].includes(meta.output_tokens_requested);
        if (meta.output_tokens_requested === 300) setOutputChoice("short");
        else if (meta.output_tokens_requested === 800) setOutputChoice("medium");
        else if (meta.output_tokens_requested === 1500) setOutputChoice("long");
        else if (!match) setOutputChoice("auto");
      }
      setConversationContext([
        {
          role: "user",
          content: s.prompt_text === "(files only)" ? "" : s.prompt_text,
        },
        { role: "assistant", content: s.summary || "" },
      ]);
    } catch (e) {
      setError(e.message);
    }
  }

  async function removeSession(id) {
    if (!user) return;
    if (!window.confirm("Delete this estimate? It will be hidden from your history.")) return;
    try {
      await deleteSession(id);
      if (id === activeId) newCalculation();
      refresh();
    } catch (e) {
      setError(e.message);
    }
  }

  async function onRenameSession(id, title) {
    if (!user) return;
    try {
      await renameSession(id, title);
      refresh();
    } catch (e) {
      setError(e.message);
    }
  }

  async function onPinSession(id, pinned) {
    if (!user) return;
    try {
      await pinSession(id, pinned);
      refresh();
    } catch (e) {
      setError(e.message);
    }
  }

  function handleUsePrompt(text, { recalculate = false } = {}) {
    setPrompt(text);
    if (recalculate) runCalculate(text);
  }

  function handleTierChange(next) {
    setTier(next);
    saveTier(next);
  }

  const sidebarHidden = settings.sidebarHidden;
  const showHero = !view && !loading;
  const contextForApi = settings.contextEnabled
    ? conversationContext.slice(-maxContextMessages)
    : [];

  async function switchGoogleAccount() {
    await logout();
    window.location.href = switchAccountUrl;
  }

  function showSidebar() {
    updateSettings({ sidebarHidden: false });
    setSidebarOpen(true);
  }

  function hideSidebar() {
    setSidebarOpen(false);
    if (window.matchMedia("(max-width: 800px)").matches) return;
    updateSettings({ sidebarHidden: true });
  }

  return (
    <div className={"app" + (sidebarHidden ? " sidebar-collapsed" : "")}>
      <a className="skip-link" href="#main-content">
        Skip to calculator
      </a>
      {!sidebarHidden && (
        <Sidebar
          sessions={sessions}
          activeId={activeId}
          authenticated={!!user}
          user={user}
          isAdmin={isAdmin}
          loginUrl={loginUrl}
          onNew={newCalculation}
          onSelect={openSession}
          onDelete={removeSession}
          onRename={onRenameSession}
          onPin={onPinSession}
          onOpenSettings={() => setSettingsOpen(true)}
          onHideSidebar={hideSidebar}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />
      )}
      {!sidebarHidden && sidebarOpen && (
        <div className="scrim" onClick={() => setSidebarOpen(false)} />
      )}

      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        user={user}
        authLoading={authLoading}
        loginUrl={loginUrl}
        logout={logout}
        isAdmin={isAdmin}
        settings={settings}
        onChangeSettings={updateSettings}
        onClearContext={() => setConversationContext([])}
        switchAccountUrl={switchAccountUrl}
        onSwitchAccount={switchGoogleAccount}
        conversationContext={conversationContext}
        draftPrompt={prompt}
      />

      <main className="main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className={"icon-ghost menu-btn" + (sidebarHidden ? " show" : "")}
              aria-label={sidebarHidden ? "Show sidebar" : "Open history"}
              onClick={() => (sidebarHidden ? showSidebar() : setSidebarOpen(true))}
            >
              <Icon name={sidebarHidden ? "left_panel_open" : "menu"} />
            </button>
            <span className={"topbar-brand" + (sidebarHidden ? " show" : "")}>
              <img className="brand-logo" src="/logo.png" alt="" width="30" height="30" />
              TokenCost
            </span>
            <nav className="topnav" aria-label="Pages">
              <a className="tab" href="#calculator">
                Calculator
              </a>
              <a className="tab" href="#comparison">
                Compare Models
              </a>
              <a className="tab" href="#limits">
                Usage Limits
              </a>
              <button type="button" className="tab ghost-tab" onClick={() => setSettingsOpen(true)}>
                Settings
              </button>
            </nav>
          </div>
          <span
            className="privacy-badge"
            title="TokenCost never sends your prompt to ChatGPT, Claude, or Gemini to get an answer."
          >
            <Icon name="shield_lock" size={18} />
            <span>No Auto-Submit</span>
          </span>
        </header>

        <div className="scroll page-container" id="main-content" tabIndex={-1}>
          {showHero && (
            <Hero
              guest={!user}
              onSample={(p, h) => {
                setPrompt(p);
                setHint(h);
              }}
            />
          )}

          {error && (
            <div className="error-banner" role="alert">
              <span>{error}</span>
              <button type="button" className="icon-ghost" aria-label="Dismiss" onClick={() => setError("")}>
                <Icon name="close" size={18} />
              </button>
            </div>
          )}

          <div id="calculator">
            <Calculator
              prompt={prompt}
              onPromptChange={setPrompt}
              files={files}
              onFilesChange={setFiles}
              restoredFiles={restoredFiles}
              outputChoice={outputChoice}
              onOutputChange={setOutputChoice}
              tier={tier}
              onTierChange={handleTierChange}
              hint={hint}
              onHintChange={setHint}
              loading={loading}
              onCalculate={runCalculate}
              onClear={clearCalculator}
              problem={calcProblem}
              onProblemChange={setCalcProblem}
            />
          </div>

          {loading && <ResultsSkeleton />}

          {view && !loading && (
            <ResultView
              view={view}
              tier={tier}
              onUsePrompt={handleUsePrompt}
              onNewCalculation={newCalculation}
              signedIn={!!user}
              loginUrl={loginUrl}
              contextMessages={contextForApi}
            />
          )}
        </div>
      </main>
    </div>
  );
}