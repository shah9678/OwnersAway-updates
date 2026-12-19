import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import {
  BUSINESS_TYPES,
  REVENUE_RANGES,
  INQUIRY_EMAIL,
  WEB3FORMS_ACCESS_KEY,
  CTA_LABEL,
  APPLY,
  LEGAL_VERSION,
  PRIVACY_VERSION,
  SMS_CONSENT_TEXT,
} from "../data";
import { trackLead } from "../lib/analytics";

// [code, name] sorted by name. Visitors see the full name; the two-letter
// code is what's submitted. D.C. sits in alphabetical order after Delaware.
const US_STATES = [
  ["AL", "Alabama"], ["AK", "Alaska"], ["AZ", "Arizona"], ["AR", "Arkansas"],
  ["CA", "California"], ["CO", "Colorado"], ["CT", "Connecticut"], ["DE", "Delaware"],
  ["DC", "District of Columbia"], ["FL", "Florida"], ["GA", "Georgia"], ["HI", "Hawaii"],
  ["ID", "Idaho"], ["IL", "Illinois"], ["IN", "Indiana"], ["IA", "Iowa"],
  ["KS", "Kansas"], ["KY", "Kentucky"], ["LA", "Louisiana"], ["ME", "Maine"],
  ["MD", "Maryland"], ["MA", "Massachusetts"], ["MI", "Michigan"], ["MN", "Minnesota"],
  ["MS", "Mississippi"], ["MO", "Missouri"], ["MT", "Montana"], ["NE", "Nebraska"],
  ["NV", "Nevada"], ["NH", "New Hampshire"], ["NJ", "New Jersey"], ["NM", "New Mexico"],
  ["NY", "New York"], ["NC", "North Carolina"], ["ND", "North Dakota"], ["OH", "Ohio"],
  ["OK", "Oklahoma"], ["OR", "Oregon"], ["PA", "Pennsylvania"], ["RI", "Rhode Island"],
  ["SC", "South Carolina"], ["SD", "South Dakota"], ["TN", "Tennessee"], ["TX", "Texas"],
  ["UT", "Utah"], ["VT", "Vermont"], ["VA", "Virginia"], ["WA", "Washington"],
  ["WV", "West Virginia"], ["WI", "Wisconsin"], ["WY", "Wyoming"],
].map(([value, label]) => ({ value, label }));

const PHONE_ALLOWED = /^[\d\s()+.-]+$/;

// Returns the 10-digit U.S. number (dropping a leading country code 1), or null if invalid
const parsePhone = (raw) => {
  if (!PHONE_ALLOWED.test(raw.trim())) return null;
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return digits;
  if (digits.length === 11 && digits.startsWith("1")) return digits.slice(1);
  return null;
};

const formatPhone = (d) => `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;

// Common misspellings of popular email domains -> the intended domain.
const EMAIL_DOMAIN_TYPOS = {
  "gmial.com": "gmail.com", "gmai.com": "gmail.com", "gmal.com": "gmail.com",
  "gmail.co": "gmail.com", "gmail.con": "gmail.com", "gmail.cm": "gmail.com",
  "gamil.com": "gmail.com", "gnail.com": "gmail.com", "gmaill.com": "gmail.com",
  "yaho.com": "yahoo.com", "yahooo.com": "yahoo.com", "yahoo.co": "yahoo.com", "yahoo.con": "yahoo.com",
  "hotmial.com": "hotmail.com", "hotmai.com": "hotmail.com", "hotmail.co": "hotmail.com", "hotmail.con": "hotmail.com",
  "outlok.com": "outlook.com", "outllok.com": "outlook.com", "outlook.co": "outlook.com", "outlook.con": "outlook.com",
  "iclod.com": "icloud.com", "icoud.com": "icloud.com", "icloud.co": "icloud.com", "icloud.con": "icloud.com",
};

const EMAIL_INVALID = "Must be a valid email.";

// Structural check: one "@", a valid name part, and a domain made of
// letters/digits/hyphens ending in a 2+ letter extension. Accepts any real
// extension (.co, .io, .co.uk, .agency); rejects "a,b@x.com",
// "john..smith@x.com", "name@x", "name@x.c", "name@-site.com".
const isValidEmail = (email) => {
  if (!email || email.length > 254 || /\s/.test(email)) return false;
  const at = email.split("@");
  if (at.length !== 2) return false;
  const [local, domain] = at;
  if (!local || local.length > 64 || !domain) return false;
  if (!/^[A-Za-z0-9!#$%&'*+/=?^_`{|}~.-]+$/.test(local)) return false;
  if (local.startsWith(".") || local.endsWith(".") || local.includes("..")) return false;
  const labels = domain.toLowerCase().split(".");
  if (labels.length < 2) return false;
  if (labels.some((l) => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(l))) return false;
  return /^[a-z]{2,24}$/.test(labels[labels.length - 1]);
};

