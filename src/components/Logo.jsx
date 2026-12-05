import { useEffect, useId, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import logoColor from "../assets/owneraway-mark.png";
import logoWhite from "../assets/owneraway-mark-white.png";
import colorWner from "../assets/logo-anim/color-wner.webp";
import colorWay from "../assets/logo-anim/color-way.webp";
import colorSm from "../assets/logo-anim/color-sm.webp";
import colorPin from "../assets/logo-anim/color-pin.webp";
import colorTrail from "../assets/logo-anim/color-trail.webp";
import colorArest from "../assets/logo-anim/color-arest.webp";
import colorPlane from "../assets/logo-anim/color-plane.webp";
import whiteWner from "../assets/logo-anim/white-wner.webp";
import whiteWay from "../assets/logo-anim/white-way.webp";
import whiteSm from "../assets/logo-anim/white-sm.webp";
import whitePin from "../assets/logo-anim/white-pin.webp";
import whiteTrail from "../assets/logo-anim/white-trail.webp";
import whiteArest from "../assets/logo-anim/white-arest.webp";
import whitePlane from "../assets/logo-anim/white-plane.webp";
import DATA from "../lib/logoAnimData";
import { TIMELINE, WIPE_FEATHER, createLogoPlayer, prefersReducedMotion, whenImagesReady } from "../lib/logoAnimation";

const VARIANTS = {
  color: { wner: colorWner, way: colorWay, sm: colorSm, pin: colorPin, trail: colorTrail, arest: colorArest, plane: colorPlane },
  white: { wner: whiteWner, way: whiteWay, sm: whiteSm, pin: whitePin, trail: whiteTrail, arest: whiteArest, plane: whitePlane },
};
const LAYER_URLS = Object.values(VARIANTS).flatMap((v) => Object.values(v));

// Only the first load of a visit gets the intro. The header stays mounted
// across in-app page changes; the per-tab session flag also covers the full
// page loads of plain links (e.g. the footer's Privacy/Terms links).
const INTRO_KEY = "oa-logo-intro";
let introPlayed = false;
const session = (fn) => {
  try {
    return fn(window.sessionStorage);
  } catch {
    return null; // storage blocked: fall back to the in-memory flag
  }
};
const introSeen = () => introPlayed || session((s) => s.getItem(INTRO_KEY)) === "1";
const markIntro = (seen) => {
  introPlayed = seen;
  session((s) => (seen ? s.setItem(INTRO_KEY, "1") : s.removeItem(INTRO_KEY)));
};

const Layer = ({ box, href, className }) => (
  <image className={className} href={href} x={box.x} y={box.y} width={box.w} height={box.h} />
);

// Left-to-right sweep: a gradient rectangle (solid, then a soft leading edge)
// that the player slides across the letters' box.
function WipeMask({ id, box, className }) {
  const w = box.w + WIPE_FEATHER;
  return (
    <mask id={id} maskUnits="userSpaceOnUse" x={box.x - 2} y={box.y - 2} width={box.w + 4} height={box.h + 4}>
      <linearGradient id={`${id}g`}>
        <stop offset={box.w / w} stopColor="#fff" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <rect className={className} x={box.x - w} y={box.y - 2} width={w} height={box.h + 4} fill={`url(#${id}g)`} />
    </mask>
  );
}

function Variant({ name, maskId }) {
  const v = DATA[name];
  const src = VARIANTS[name];
  const L = v.layers;
  return (
    <g className={`oa-la oa-la-${name}`} data-variant={name}>
      <g>
        <defs>
          <WipeMask id={`${maskId}n`} box={L.wner} className="oa-la-wipe-wner" />
          <WipeMask id={`${maskId}y`} box={L.way} className="oa-la-wipe-way" />
          <mask id={maskId} maskUnits="userSpaceOnUse" x="-20" y="-20" width={v.w + 40} height={v.h + 40}>
            <path
              className="oa-la-mask"
              d={v.mask.d}
              fill="none"
              stroke="#fff"
              strokeWidth={v.mask.width}
              strokeLinejoin="round"
              strokeDasharray={`${v.mask.len} ${v.mask.len + 10}`}
              strokeDashoffset="0"
            />
          </mask>
        </defs>
        <g mask={`url(#${maskId}n)`}>
          <Layer box={L.wner} href={src.wner} />
        </g>
        <g mask={`url(#${maskId}y)`}>
          <Layer box={L.way} href={src.way} />
        </g>
        <Layer box={L.sm} href={src.sm} className="oa-la-sm" />
        <Layer box={L.arest} href={src.arest} className="oa-la-arest" />
        <g mask={`url(#${maskId})`}>
          <Layer box={L.trail} href={src.trail} />
        </g>
        <Layer box={L.pin} href={src.pin} className="oa-la-pin" />
        <Layer box={L.plane} href={src.plane} className="oa-la-plane" />
      </g>
    </g>
  );
}

/**
 * Inline SVG overlay built from the original logo artwork split into layers
 * ("wner", "way", SM, pin, trail, rest of the "A", plane). It is only shown while
 * animating; at rest the original <img> logo underneath is visible, so the
 * finished state is exactly the static logo.
 */
function AnimatedMark({ playerRef, replaySignal, timeline }) {
  const svgRef = useRef(null);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");

  useLayoutEffect(() => {
    const svg = svgRef.current;
    // The tagline is a later sibling, so its React ref isn't attached yet when
    // this layout effect runs; the DOM node already exists, so query it.
    const tagline = svg.parentElement.querySelector(".oa-logo-tagline");
    const player = createLogoPlayer(svg, tagline, timeline);
    playerRef.current = player;
    let cancelled = false;
    if (!introSeen() && !prefersReducedMotion()) {
      markIntro(true);
      player.prime();
      whenImagesReady(LAYER_URLS).then((ok) => {
        if (cancelled) return;
        if (ok) player.play();
        else player.finish();
      });
    }
    return () => {
      cancelled = true;
      // Interrupted before finishing (e.g. React StrictMode's test unmount):
      // let the next mount play the intro.
      if (svg.getAttribute("data-state") === "anim") markIntro(false);
      player.finish();
      playerRef.current = null;
    };
  }, [playerRef, timeline]);

  useEffect(() => {
    const player = playerRef.current;
    if (!replaySignal || !player || prefersReducedMotion()) return;
    player.finish();
    whenImagesReady(LAYER_URLS).then((ok) => ok && player.play());
  }, [replaySignal, playerRef]);

  return (
    <svg
      ref={svgRef}
      className="oa-logo-img oa-logo-anim"
      viewBox={`0 0 ${DATA.color.w} ${DATA.color.h}`}
      width={DATA.color.w}
      height={DATA.color.h}
      data-state="done"
      aria-hidden="true"
      focusable="false"
    >
      <Variant name="color" maskId={`${uid}c`} />
      <Variant name="white" maskId={`${uid}w`} />
    </svg>
  );
}

/**
 * Image wordmark (SM mark included) with the tagline rendered as live text
 * so it stays crisp and legible at small header sizes in both themes.
 * CSS decides which image variant shows: color on light surfaces,
 * white version in dark mode and in the footer.
 *
 * `animated` (header only) adds the animated inline SVG: the full intro plays
 * once per visit, and desktop hover plays a short plane flourish. `replaySignal` and
 * `timeline` let the local design preview restart it and compare versions.
 */
export default function Logo({ animated = false, replaySignal = 0, timeline = TIMELINE }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const playerRef = useRef(null);

  // Mouse hover only (not touch): a short flourish of the plane, ignored
  // while anything is playing and for a moment afterwards.
  const onPointerEnter = (e) => {
    if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
    playerRef.current?.flourish();
  };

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
    <a
      href="/"
      className={animated ? "oa-logo oa-logo-stack" : "oa-logo"}
      aria-label="OwnerAway — you take off, we take over"
      onClick={goHome}
      onPointerEnter={animated ? onPointerEnter : undefined}
    >
      {animated && (
        <AnimatedMark playerRef={playerRef} replaySignal={replaySignal} timeline={timeline} />
      )}
      <img className="oa-logo-img oa-logo-img-color" src={logoColor} alt="OwnerAway" />
      <img className="oa-logo-img oa-logo-img-white" src={logoWhite} alt="OwnerAway" aria-hidden="true" />
      <span className="oa-logo-tagline" aria-hidden="true">You take off. We take over.</span>
    </a>
  );
}
