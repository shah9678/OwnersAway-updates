import { INQUIRY_EMAIL, LEGAL_VERSION } from "../data";
import useDocumentHead from "../lib/useDocumentHead";

export default function Accessibility() {
  useDocumentHead({
    title: "Accessibility Statement | OwnerAway USA",
    description:
      "OwnerAway is committed to making ownerawayusa.com accessible to everyone. Learn about our accessibility efforts and how to request help or report a barrier.",
    canonical: "https://ownerawayusa.com/accessibility",
    ogTitle: "Accessibility Statement | OwnerAway USA",
    ogDescription:
      "OwnerAway is committed to making ownerawayusa.com accessible to everyone. Learn about our accessibility efforts and how to request help or report a barrier.",
  });

  return (
    <div className="oa-legal">
      <div className="oa-container">
        <h1>Accessibility Statement</h1>
        <p className="oa-legal-date">Last updated: {LEGAL_VERSION.label}</p>

        <h2>1. Our Commitment</h2>
        <p>OwnerAway wants everyone, including people with disabilities, to be able to learn about
          our services and request coverage. We aim to meet the Web Content Accessibility Guidelines
          (WCAG) 2.1 at Level AA for ownerawayusa.com.</p>

        <h2>2. What We Have Done</h2>
        <p>Measures we have taken include:</p>
        <ul>
          <li>Text and interface colors chosen to meet WCAG AA contrast in both light and dark
            mode.</li>
          <li>Support for keyboard navigation, with visible focus indicators and a skip link to the
            main content.</li>
          <li>Labels for every form field, error messages that are announced to screen readers, and
            automatic focus on the first field that needs attention.</li>
          <li>Text alternatives for meaningful images, and decorative images hidden from assistive
            technology.</li>
          <li>Layouts that adapt to phones, tablets, and desktop screens and to browser zoom.</li>
          <li>Reduced animation for visitors who turn on &ldquo;reduce motion&rdquo; in their
            device settings.</li>
          <li>Tap targets sized for touch screens, and light or dark mode that follows your device
            setting.</li>
        </ul>

        <h2>3. Known Limitations</h2>
        <p>Some content, such as the hero photograph, contains decorative text that is not
          available to screen readers; the same information is provided elsewhere on the page.
          Third-party sites we link to, such as social media platforms, are outside our control.
          We review the website periodically and work to fix issues we find.</p>

        <h2>4. Need Help or Found a Barrier?</h2>
        <p>If you have trouble using any part of this website, or need information in a different
          format, please email <a href={`mailto:${INQUIRY_EMAIL}`}>{INQUIRY_EMAIL}</a> with the
          subject line &ldquo;Accessibility.&rdquo; Tell us the page, what you were trying to do,
          and the best way to reach you. We will make a good-faith effort to respond within five
          business days and, where we can, to provide the information or service another way,
          including by phone or email, while we work on a fix.</p>

        <h2>5. Contact</h2>
        <p>OwnerAway<br />
          Email: <a href={`mailto:${INQUIRY_EMAIL}`}>{INQUIRY_EMAIL}</a><br />
          Website: ownerawayusa.com</p>
        <p>See also our <a href="/terms">Terms of Service</a> and{" "}
          <a href="/privacy">Privacy Policy</a>.</p>
      </div>
    </div>
  );
}