// Returns an error message, or "" if the email is valid.
const emailError = (raw) => {
  const email = raw.trim();
  if (!email) return "Please enter your email.";
  return isValidEmail(email) ? "" : EMAIL_INVALID;
};

// Non-blocking hint for likely typos of popular providers (gmial.com ->
// gmail.com). Returns the suggested address or "".
const emailSuggestion = (raw) => {
  const email = raw.trim();
  if (!isValidEmail(email)) return "";
  const [local, domain] = email.split("@");
  const fix = EMAIL_DOMAIN_TYPOS[domain.toLowerCase()];
  return fix ? `${local}@${fix}` : "";
};

const PHONE_ERROR = "Enter a 10-digit U.S. phone number, e.g. (555) 123-4567.";

// Max characters per free-text field (keeps submissions reasonable and
// limits abuse; the browser stops typing at the limit).
const LIMITS = { fullName: 100, businessName: 120, businessTypeOther: 80, email: 254, city: 80, concern: 1000 };

// The business-type option that reveals a free-text field.
const OTHER_TYPE = "Other";

// Submissions faster than this after the form appears are treated as bots.
const MIN_FILL_MS = 3000;

const FIELD_ORDER = [
  "fullName", "businessName", "email", "phone", "city", "state",
  "businessType", "businessTypeOther", "revenue", "concern", "termsAccepted",
];

