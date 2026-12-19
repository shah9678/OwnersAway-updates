// Thin bridge to the consent-gated tracker in public/js/analytics.js.
// Sends nothing unless the visitor accepted analytics, and never throws.

// For code that navigates with window.location: while the visitor has not yet
// chosen, appends the recognized campaign tags (kept in memory only) to the
// path of one of our own pages so they survive the full page load. Returns the
// path unchanged otherwise.
export function carryCampaign(path) {
  try {
    return window.OwnerAwayAnalytics?.carryCampaign(path) || path;
  } catch {
    return path;
  }
}

// Call only after the form service confirms the submission was accepted.
// Takes no arguments on purpose: nothing the visitor typed can reach analytics.
export function trackLead() {
  try {
    window.OwnerAwayAnalytics?.trackLead();
  } catch {
    /* analytics must never affect the form */
  }
}
