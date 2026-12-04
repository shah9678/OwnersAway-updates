import { useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import "@fontsource/archivo/latin-700.css";
import "../src/oa.css";
import Logo from "../src/components/Logo";
import { TIMELINE } from "../src/lib/logoAnimation";

// Local review page comparing the current and revised header logo animations,
// plus the favicon (not deployed).

const css = `
  body { margin: 0; font: 14px/1.5 system-ui, sans-serif; color: #1f2937; background: #e5e7eb; }
  .pv-top { position: sticky; top: 0; z-index: 200; padding: 14px 24px; background: #0a2342; color: #fff;
    display: flex; gap: 14px; align-items: center; flex-wrap: wrap; }
  .pv-top h1 { font-size: 18px; margin: 0 auto 0 0; }
  .pv-top button { font: inherit; font-weight: 600; padding: 8px 18px; border-radius: 8px; border: 0; background: #ffd23f; color: #0a2342; cursor: pointer; }
  .pv-top button:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
  .pv-main { padding: 20px 24px 48px; display: grid; gap: 28px; }
  .pv-main h2 { font-size: 15px; margin: 0 0 10px; }
  .pv-fig { margin: 0; }
  .pv-fig figcaption { font-weight: 600; margin: 0 0 6px; }
  .pv-top button + button { margin-left: 0; }
  .pv-note { margin: 0; font-size: 13px; opacity: .8; }
  .pv-grid { display: flex; gap: 24px; flex-wrap: wrap; align-items: flex-start; }
  .pv-win { border-radius: 12px; overflow: hidden; box-shadow: 0 6px 24px rgba(0,0,0,.15); background: var(--bg, #fff); }
  .pv-win.desk { width: 620px; max-width: 100%; }
  .pv-win.mob { width: 390px; }
  .pv-tabs { display: flex; gap: 2px; padding: 8px 8px 0; }
  .pv-tab { display: flex; align-items: center; gap: 8px; padding: 7px 14px; border-radius: 8px 8px 0 0; font-size: 12px; min-width: 180px; }
  .pv-tab img { width: 16px; height: 16px; }
  .pv-win.l .pv-tabs { background: #dee1e6; } .pv-win.l .pv-tab { background: #fff; color: #202124; }
  .pv-win.d .pv-tabs { background: #202124; } .pv-win.d .pv-tab { background: #35363a; color: #e8eaed; }
  .pv-win .oa-header { position: static; }
  .pv-win .oa-header-inner { justify-content: flex-start; }
  .pv-body { height: 40px; }
  /* Mirror the site's phone breakpoint (max-width: 560px) inside the mock phone. */
  .pv-win.mob .oa-logo-img { height: 48px; }
  .pv-win.mob .oa-header .oa-logo-tagline { font-size: 8.28px; }
  .pv-win.mob .oa-header-inner { height: 74px; }
  .pv-fav { display: flex; gap: 24px; align-items: flex-end; flex-wrap: wrap; padding: 16px 20px; border-radius: 12px; }
  .pv-fav.l { background: #fff; } .pv-fav.d { background: #202124; color: #e8eaed; }
  .pv-fav figure { margin: 0; text-align: center; font-size: 12px; }
  .pv-fav img { display: block; margin: 0 auto 6px; }
`;

const Favicon = ({ size }) => <img src="/favicon.svg" width={size} height={size} alt="" />;

// The current (first) version, kept here only for comparison: every letter
// shows from the start; pin, flight and tagline as before.
const CURRENT = {
  duration: 3300,
  pin: [0, 600],
  wner: null,
  fly: [450, 2550],
  way: null,
  sm: null,
  tag: [2300, 3100],
};

function Window({ theme, kind, signal, timeline, label }) {
  const t = theme === "dark" ? "d" : "l";
  return (
    <figure className="pv-fig">
      <figcaption>{label}</figcaption>
      <div className={`pv-win ${kind} ${t}`} data-theme={theme}>
        <div className="pv-tabs">
          <div className="pv-tab">
            <Favicon size={16} />
            OwnerAway USA | Temporary…
          </div>
        </div>
        <header className="oa-header">
          <div className="oa-container oa-header-inner">
            <Logo animated replaySignal={signal} timeline={timeline} />
          </div>
        </header>
        <div className="pv-body" />
      </div>
    </figure>
  );
}

function Compare({ title, kind, theme, sig }) {
  return (
    <section>
      <h2>{title}</h2>
      <div className="pv-grid">
        <Window theme={theme} kind={kind} signal={sig.current} timeline={CURRENT} label="Current (3.3s)" />
        <Window theme={theme} kind={kind} signal={sig.revised} timeline={TIMELINE} label={`Revised (${TIMELINE.duration / 1000}s)`} />
      </div>
    </section>
  );
}

function App() {
  const [sig, setSig] = useState({ current: 0, revised: 0 });
  const replay = (which) => {
    setSig((s) => ({
      current: which !== "revised" ? s.current + 1 : s.current,
      revised: which !== "current" ? s.revised + 1 : s.revised,
    }));
  };
  // Play everything once on open (the site itself plays only on first load).
  useEffect(() => {
    const id = setTimeout(() => replay("both"), 300);
    return () => clearTimeout(id);
  }, []);

  return (
    <MemoryRouter>
      <style>{css}</style>
      <div className="pv-top">
        <h1>OwnerAway header logo — current vs revised</h1>
        <button type="button" onClick={() => replay("current")}>Replay current</button>
        <button type="button" onClick={() => replay("revised")}>Replay revised</button>
        <button type="button" onClick={() => replay("both")}>Replay both</button>
      </div>
      <main className="pv-main">
        <p className="pv-note">
          Hover any logo with a mouse to see the hover effect: a short plane flourish while the whole logo stays visible
          (ignored while playing and for 2 seconds afterwards). The Replay buttons play the full intro, which on the live site
          plays once per visit, never loops, and is replaced by the finished logo if “reduce motion” is on.
        </p>
        <Compare title="Desktop header (58px logo) — light" kind="desk" theme="light" sig={sig} />
        <Compare title="Desktop header (58px logo) — dark" kind="desk" theme="dark" sig={sig} />
        <Compare title="Mobile header (48px logo with tagline) — light" kind="mob" theme="light" sig={sig} />
        <Compare title="Mobile header — dark" kind="mob" theme="dark" sig={sig} />
        <section>
          <h2>Favicon</h2>
          <div className="pv-grid">
            {["light", "dark"].map((th) => (
              <div key={th} className={`pv-fav ${th === "dark" ? "d" : "l"}`}>
                {[16, 32, 48, 64].map((s) => (
                  <figure key={s}>
                    <Favicon size={s} />
                    {s}×{s}
                  </figure>
                ))}
                <figure>
                  <Favicon size={128} />
                  Enlarged
                </figure>
              </div>
            ))}
          </div>
        </section>
      </main>
    </MemoryRouter>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);