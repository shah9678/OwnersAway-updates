import { useState } from "react";
import { Menu, X } from "lucide-react";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";
import { NAV, TOPBAR, CTA_LABEL } from "../data";
import scrollToPath from "../lib/scrollTo";

export default function Header() {
  const [open, setOpen] = useState(false);

  // Close the menu first, wait for the collapsed layout to be measured,
  // then scroll using absolute coordinates (see lib/scrollTo.js).
  const go = (e, path) => {
    e.preventDefault();
    setOpen(false);
    setTimeout(() => scrollToPath(path), 60);
  };

  return (
    <>
      <div className="oa-topbar">
        <a href={TOPBAR.link} onClick={(e) => go(e, TOPBAR.link)}>
          <span className="oa-live-dot" aria-hidden="true" />
          {TOPBAR.text} <span className="oa-topbar-arrow" aria-hidden="true">→</span>
        </a>
      </div>
      <header className="oa-header">
        <div className="oa-container oa-header-inner">
          <Logo animated />
          <nav className="oa-nav" aria-label="Primary">
            {NAV.map((n) => (
              <a key={n.to} href={n.to} onClick={(e) => go(e, n.to)}>{n.label}</a>
            ))}
          </nav>
          <div className="oa-header-right">
            <ThemeToggle className="oa-theme-header" />
            <a href="/apply" className="oa-btn oa-btn-navy oa-header-cta" aria-label="Request Coverage" onClick={(e) => go(e, "/apply")}>
              <span>Request<span className="oa-cta-more"> Coverage</span></span>
            </a>
            <button
              className="oa-menu-btn"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-nav"
              onClick={() => setOpen((o) => !o)}
            >
              {open ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
        {open && (
          <nav id="mobile-nav" className="oa-mobile-nav" aria-label="Mobile">
            {NAV.map((n) => (
              <a key={n.to} href={n.to} onClick={(e) => go(e, n.to)}>{n.label}</a>
            ))}
            <ThemeToggle withLabel className="oa-theme-menu" />
            <a href="/apply" className="oa-btn oa-btn-gold" onClick={(e) => go(e, "/apply")}>
              {CTA_LABEL}
            </a>
          </nav>
        )}
      </header>
    </>
  );
}
