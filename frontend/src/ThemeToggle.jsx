import { useEffect, useState } from "react";
import Icon from "./Icon.jsx";

const STORAGE_KEY = "tokcost_theme";

function systemTheme() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function initTheme() {
  const saved = localStorage.getItem(STORAGE_KEY);
  // Light-first design system: default to light unless the user chose otherwise.
  const theme = saved === "light" || saved === "dark" ? saved : "light";
  document.documentElement.setAttribute("data-theme", theme);
  return saved;
}

export function setThemeMode(next) {
  localStorage.setItem(STORAGE_KEY, next);
  document.documentElement.setAttribute("data-theme", next);
  window.dispatchEvent(new CustomEvent("tokcost-theme", { detail: next }));
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState(() => {
    return document.documentElement.getAttribute("data-theme") || systemTheme();
  });

  useEffect(() => {
    function onTheme(e) {
      if (e.detail === "light" || e.detail === "dark") setTheme(e.detail);
    }
    window.addEventListener("tokcost-theme", onTheme);
    return () => window.removeEventListener("tokcost-theme", onTheme);
  }, []);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    localStorage.setItem(STORAGE_KEY, next);
    document.documentElement.setAttribute("data-theme", next);
    setTheme(next);
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggle}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      title={theme === "dark" ? "Light mode" : "Dark mode"}
    >
      <Icon name={theme === "dark" ? "light_mode" : "dark_mode"} size={18} />
    </button>
  );
}
