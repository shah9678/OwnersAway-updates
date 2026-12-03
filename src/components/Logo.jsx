import { useLocation, useNavigate } from "react-router-dom";
import logoColor from "../assets/owneraway-mark.png";
import logoWhite from "../assets/owneraway-mark-white.png";

/**
 * Image wordmark (SM mark included) with the tagline rendered as live text
 * so it stays crisp and legible at small header sizes in both themes.
 * CSS decides which image variant shows: color on light surfaces,
 * white version in dark mode and in the footer.
 */
export default function Logo() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Go home: reset the address to "/" (so a refresh stays at the top and
  // legal pages actually return to the homepage) and scroll up smoothly.
  // If the visitor arrived via a section link (e.g. /faq), the router's
  // pathname is still "/faq"; navigating replaces it with "/".
  const goHome = (e) => {
    e.preventDefault();
    const onHomePage = !!document.getElementById("apply");
    if (!onHomePage) {
      navigate("/", { state: { smoothTop: true } });
      return;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (pathname !== "/") {
      navigate("/", { replace: true, state: { smoothTop: true } });
    } else if (window.location.pathname !== "/" || window.location.hash) {
      window.history.replaceState(null, "", "/");
    }
  };

  return (
    <a href="/" className="oa-logo" aria-label="OwnerAway — you take off, we take over" onClick={goHome}>
      <img className="oa-logo-img oa-logo-img-color" src={logoColor} alt="OwnerAway" />
      <img className="oa-logo-img oa-logo-img-white" src={logoWhite} alt="OwnerAway" aria-hidden="true" />
      <span className="oa-logo-tagline" aria-hidden="true">You take off. We take over.</span>
    </a>
  );
}
