import { useEffect, useLayoutEffect, useRef } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import Header from "./components/Header";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import Accessibility from "./pages/Accessibility";
import NotFound from "./pages/NotFound";
import { NAV } from "./data";

const SECTION_IDS = [...NAV.map((n) => n.to.slice(1)), "apply"];

export default function App() {
  const { pathname, hash, state } = useLocation();
  const mainRef = useRef(null);

  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  // Deep links / back-forward: land on the matching section (e.g. /services)
  // or an in-page anchor (e.g. /privacy#texts). Otherwise start at the top.
  // Jumps are instant: the stylesheet sets `scroll-behavior: smooth` on
  // <html>, which would otherwise animate from the top on every refresh.
  // useLayoutEffect runs before the browser paints, so a refresh on /faq
  // never flashes the top of the page before jumping down.
  useLayoutEffect(() => {
    const jump = (y) => {
      const html = document.documentElement;
      const prev = html.style.scrollBehavior;
      html.style.scrollBehavior = "auto";
      window.scrollTo(0, y);
      html.style.scrollBehavior = prev;
    };
    const id = pathname.replace(/^\//, "");
    const el = SECTION_IDS.includes(id)
      ? document.getElementById(id)
      : hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    if (el) {
      const header = document.querySelector(".oa-header");
      const offset = (header ? header.offsetHeight : 0) + 16;
      jump(el.getBoundingClientRect().top + window.pageYOffset - offset);
    } else if (state?.smoothTop) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      jump(0);
    }
  }, [pathname, hash, state]);

  return (
    <>
      <a href="#main" className="oa-skip">Skip to main content</a>
      <Header />
      <main id="main" ref={mainRef} tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          {/* Homepage sections (e.g. /faq) are real addresses that open the
              homepage scrolled to that section. */}
          {SECTION_IDS.map((id) => (
            <Route key={id} path={`/${id}`} element={<Home />} />
          ))}
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/accessibility" element={<Accessibility />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
