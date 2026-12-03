import { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

// index.html sets data-theme on <html> before first paint (saved choice,
// else the device setting), so there's no flash; this just mirrors it.
function getInitial() {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.getAttribute("data-theme") || "dark";
}

export default function ThemeToggle({ withLabel = false, className = "" }) {
  const [theme, setTheme] = useState(getInitial);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // Header and mobile-menu toggles coexist, and the device setting can change
  // live; keep each toggle in sync with <html>.
  useEffect(() => {
    const html = document.documentElement;
    const obs = new MutationObserver(() => setTheme(getInitial()));
    obs.observe(html, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);

  const next = theme === "dark" ? "light" : "dark";

  // Only an explicit click is remembered; until then the site keeps
  // following the device setting.
  const choose = () => {
    try { localStorage.setItem("oa-theme", next); } catch (e) { /* ignore */ }
    setTheme(next);
  };

  return (
    <button
      type="button"
      className={`oa-theme-btn ${withLabel ? "oa-theme-btn-labeled" : ""} ${className}`.trim()}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
      onClick={choose}
    >
      {theme === "dark" ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
      {withLabel && <span aria-hidden="true">{next === "light" ? "Light mode" : "Dark mode"}</span>}
    </button>
  );
}
