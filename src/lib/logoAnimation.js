import DATA from "./logoAnimData";

/*
 * Header logo animation (no libraries), modelled on the reference animation:
 *   0.00-0.55s  pin fades/grows in
 *   0.10-0.85s  "wner" sweeps in left to right, so "Owner" reads first
 *   0.70-2.45s  plane emerges from the pin, flies under "wner" along the
 *               logo's own trail (drawing it), climbs to form the "A"'s left
 *               leg and settles above it; the rest of the "A" fades in
 *               during the climb
 *   2.25-2.95s  "way" sweeps in left to right
 *   2.85-3.15s  SM mark fades in
 *   2.95-3.60s  tagline and its accent lines fade in
 *   3.80s       swaps back to the original <img>, so the end state is exact
 * Each step is a [start, end] window in ms; null means "shown throughout".
 */
export const TIMELINE = {
  duration: 3800,
  pin: [0, 550],
  wner: [100, 850],
  fly: [700, 2450],
  way: [2250, 2950],
  sm: [2850, 3150],
  tag: [2950, 3600],
};

// Soft leading edge of the left-to-right letter sweeps (logo px).
export const WIPE_FEATHER = 30;

const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const sineInOut = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
const progress = (win, t) => (win ? clamp((t - win[0]) / (win[1] - win[0])) : 1);

// Flight path used for the plane: the logo's traced trail (lightly smoothed)
// up to the foot of the "A", then one clean curve to the plane's resting
// spot that arrives at its original heading. The traced trail curls where
// it meets the A's peak, which made the plane wobble during the climb.
const FLIGHT_POINTS = 181;
const SMOOTH_PASSES = 10;

function flightPath(v) {
  const p = v.path;
  const n = p.length / 2;
  let x = [];
  let y = [];
  for (let i = 0; i < n; i++) {
    x.push(p[i * 2]);
    y.push(p[i * 2 + 1]);
  }
  for (let k = 0; k < SMOOTH_PASSES; k++) {
    const nx = x.slice();
    const ny = y.slice();
    for (let i = 1; i < n - 1; i++) {
      nx[i] = (x[i - 1] + 2 * x[i] + x[i + 1]) / 4;
      ny[i] = (y[i - 1] + 2 * y[i] + y[i + 1]) / 4;
    }
    x = nx;
    y = ny;
  }
  const cut = Math.round(v.aStart / (v.total / (n - 1)));
  let tx = x[cut] - x[cut - 8];
  let ty = y[cut] - y[cut - 8];
  const tl = Math.hypot(tx, ty);
  tx /= tl;
  ty /= tl;
  const h = (v.plane.heading * Math.PI) / 180;
  const P0 = [x[cut], y[cut]];
  const P3 = [v.plane.cx, v.plane.cy];
  const d = Math.hypot(P3[0] - P0[0], P3[1] - P0[1]) * 0.4;
  const P1 = [P0[0] + tx * d, P0[1] + ty * d];
  const P2 = [P3[0] - Math.cos(h) * d, P3[1] - Math.sin(h) * d];
  const pts = [];
  for (let i = 0; i <= cut; i++) pts.push([x[i], y[i]]);
  for (let i = 1; i <= 60; i++) {
    const t = i / 60;
    const u = 1 - t;
    pts.push([0, 1].map((j) => u * u * u * P0[j] + 3 * u * u * t * P1[j] + 3 * u * t * t * P2[j] + t * t * t * P3[j]));
  }
  // Resample evenly by distance so the plane's speed stays constant.
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const total = cum[cum.length - 1];
  const out = [];
  for (let i = 0, j = 0; i < FLIGHT_POINTS; i++) {
    const s = (total * i) / (FLIGHT_POINTS - 1);
    while (j < pts.length - 2 && cum[j + 1] < s) j++;
    const f = (s - cum[j]) / (cum[j + 1] - cum[j] || 1);
    out.push(pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f);
  }
  return { path: out, total };
}

// Builds the flight path plus the unwrapped tangent angle (deg) at every
// point, relative to the final heading, so the plane ends exactly at its
// original orientation.
function prepare(v) {
  if (v.rot) return v;
  const { path: p, total } = flightPath(v);
  const n = p.length / 2;
  const rot = [];
  let prev = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 2);
    const b = Math.min(n - 1, i + 2);
    let ang = (Math.atan2(p[b * 2 + 1] - p[a * 2 + 1], p[b * 2] - p[a * 2]) * 180) / Math.PI;
    if (i) while (ang - prev > 180) ang -= 360;
    if (i) while (ang - prev < -180) ang += 360;
    rot.push(ang);
    prev = ang;
  }
  const end = rot[n - 1];
  v.fpath = p;
  v.ftotal = total;
  v.rot = rot.map((r) => r - end);
  return v;
}

function pointAt(v, s) {
  const p = v.fpath;
  const n = p.length / 2 - 1;
  const f = clamp(s / v.ftotal) * n;
  const i = Math.min(n - 1, Math.floor(f));
  const u = f - i;
  return {
    x: p[i * 2] + (p[i * 2 + 2] - p[i * 2]) * u,
    y: p[i * 2 + 1] + (p[i * 2 + 3] - p[i * 2 + 1]) * u,
    r: v.rot[i] + (v.rot[i + 1] - v.rot[i]) * u,
  };
}

const wipe = (el, box, p) => el && el.setAttribute("transform", `translate(${p * (box.w + WIPE_FEATHER)} 0)`);

