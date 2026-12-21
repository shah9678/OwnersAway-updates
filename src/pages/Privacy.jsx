import { INQUIRY_EMAIL, PRIVACY_VERSION } from "../data";
import useDocumentHead from "../lib/useDocumentHead";

export default function Privacy() {
  useDocumentHead({
    title: "Privacy Policy | OwnerAway USA",
    description:
      "Read the OwnerAway Privacy Policy to learn how information submitted through our website and services is collected, used, and protected.",

    canonical: "https://ownerawayusa.com/privacy",

    ogTitle: "Privacy Policy | OwnerAway USA",

    ogDescription:
      "Read the OwnerAway Privacy Policy to learn how information submitted through our website and services is collected, used, and protected.",
  });

  return (
    <div className="oa-legal">
      <div className="oa-container">
        <h1>Privacy Policy</h1>
        <p className="oa-legal-date">Last updated: {PRIVACY_VERSION.label}</p>

        <h2>1. Who We Are</h2>
        <p>
          OwnerAway ("OwnerAway," "we," "us," or "our") provides temporary
          operational coverage services for owner-dependent businesses. This
          Privacy Policy explains how we collect, use, disclose, and protect
          information when you visit ownerawayusa.com, submit an inquiry or
          application, communicate with us, or otherwise interact with our
          website and services.
        </p>

        <h2>2. Information We Collect</h2>
        <p>
          <strong>Information you provide to us.</strong> When you submit an
          inquiry, application, contact form, or other communication, we may
          collect your name, business name, business type or industry, city and
          state, email address, phone number, estimated weekly revenue range,
          operational needs or concerns, and information you voluntarily provide
          in message fields or communications.
        </p>
        <p>
          <strong>Operator and applicant information.</strong> If you apply to
          become an OwnerAway relief manager or operator, we may collect contact
          information, resume and employment history, professional experience,
          certifications or qualifications, geographic location, travel
          availability, references, assignment availability, and other
          information you voluntarily provide during screening. If background
          screening is used, separate notices and authorizations may be provided
          as required by law.
        </p>
        <p>
          <strong>Information collected automatically.</strong> Our website
          hosting and technical service providers may process information such
          as IP address, browser type, device type, operating system, referring
          page, pages viewed, timestamps, and technical logs. We do not use
          advertising cookies or cross-site tracking technologies on our
          website. In our Google Analytics settings we have disabled advertising
          features, remarketing, advertising personalization, and Google
          Signals. We measure website use only if you choose to allow it, as
          described under &ldquo;Analytics and cookies&rdquo; below.
        </p>
        <p>
          <strong>Browser storage.</strong> The website stores a small amount of
          information in your browser. In your browser&rsquo;s local storage it
          keeps two functional preferences: <code>oa-theme</code>, which
          remembers whether you chose light or dark mode, and{" "}
          <code>oa-consent</code>, which remembers your analytics choice and the
          date you made it. We treat an analytics choice as valid for up to 365
          days, after which we ask again. An expired preference may remain in
          your browser storage until it is replaced or you clear it, but we do
          not use it. In your browser&rsquo;s session storage it
          keeps one functional entry, <code>oa-logo-intro</code>, which
          remembers for the current browser tab session that the logo animation
          has already played so it does not repeat as you move between pages.
          That entry is a functional browser-session preference, not analytics
          or advertising, and it is cleared when you close the tab. None of
          these is sent to us, and you can clear them at any time through your
          browser settings (clearing <code>oa-consent</code> means we will ask
          for your choice again). The website&rsquo;s fonts are hosted on our
          own site, so loading a page does not send your information to a font
          provider.
        </p>
        <p id="analytics">
          <strong>Analytics and cookies.</strong> When you first visit our
          website, we ask whether you accept analytics. Our digital business
          card page (ownerawayusa.com/card/) does not automatically display a
          consent banner. On that page, analytics is enabled only if a valid
          acceptance preference already exists in the same browser (for example,
          from accepting analytics on our website within the last 365 days) or
          if you explicitly accept through &ldquo;Privacy Choices&rdquo; on that
          page. Until analytics is enabled in one of these ways, no analytics
          service is loaded and no information about your visit is sent to
          Google. While a Global Privacy Control (GPC) signal that our website
          detects is active, analytics stays off on every page, including the
          card, and cannot be turned on; see section 11. If you accept, we use
          Google Tag Manager and Google Analytics
          4, services provided by Google LLC, to understand how the website is
          used and which campaigns (for example, a QR code, flyer, or social
          media post) bring visitors. Google Analytics sets first-party cookies
          (<code>_ga</code> and <code>_ga_KKH9J3T42S</code>) on your browser and
          receives the pages you view, approximate location, device and browser
          details, the website or campaign that referred you, and counts of when
          you select our Request Coverage, email, telephone, or social media
          links or successfully submit a request. External referring websites
          are reduced to their origin (the domain name) before they are sent,
          while pages on our own website are reported by a sanitized page path
          (for example, /privacy), which may be retained. Only campaign labels
          we assign and recognize (such as the <code>utm_source</code> on a QR
          code or flyer) are kept from a web address; anything else in a web
          address is discarded.{" "}
          <strong>
            We do not send your name, email address, telephone number, the
            contents of any form, or the destination of the links you select to
            Google Analytics.
          </strong>{" "}
          We do not use analytics data to advertise to you. We have set Google
          Analytics to retain user-level and event-level data for 14 months;
          that retention setting applies to the data subject to it, and
          aggregated statistical reports may be retained longer.
        </p>
        <p>
          <strong>Your analytics choice.</strong> You may decline analytics, and
          the website works the same either way. You can change your choice at
          any time using the{" "}
          <button
            type="button"
            className="oa-privacy-choices"
            data-oa-privacy-choices
          >
            Privacy Choices
          </button>{" "}
          control here or in the footer of every page (while a Global Privacy
          Control signal is active, it explains that analytics is off instead).
          If you turn analytics
          off, we stop measuring your visits and delete the Google Analytics
          cookies that this website set on your browser. Information Google
          already received is handled under Google&rsquo;s own policies; see{" "}
          <a
            href="https://policies.google.com/technologies/partner-sites"
            target="_blank"
            rel="noopener noreferrer"
          >
            how Google uses information from sites that use its services
          </a>
          .
        </p>
        <p>
          <strong>Payment information.</strong> We do not currently collect
          payment card information directly through ownerawayusa.com. If
          payments are added later, payment information may be processed by a
          third-party payment processor under its own terms and privacy policy.
        </p>

        <h2>3. How We Use Information</h2>
        <p>
          We may use information to respond to inquiries; evaluate whether our
          services are a fit; schedule discovery calls; provide temporary
          operational coverage; match businesses with prospective relief
          managers; evaluate operator candidates; communicate about assignments
          and services; improve our website and operations; maintain security;
          prevent fraud or misuse; keep business and legal records; comply with
          legal obligations; and follow up about services in which you expressed
          interest.
        </p>

        <h2 id="texts">4. Calls, Texts, and Emails</h2>
        <p>
          When you submit a request, you agree that OwnerAway may contact you by
          email or phone call about that request, including to schedule a
          discovery call. These calls are made by members of our team, not by
          automated dialing or prerecorded messages.
        </p>
        <p>
          <strong>Text messages (SMS) are optional.</strong> We text you only if
          you check the separate, optional text-message box on our request form
          (or otherwise give us express written consent). That box is unchecked
          by default, and consent to receive texts is never a condition of
          requesting or receiving our services.
        </p>
        <p>If you opt in:</p>
        <ul>
          <li>
            <strong>What we send:</strong> messages about your request,
            discovery-call scheduling and reminders, and updates during an
            active coverage engagement, such as daily owner updates. We do not
            send promotional or marketing texts unless you separately agree to
            receive them.
          </li>
          <li>
            <strong>How often:</strong> message frequency varies with your
            request and any active engagement.
          </li>
          <li>
            <strong>Cost:</strong> message and data rates may apply, according
            to your mobile plan. OwnerAway does not charge for text messages.
          </li>
          <li>
            <strong>Opting out:</strong> reply <strong>STOP</strong> to any
            message to stop receiving texts. We will send one message confirming
            you have opted out and will not text you again unless you opt back
            in. You can also opt out by emailing{" "}
            <a href={`mailto:${INQUIRY_EMAIL}`}>{INQUIRY_EMAIL}</a>.
          </li>
          <li>
            <strong>Help:</strong> reply <strong>HELP</strong> to any message,
            or email <a href={`mailto:${INQUIRY_EMAIL}`}>{INQUIRY_EMAIL}</a>.
          </li>
          <li>
            <strong>Records:</strong> we keep a record of your opt-in, including
            the phone number, the consent wording you agreed to, and the date
            and time, to show that you consented.
          </li>
          <li>
            <strong>Carriers:</strong> mobile carriers are not liable for
            delayed or undelivered messages.
          </li>
        </ul>
        <p>
          <strong>
            We do not sell, rent, or share your mobile phone number or
            text-message opt-in information with third parties or affiliates for
            their marketing or promotional purposes.
          </strong>{" "}
          Text-messaging opt-in data and consent are never shared with third
          parties, except with service providers that help us send messages on
          our behalf and are bound to use the information only for that purpose,
          or as required by law.
        </p>
        <p>
          If we send you marketing or promotional emails, each will identify
          OwnerAway and include a working way to unsubscribe. You can opt out at
          any time by using that link or emailing{" "}
          <a href={`mailto:${INQUIRY_EMAIL}`}>{INQUIRY_EMAIL}</a>; we will honor
          opt-out requests promptly and within the time required by law. Opting
          out of marketing does not stop messages we need to send about an
          inquiry or engagement you have with us.
        </p>

        <h2>5. How We Share Information</h2>
        <p>
          We do not sell personal information for monetary consideration. We may
          disclose information to service providers that support our operations,
          such as website hosting, email, communications, customer relationship
          management, analytics (Google, only if you accept analytics),
          background screening (if applicable), insurance, accounting, and legal
          providers.
        </p>
        <p>
          <strong>Form processing.</strong> Requests submitted through the
          website&rsquo;s form are transmitted to and delivered by Web3Forms, a
          third-party form-processing service, which forwards the submission to
          our inbox. Web3Forms processes that information under its own terms
          and privacy policy.
        </p>
        <p>
          When reasonably necessary to evaluate or provide an OwnerAway
          engagement, information may be shared between a participating business
          and a prospective or assigned relief manager. We may also disclose
          information when required by law or legal process, to protect rights,
          safety, property, or security, or in connection with a merger,
          acquisition, financing, restructuring, bankruptcy, or sale of all or
          part of the business.
        </p>

        <h2>6. Data Retention</h2>
        <p>
          We retain information for as long as reasonably necessary to respond
          to inquiries, evaluate potential engagements, provide services,
          maintain business records, resolve disputes, enforce agreements, and
          meet legal, accounting, insurance, or regulatory requirements. We may
          delete or anonymize information when it is no longer reasonably
          needed.
        </p>

        <h2>7. Security</h2>
        <p>
          We use reasonable administrative, technical, and organizational
          safeguards designed to protect information under our control. However,
          no website, electronic transmission, storage system, or security
          measure can be guaranteed to be completely secure.
        </p>

        <h2>8. Your Privacy Choices and Requests</h2>
        <p>
          You may contact us to request access to personal information we
          maintain about you, correction of inaccurate information, deletion of
          information subject to applicable legal and business retention
          requirements, or information about our privacy practices. We may need
          to verify your identity before completing certain requests.
        </p>
        <p>
          Privacy requests may be submitted to{" "}
          <a href={`mailto:${INQUIRY_EMAIL}`}>{INQUIRY_EMAIL}</a>. You can also
          change your analytics choice at any time; see{" "}
          <a href="#analytics">Analytics and cookies</a> above.
        </p>

        <h2>9. Nevada Privacy Rights</h2>
        <p>
          Nevada residents may have rights under applicable Nevada privacy law.
          Where applicable, a Nevada consumer may submit a verified request
          through our designated request address regarding covered information
          and certain sales of covered information. OwnerAway does not currently
          sell covered information for monetary consideration. Requests may be
          sent to <a href={`mailto:${INQUIRY_EMAIL}`}>{INQUIRY_EMAIL}</a>.
        </p>

        <h2>10. California and Other State Privacy Rights</h2>
        <p>
          Residents of California and other states may have additional privacy
          rights if and when applicable state privacy laws apply to OwnerAway.
          These rights may include access, correction, deletion, portability, or
          opt-out rights, depending on the law and the circumstances. We will
          honor requests where required by applicable law and will update this
          Policy as our legal obligations change.
        </p>

        <h2>11. Do Not Track and Global Privacy Control</h2>
        <p>
          Some browsers send a &ldquo;Do Not Track&rdquo; (DNT) signal. Because
          there is no common industry standard for how websites should respond
          to DNT, our website does not change its behavior in response to it.
          Instead, analytics stays off until you choose to accept it. We do not
          track visitors across other websites, and we do not use advertising
          trackers or cross-site behavioral tracking technologies. We use Google
          Analytics only with your consent to understand how visitors use our
          website. In our Google Analytics settings we have disabled advertising
          features, remarketing, advertising personalization, and Google
          Signals.
        </p>
        <p>
          If your browser exposes a Global Privacy Control (GPC) signal to our
          website, we keep optional analytics off on every page, including the
          digital business card. While the signal is active we do not load
          Google Tag Manager or Google Analytics, we do not send analytics
          events, we ignore any earlier acceptance, we delete the Google
          Analytics cookies this website set, and we do not accept an analytics
          choice. The Privacy Choices control remains available and explains
          that your browser privacy preference is active. If you later turn the
          signal off, we do not restore your earlier acceptance; we ask again
          before analytics can run. We also treat the signal as a request to opt
          out of any sale or sharing of your personal information where
          applicable law requires us to do so. Normal use of the website,
          including the request form, is unaffected.
        </p>
        <p>
          <strong>Limits of this detection.</strong> Our website detects GPC
          only through the browser setting that browsers make available to web
          pages (<code>navigator.globalPrivacyControl</code>), and only when a
          page loads. A browser that sends GPC only as a <code>Sec-GPC</code>{" "}
          request header, without making it available to web pages, may not be
          detected, and a change to your browser setting applies the next time
          you load a page. Our Do Not Track behavior described above is
          unchanged.
        </p>

        <h2>12. Sensitive and Health Information</h2>
        <p>
          OwnerAway does not request medical diagnoses, medical records, or
          detailed health information through its website. If you request
          coverage because of medical leave or a personal emergency, please do
          not submit unnecessary medical or health information. We may ask only
          for information reasonably necessary to understand scheduling and
          operational coverage needs.
        </p>

        <h2>13. Children</h2>
        <p>
          Our website and services are intended for business owners,
          professionals, and adults and are not directed to children under 18.
          We do not knowingly collect personal information from children under
          13. If we become aware that such information was submitted, we will
          take reasonable steps to delete it.
        </p>

        <h2>14. Third-Party Links and Services</h2>
        <p>
          Our website may contain links to or integrate services operated by
          third parties. OwnerAway is not responsible for the privacy, security,
          availability, or content practices of third-party websites or
          services. We encourage you to review the privacy policies of third
          parties you use.
        </p>

        <h2>15. Business Transfers</h2>
        <p>
          If OwnerAway is involved in a merger, acquisition, restructuring,
          financing, bankruptcy, or sale of business assets, information may be
          disclosed or transferred as part of that transaction, subject to
          applicable law.
        </p>

        <h2>16. Changes to This Privacy Policy</h2>
        <p>
          We may update this Privacy Policy from time to time. When we do, we
          will update the "Last updated" date at the top of this page. Material
          changes will be posted on this page or communicated through other
          reasonable means when appropriate.
        </p>

        <h2>17. Contact Us</h2>
        <p>
          Questions, requests, or concerns regarding this Privacy Policy may be
          sent to:
        </p>
        <p>
          OwnerAway
          <br />
          Email: <a href={`mailto:${INQUIRY_EMAIL}`}>{INQUIRY_EMAIL}</a>
          <br />
          Website: ownerawayusa.com
        </p>
        <p>
          See also our <a href="/terms">Terms of Service</a> and{" "}
          <a href="/accessibility">Accessibility Statement</a>.
        </p>
      </div>
    </div>
  );
}