export default function ApplyForm() {
  const empty = {
    fullName: "",
    businessName: "",
    businessType: "",
    businessTypeOther: "",
    city: "",
    state: "",
    email: "",
    phone: "",
    revenue: "",
    concern: "",
    termsAccepted: false,
    smsOptIn: false,
  };

  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [botcheck, setBotcheck] = useState(false);
  // When the form appeared; real people can't complete it in under 3s.
  const [shownAt] = useState(() => Date.now());

  const update = (name, v) => {
    // Switching away from "Other" discards the typed type and its error.
    const clearOther = name === "businessType" && v !== OTHER_TYPE;
    setValues((s) => ({ ...s, [name]: v, ...(clearOther ? { businessTypeOther: "" } : {}) }));
    if (errors[name] || (clearOther && errors.businessTypeOther)) {
      setErrors((e) => ({ ...e, [name]: undefined, ...(clearOther ? { businessTypeOther: undefined } : {}) }));
    }
    if (formError) setFormError("");
  };

  const validate = () => {
    const e = {};

    if (!values.fullName.trim()) {
      e.fullName = "Please enter your name.";
    }

    if (!values.businessName.trim()) {
      e.businessName = "Please enter your business name.";
    }

    if (!values.businessType) {
      e.businessType = "Please select a business type.";
    } else if (values.businessType === OTHER_TYPE && !values.businessTypeOther.trim()) {
      e.businessTypeOther = "Please tell us your type of business.";
    }

    if (!values.revenue) {
      e.revenue = "Please select an estimated weekly revenue range.";
    }

    if (!values.city.trim()) {
      e.city = "Please enter your city.";
    }

    if (!values.state) {
      e.state = "Please select your state.";
    }

    const emailMsg = emailError(values.email);
    if (emailMsg) e.email = emailMsg;
    if (!values.phone.trim()) {
      e.phone = "Please enter your phone number.";
    } else if (!parsePhone(values.phone)) {
      e.phone = PHONE_ERROR;
    }

    if (!values.termsAccepted) {
      e.termsAccepted =
        "Please agree to the Terms of Service and acknowledge the Privacy Policy to continue.";
    }

    return e;
  };

  // Check the email as soon as the visitor leaves the field; tidy stray
  // spaces at either end so a pasted address isn't rejected for them.
  const onEmailBlur = () => {
    const trimmed = values.email.trim();
    if (!trimmed) return;
    if (trimmed !== values.email) update("email", trimmed);
    const msg = emailError(trimmed);
    if (msg) setErrors((e) => ({ ...e, email: msg }));
  };

  const emailHint = errors.email ? "" : emailSuggestion(values.email);

  const onPhoneBlur = () => {
    if (!values.phone.trim()) return;
    const digits = parsePhone(values.phone);
    if (digits) {
      update("phone", formatPhone(digits));
    } else {
      setErrors((e) => ({ ...e, phone: PHONE_ERROR }));
    }
  };

  const mailtoFallback = (phone, clean) => {
    const lines = [
      `Full name: ${clean.fullName}`,
      `Business name: ${clean.businessName}`,
      `Business type: ${clean.businessType}`,
      `City: ${clean.city || "—"}`,
      `State: ${values.state || "—"}`,
      `Email: ${clean.email}`,
      `Phone: ${phone || "—"}`,
      `Estimated weekly revenue: ${values.revenue || "—"}`,
      `Biggest concern: ${clean.concern || "—"}`,
      `Text messages: ${values.smsOptIn ? `Yes, agreed to: "${SMS_CONSENT_TEXT}"` : "No"}`,
    ].join("\n");
    const subject = `Pilot coverage request — ${clean.businessName}`;
    window.location.href = `mailto:${INQUIRY_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines)}`;
  };

  const submit = async () => {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      // Bring the first problem into view so mobile users aren't left
      // wondering why nothing happened. Order matches the on-screen layout.
      const first = FIELD_ORDER.find((k) => e[k]);
      requestAnimationFrame(() => {
        const el = document.getElementById(first);
        if (!el) return;
        el.scrollIntoView({ block: "center", behavior: "smooth" });
        el.focus({ preventScroll: true });
      });
      return;
    }
    const phoneDigits = parsePhone(values.phone);
    const phone = formatPhone(phoneDigits);
    if (phone !== values.phone) update("phone", phone);

    // Likely bot: show the normal thank-you screen but send nothing, so the
    // bot gets no signal that it was filtered out.
    if (botcheck || Date.now() - shownAt < MIN_FILL_MS) {
      setSubmitted(true);
      return;
    }

    // Trimmed copies of free-text fields, and "Other: <typed type>" so the
    // submission shows what the visitor actually entered.
    const clean = {
      fullName: values.fullName.trim(),
      businessName: values.businessName.trim(),
      email: values.email.trim(),
      city: values.city.trim(),
      concern: values.concern.trim(),
      businessType: values.businessType === OTHER_TYPE
        ? `${OTHER_TYPE}: ${values.businessTypeOther.trim()}`
        : values.businessType,
      businessTypeOther: values.businessType === OTHER_TYPE ? values.businessTypeOther.trim() : "",
    };

    setSending(true);
    setFormError("");
    try {
      if (WEB3FORMS_ACCESS_KEY) {
        const res = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            access_key: WEB3FORMS_ACCESS_KEY,
            botcheck: false,
            subject: `Pilot coverage request — ${clean.businessName}`,
            from_name: "OwnerAway Website",
            ...values,
            ...clean,
            phone,
            termsAccepted: values.termsAccepted ? "Yes" : "No",
            // Proof of consent: what they agreed to, verbatim, and when.
            smsOptIn: values.smsOptIn ? "Yes" : "No",
            smsConsentText: values.smsOptIn ? SMS_CONSENT_TEXT : "",
            smsConsentPhone: values.smsOptIn ? phone : "",
            termsVersion: LEGAL_VERSION.iso,
            privacyVersion: PRIVACY_VERSION.iso,
            acceptedAt: new Date().toISOString(),
          }),
        });
        const data = await res.json();
        // Both the HTTP status and Web3Forms' own flag must say success.
        if (!res.ok || !data.success) throw new Error(data.message || "Submission failed");
        trackLead();
      } else {
        mailtoFallback(phone, clean);
      }
      setSubmitted(true);
    } catch (err) {
      setFormError(
        "Sorry, something went wrong sending your request. Please email us directly at " +
          INQUIRY_EMAIL +
          ".",
      );
    } finally {
      setSending(false);
    }
  };

  if (submitted) {
    return (
      <div
        className="oa-form-card oa-form-success"
        role="status"
        aria-live="polite"
      >
        <CheckCircle2 size={44} aria-hidden="true" />
        <h3>Request received</h3>
        <p>
          Thanks, {values.fullName.trim().split(/\s+/)[0]}. A member of our team aims to
          reach out within one business day to talk through your pilot coverage.
        </p>
      </div>
    );
  }

  const field = (name, label, type, opts = {}) => {
    const errId = `${name}-err`;
    const invalid = !!errors[name];
    return (
      <div className={`oa-field ${opts.full ? "oa-full" : ""}`}>
        <label htmlFor={name}>
          {label}
          {opts.required && (
            <span className="oa-req" aria-hidden="true">
              {" "}
              *
            </span>
          )}
        </label>
        {type === "select" ? (
          <select
            id={name}
            value={values[name]}
            required={opts.required}
            autoComplete={opts.auto}
            aria-required={opts.required}
            aria-invalid={invalid}
            aria-describedby={invalid ? errId : undefined}
            onChange={(ev) => update(name, ev.target.value)}
          >
            <option value="">{opts.placeholder || "Select…"}</option>
            {opts.options.map((o) => {
              const { value, label } = typeof o === "string" ? { value: o, label: o } : o;
              return (
                <option key={value} value={value}>
                  {label}
                </option>
              );
            })}
          </select>
        ) : type === "textarea" ? (
          <>
            <textarea
              id={name}
              value={values[name]}
              rows={4}
              maxLength={opts.maxLength}
              aria-invalid={invalid}
              aria-describedby={opts.maxLength ? `${name}-count` : undefined}
              onChange={(ev) => update(name, ev.target.value)}
            />
            {opts.maxLength && (
              <span id={`${name}-count`} className="oa-field-count">
                {values[name].length} / {opts.maxLength}
              </span>
            )}
          </>
        ) : (
          <input
            id={name}
            type={type}
            value={values[name]}
            autoComplete={opts.auto}
            maxLength={opts.maxLength}
            placeholder={opts.placeholder}
            inputMode={opts.inputMode}
            aria-required={opts.required}
            aria-invalid={invalid}
            aria-describedby={invalid ? errId : undefined}
            onChange={(ev) => update(name, ev.target.value)}
            onBlur={opts.onBlur}
            onKeyDown={(ev) => ev.key === "Enter" && submit()}
          />
        )}
        {invalid && (
          <span id={errId} className="oa-err" role="alert">
            <AlertCircle size={13} aria-hidden="true" /> {errors[name]}
          </span>
        )}
        {name === "email" && emailHint && (
          <span className="oa-field-hint" role="status">
            Did you mean{" "}
            <button type="button" onClick={() => update("email", emailHint)}>
              {emailHint}
            </button>
            ?
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="oa-form-card" aria-describedby="form-help">
      <p id="form-help" className="oa-sr-only">
        Fields marked with an asterisk are required.
      </p>
      <div className="oa-form-grid">
        {field("fullName", "Full name", "text", {
          required: true,
          auto: "name",
          maxLength: LIMITS.fullName,
        })}
        {field("businessName", "Business name", "text", {
          required: true,
          auto: "organization",
          maxLength: LIMITS.businessName,
        })}
        {field("email", "Email", "email", {
          required: true,
          auto: "email",
          maxLength: LIMITS.email,
          inputMode: "email",
          onBlur: onEmailBlur,
        })}
        {field("phone", "Phone", "tel", {
          required: true,
          auto: "tel",
          maxLength: 20,
          placeholder: "(555) 123-4567",
          inputMode: "tel",
          onBlur: onPhoneBlur,
        })}
        {field("city", "City", "text", {
          required: true,
          auto: "address-level2",
          maxLength: LIMITS.city,
        })}
        {field("state", "State", "select", {
          required: true,
          auto: "address-level1",
          options: US_STATES,
          placeholder: "Select state…",
        })}
        {field("businessType", "Business type", "select", {
          required: true,
          options: BUSINESS_TYPES,
          full: true,
        })}
        {values.businessType === OTHER_TYPE &&
          field("businessTypeOther", "Your type of business", "text", {
            required: true,
            full: true,
            maxLength: LIMITS.businessTypeOther,
            placeholder: "e.g. Trampoline park, bowling alley",
          })}
        {field("revenue", "Estimated weekly revenue range", "select", {
          required: true,
          options: REVENUE_RANGES,
          full: true,
        })}
        {field(
          "concern",
          "What is your biggest concern when stepping away from your business?",
          "textarea",
          { full: true, maxLength: LIMITS.concern },
        )}
      </div>
      {/* Spam honeypot: invisible to people and assistive tech, but bots
          that fill every field will tick it. Web3Forms also rejects any
          submission where "botcheck" is set. */}
      <div className="oa-hp" aria-hidden="true">
        <label htmlFor="botcheck">Leave this box unchecked</label>
        <input
          id="botcheck"
          type="checkbox"
          name="botcheck"
          tabIndex={-1}
          autoComplete="off"
          checked={botcheck}
          onChange={(ev) => setBotcheck(ev.target.checked)}
        />
      </div>
      {formError && (
        <p className="oa-form-error" role="alert">
          {formError}
        </p>
      )}
      <div className="oa-consent">
        <label>
          <input
            id="termsAccepted"
            type="checkbox"
            checked={values.termsAccepted}
            aria-invalid={!!errors.termsAccepted}
            aria-describedby={errors.termsAccepted ? "termsAccepted-err" : undefined}
            onChange={(ev) => update("termsAccepted", ev.target.checked)}
          />
          <span>
            I agree to the{" "}
            <a href="/terms" target="_blank" rel="noopener noreferrer">
              Terms of Service
            </a>
            , acknowledge the{" "}
            <a href="/privacy" target="_blank" rel="noopener noreferrer">
              Privacy Policy
            </a>
            , and agree that OwnerAway may contact me by email or phone call about my request.
          </span>
        </label>

        {errors.termsAccepted && (
          <span id="termsAccepted-err" className="oa-err" role="alert">
            <AlertCircle size={13} aria-hidden="true" /> {errors.termsAccepted}
          </span>
        )}

        {/* Optional and unchecked by default: SMS consent must be separate
            from the Terms and never a condition of service (TCPA / carrier rules). */}
        <label className="oa-consent-sms">
          <input
            id="smsOptIn"
            type="checkbox"
            checked={values.smsOptIn}
            onChange={(ev) => update("smsOptIn", ev.target.checked)}
          />
          <span>
            <strong>Optional:</strong> {SMS_CONSENT_TEXT}{" "}
            <a href="/privacy#texts" target="_blank" rel="noopener noreferrer">
              SMS details
            </a>
            .
          </span>
        </label>
      </div>
      <button
        type="button"
        className="oa-btn oa-btn-gold oa-btn-block"
        onClick={submit}
        disabled={sending}
      >
        {sending ? (
          <>
            <Loader2
              size={18}
              aria-hidden="true"
              style={{ animation: "spin 1s linear infinite" }}
            />{" "}
            Sending…
          </>
        ) : (
          CTA_LABEL
        )}
      </button>
      <p className="oa-form-reassure">{APPLY.reassurance}</p>
    </div>
  );
}
