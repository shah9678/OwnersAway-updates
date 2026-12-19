// Preview-only CSP additions for Google Tag Assistant.
//
// Production keeps the strict policy in public/_headers untouched. After
// `vite build`, this script runs on dist/_headers and, only when Netlify
// reports a preview build (CONTEXT=deploy-preview or branch-deploy), appends
// the hosts Tag Assistant's preview mode needs, exactly as listed in Google's
// CSP guide (https://developers.google.com/tag-platform/security/guides/csp,
// "Preview Mode"). It adds no unsafe-eval, no wildcards, no Netlify hosts, and
// leaves every other directive alone. With any other context (production,
// unset, local) it does nothing.
import { readFileSync, writeFileSync, existsSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const PREVIEW_CONTEXTS = ["deploy-preview", "branch-deploy"];

export const PREVIEW_ADDITIONS = {
  "script-src": ["https://tagmanager.google.com"],
  "style-src": ["https://www.googletagmanager.com", "https://tagmanager.google.com", "https://fonts.googleapis.com"],
  "img-src": ["https://ssl.gstatic.com", "https://www.gstatic.com"],
  "font-src": ["https://fonts.gstatic.com", "data:"],
};

const CSP_LINE = /^(\s*Content-Security-Policy:\s*)(.*)$/m;

// Returns the headers text with the preview hosts merged into the matching
// directives (idempotent). Throws if there is not exactly one CSP line, so a
// changed headers file can never be silently half-handled.
export function addPreviewHosts(headersText) {
  const matches = headersText.match(new RegExp(CSP_LINE.source, "gm")) || [];
  if (matches.length !== 1) {
    throw new Error(`Expected exactly one Content-Security-Policy line, found ${matches.length}`);
  }
  return headersText.replace(CSP_LINE, (_, prefix, policy) => {
    const directives = policy
      .split(";")
      .map((d) => d.trim())
      .filter(Boolean)
      .map((directive) => {
        const [name, ...values] = directive.split(/\s+/);
        const extra = PREVIEW_ADDITIONS[name];
        if (!extra) return directive;
        const merged = [...values];
        for (const value of extra) if (!merged.includes(value)) merged.push(value);
        return [name, ...merged].join(" ");
      });
    return prefix + directives.join("; ");
  });
}

export function headersForContext(headersText, context) {
  return PREVIEW_CONTEXTS.includes(context) ? addPreviewHosts(headersText) : headersText;
}

function main() {
  const context = process.env.CONTEXT;
  if (!PREVIEW_CONTEXTS.includes(context)) {
    console.log(`preview-headers: CONTEXT=${context || "(unset)"}, production CSP left unchanged.`);
    return;
  }
  const file = process.argv[2] || "dist/_headers";
  if (!existsSync(file)) {
    console.warn(`preview-headers: ${file} not found, nothing to do.`);
    return;
  }
  writeFileSync(file, headersForContext(readFileSync(file, "utf8"), context));
  console.log(`preview-headers: added Tag Assistant hosts to ${file} for ${context}.`);
}

function isMain() {
  try {
    return !!process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMain()) main();