function frame(T, v, els, t) {
  const pe = easeOut(progress(T.pin, t));
  const [tx, ty] = v.pinTip;
  const ps = 0.9 + 0.1 * pe;
  els.pin.setAttribute("opacity", pe);
  els.pin.setAttribute("transform", `translate(${tx} ${ty}) scale(${ps}) translate(${-tx} ${-ty})`);

  wipe(els.wnerWipe, v.layers.wner, sineInOut(progress(T.wner, t)));
  wipe(els.wayWipe, v.layers.way, sineInOut(progress(T.way, t)));
  if (els.sm) els.sm.setAttribute("opacity", easeOut(progress(T.sm, t)));

  const fp = progress(T.fly, t);
  const s = easeInOut(fp) * v.ftotal;
  const pt = pointAt(v, s);
  const grow = 0.35 + 0.65 * easeOut(clamp(fp / 0.3));
  const { cx, cy } = v.plane;
  els.plane.setAttribute("opacity", t < T.fly[0] ? 0 : clamp(fp / 0.08));
  els.plane.setAttribute(
    "transform",
    `translate(${pt.x} ${pt.y}) rotate(${pt.r}) scale(${grow}) translate(${-cx} ${-cy})`
  );

  const revealed = (Math.min(s, v.trailLen) / v.trailLen) * v.mask.len;
  els.mask.setAttribute("stroke-dashoffset", v.mask.len - revealed);

  els.arest.setAttribute("opacity", easeOut(clamp((s - v.aStart) / (v.ftotal - v.aStart))));
}

/*
 * Hover flourish (~1.9s): the whole logo stays visible. The plane lifts off
 * from its spot and fades, then reappears at the pin ("runway"), takes off
 * along the full flight trail and climbs the "A" back to its place.
 */
export const FLOURISH = { liftEnd: 300, duration: 1900, lift: 30 };
// Hovers are ignored for this long after any animation ends, so passing
// the mouse over the logo repeatedly doesn't keep retriggering it.
export const HOVER_COOLDOWN = 2000;

function flourishPlane(v, els, t) {
  const { cx, cy, heading } = v.plane;
  const F = FLOURISH;
  if (t < F.liftEnd) {
    const p = t / F.liftEnd;
    const d = p * p * F.lift;
    const h = (heading * Math.PI) / 180;
    els.plane.setAttribute("opacity", 1 - p);
    els.plane.setAttribute("transform", `translate(${Math.cos(h) * d} ${Math.sin(h) * d})`);
    return;
  }
  const q = clamp((t - F.liftEnd) / (F.duration - F.liftEnd));
  const pt = pointAt(v, easeInOut(q) * v.ftotal);
  const grow = 0.35 + 0.65 * easeOut(clamp(q / 0.3));
  els.plane.setAttribute("opacity", clamp(q / 0.08));
  els.plane.setAttribute(
    "transform",
    `translate(${pt.x} ${pt.y}) rotate(${pt.r}) scale(${grow}) translate(${-cx} ${-cy})`
  );
}

export function createLogoPlayer(svg, tagline, T = TIMELINE) {
  const groups = [...svg.querySelectorAll("[data-variant]")].map((g) => ({
    v: prepare(DATA[g.getAttribute("data-variant")]),
    els: {
      pin: g.querySelector(".oa-la-pin"),
      plane: g.querySelector(".oa-la-plane"),
      mask: g.querySelector(".oa-la-mask"),
      arest: g.querySelector(".oa-la-arest"),
      sm: g.querySelector(".oa-la-sm"),
      wnerWipe: g.querySelector(".oa-la-wipe-wner"),
      wayWipe: g.querySelector(".oa-la-wipe-way"),
    },
  }));
  let raf = 0;
  let playing = false;
  let endedAt = -Infinity;

  const render = (t) => {
    for (const { v, els } of groups) frame(T, v, els, t);
    if (tagline) tagline.style.opacity = easeOut(progress(T.tag, t));
  };

  // Show the first frame (before anything appears) so nothing flashes.
  const prime = () => {
    render(0);
    svg.setAttribute("data-state", "anim");
  };

  const finish = () => {
    cancelAnimationFrame(raf);
    if (playing) endedAt = performance.now();
    raf = 0;
    playing = false;
    svg.setAttribute("data-state", "done");
    if (tagline) tagline.style.opacity = "";
  };

  const run = (duration, draw) => {
    let t0 = 0;
    // The clock starts on the first painted frame, so a load in a background
    // tab still shows the full animation when the visitor switches to it.
    const step = (now) => {
      if (!t0) t0 = now;
      const t = now - t0;
      if (t >= duration) {
        draw(duration);
        finish();
        return;
      }
      draw(t);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };

  // Full intro sequence.
  const play = () => {
    if (playing) return false;
    playing = true;
    prime();
    run(T.duration, render);
    return true;
  };

  // Short hover flourish; ignored while playing or during the cooldown.
  const flourish = () => {
    if (playing || performance.now() - endedAt < HOVER_COOLDOWN) return false;
    playing = true;
    render(T.duration);
    if (tagline) tagline.style.opacity = "";
    const draw = (t) => {
      for (const { v, els } of groups) flourishPlane(v, els, t);
    };
    draw(0);
    svg.setAttribute("data-state", "anim");
    run(FLOURISH.duration, draw);
    return true;
  };

  return { play, flourish, prime, finish, isPlaying: () => playing };
}

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  !!window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Resolve once every layer image is decoded (or after a timeout), so the
// animation never starts with missing pieces.
const decoded = new Map();
export function whenImagesReady(urls, timeout = 2500) {
  const all = Promise.all(
    urls.map((u) => {
      if (!decoded.has(u)) {
        const img = new Image();
        img.src = u;
        decoded.set(u, (img.decode ? img.decode() : Promise.resolve()).then(() => true, () => false));
      }
      return decoded.get(u);
    })
  ).then((r) => r.every(Boolean));
  return Promise.race([all, new Promise((res) => setTimeout(() => res(false), timeout))]);
}
