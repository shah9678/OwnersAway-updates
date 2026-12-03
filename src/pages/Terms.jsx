import { INQUIRY_EMAIL, LEGAL_VERSION } from "../data";
import useDocumentHead from "../lib/useDocumentHead";

export default function Terms() {
  useDocumentHead({
    title: "Terms of Service | OwnerAway USA",

description:
  "Review the OwnerAway Terms of Service covering website use, services, responsibilities, limitations, and other applicable terms.",

canonical: "https://ownerawayusa.com/terms",

ogTitle: "Terms of Service | OwnerAway USA",

ogDescription:
  "Review the OwnerAway Terms of Service covering website use, services, responsibilities, limitations, and other applicable terms.",
  });

  return (
    <div className="oa-legal">
      <div className="oa-container">
        <h1>Terms of Service</h1>
        <p className="oa-legal-date">Last updated: {LEGAL_VERSION.label}</p>

        <h2>1. Agreement to These Terms</h2>
        <p>By accessing or using ownerawayusa.com, submitting a form, or otherwise interacting
          with the website, you agree to these Terms of Service and acknowledge our Privacy
          Policy. If you do not agree, please do not use the website or submit information through
          it.</p>
        <p>Use of the website does not by itself create a client relationship, employment
          relationship, partnership, agency relationship, or service engagement with OwnerAway.</p>

        <h2>2. Eligibility</h2>
        <p>You must be at least 18 years old and legally capable of entering into binding
          agreements to use this website or submit an application or inquiry. If you submit
          information on behalf of a business or organization, you represent that you are
          authorized to do so.</p>

        <h2>3. What OwnerAway Is</h2>
        <p>OwnerAway provides temporary operational coverage services for owner-dependent
          businesses and may coordinate qualified relief managers or operators for approved
          engagements.</p>
        <p>Submitting an inquiry, application, or request through the website is only a request
          to discuss potential services. It does not guarantee acceptance, operator availability,
          specific dates, pricing, or coverage and does not create a service engagement.</p>
        <p>Any actual operational coverage engagement will be governed by a separate written
          Client Services or Coverage Agreement defining scope, responsibilities, authority,
          pricing, payment, reporting, insurance, cancellation terms, liability terms, and other
          applicable conditions.</p>

        <h2>4. Availability of Services</h2>
        <p>OwnerAway does not guarantee that coverage will be available for every business,
          industry, location, date range, staffing requirement, or operational situation. OwnerAway
          may accept, decline, suspend, or discontinue a potential engagement at its discretion,
          subject to applicable law and any separate written agreement. Availability may be
          affected by geography, operator experience, scheduling, travel, safety, client readiness,
          licensing requirements, and other operational considerations.</p>

        <h2>5. Our Process, Discovery Calls, and Response Times</h2>
        <p>The website describes our current intake process, including a free discovery call and
          our goal of replying to requests within one business day. The discovery call is provided
          at no charge and does not obligate you to purchase services or OwnerAway to provide them.
          Response times are targets, not guarantees, and may be longer during weekends, holidays,
          high demand, or circumstances outside our control. Pricing is provided only in a written
          quote after discovery, and no services begin or fees apply until you approve a separate
          written agreement. We may change our process at any time; changes do not affect any
          written agreement already in place.</p>

        <h2>6. Accurate Information</h2>
        <p>You agree that information you provide through the website is accurate, complete, and
          not misleading. You are responsible for ensuring that you are authorized to provide
          information relating to your business, employees, operations, locations, financial
          information, schedules, vendors, or other third parties. OwnerAway may rely on
          information you provide when evaluating a potential engagement.</p>

        <h2>7. No Guarantee of Business Results</h2>
        <p>OwnerAway does not guarantee any particular business outcome, including revenue,
          profitability, customer traffic, employee performance, customer satisfaction,
          uninterrupted operations, or financial performance. Operational engagements involve
          circumstances that may be outside OwnerAway's control. Liability relating to an actual
          coverage engagement will be governed by the applicable written service agreement.</p>

        <h2>8. Website Information; No Professional Advice</h2>
        <p>Website content is provided for general informational and marketing purposes. We
          attempt to keep it accurate and current but do not guarantee that all content is
          complete, error-free, or suitable for every business situation. Nothing on the website
          constitutes legal, financial, tax, insurance, employment, or regulatory advice.</p>

        <h2>9. Intellectual Property</h2>
        <p>The OwnerAway name, logos, branding, service marks, tagline, website design, graphics,
          written content, reporting formats, training materials, processes, and other proprietary
          materials are owned by or licensed to OwnerAway unless otherwise stated. You may not
          reproduce, distribute, modify, publish, commercially exploit, or create derivative works
          from OwnerAway materials without prior written permission. Third-party trademarks remain
          the property of their respective owners.</p>

        <h2>10. Copyright Complaints</h2>
        <p>We respect the intellectual property rights of others. If you believe material on this
          website infringes your copyright, please send a written notice to{" "}
          <a href={`mailto:${INQUIRY_EMAIL}`}>{INQUIRY_EMAIL}</a> with the subject line
          &ldquo;Copyright Notice&rdquo; that includes: (a) your physical or electronic signature;
          (b) identification of the copyrighted work you believe is infringed; (c) identification
          of the material you believe is infringing and where it appears on the website; (d) your
          name, address, telephone number, and email address; (e) a statement that you have a
          good-faith belief that the use is not authorized by the copyright owner, its agent, or
          the law; and (f) a statement, under penalty of perjury, that the information in your
          notice is accurate and that you are the copyright owner or authorized to act on the
          owner&rsquo;s behalf. We will review notices and remove or disable access to material
          where appropriate.</p>

        <h2>11. Information and Materials You Submit</h2>
        <p>You retain ownership of information and materials you submit. By submitting information
          through the website, you grant OwnerAway permission to use, process, store, and share
          that information as reasonably necessary to respond to your request, evaluate a potential
          engagement, provide services, match operators where applicable, and operate our business.
          Personal information is handled as described in our Privacy Policy.</p>
        <p>Do not submit confidential, proprietary, medical, financial, or other sensitive
          information unless it is reasonably necessary for your inquiry and you are authorized to
          provide it.</p>

        <h2>12. Prohibited Uses</h2>
        <p>You may not use the website to submit false or fraudulent information; impersonate
          another person or business; interfere with website security; attempt unauthorized access
          to systems or data; upload malicious code; scrape or harvest information without
          authorization; misuse operator or client information; infringe intellectual property
          rights; violate applicable law; or use OwnerAway services for unlawful purposes. We may
          restrict access for suspected misuse.</p>

        <h2>13. Third-Party Services and Links</h2>
        <p>The website may rely on or link to third-party services, including hosting,
          form-processing, email, analytics, scheduling, and social media services. OwnerAway does
          not control and is not responsible for the availability, security, content, or practices
          of third-party websites or services. Third-party services may be governed by their own
          terms and privacy policies.</p>

        <h2>14. Website Availability</h2>
        <p>We do not guarantee that the website will always be available, uninterrupted, secure,
          or error-free. We may modify, suspend, update, or discontinue website functionality at
          any time. Temporary website outages do not create liability for failure to submit or
          receive a prospective service request.</p>

        <h2>15. Disclaimer of Warranties</h2>
        <p>TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, THE WEBSITE AND ITS CONTENT ARE
          PROVIDED ON AN "AS IS" AND "AS AVAILABLE" BASIS. OWNERAWAY DISCLAIMS WARRANTIES RELATING
          TO THE WEBSITE, INCLUDING IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A
          PARTICULAR PURPOSE, AND NON-INFRINGEMENT, TO THE EXTENT SUCH DISCLAIMERS ARE LEGALLY
          PERMITTED. Any warranties or service commitments for an actual coverage engagement will
          be governed by the applicable written service agreement.</p>

        <h2>16. Limitation of Liability</h2>
        <p>TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, OWNERAWAY AND ITS OWNERS, OFFICERS,
          EMPLOYEES, CONTRACTORS, AGENTS, AND AFFILIATES WILL NOT BE LIABLE FOR INDIRECT,
          INCIDENTAL, SPECIAL, EXEMPLARY, PUNITIVE, OR CONSEQUENTIAL DAMAGES ARISING SOLELY FROM
          USE OF, OR INABILITY TO USE, THIS WEBSITE, INCLUDING LOSS OF DATA, BUSINESS OPPORTUNITY,
          PROFITS, OR GOODWILL. Liability arising from an actual operational coverage engagement
          will be governed by the separate written agreement applicable to that engagement.</p>

        <h2>17. Indemnification</h2>
        <p>To the extent permitted by law, you agree to indemnify and hold harmless OwnerAway and
          its owners, officers, employees, contractors, agents, and affiliates from claims,
          losses, liabilities, damages, and reasonable expenses arising from your misuse of the
          website, information you submit without authorization, violation of these Terms, or
          violation of applicable law or third-party rights.</p>

        <h2>18. No Employment, Partnership, Franchise, or Agency Relationship</h2>
        <p>Use of this website does not create an employment, partnership, franchise, joint
          venture, fiduciary, or agency relationship between you and OwnerAway. Any relationship
          involving a relief manager, contractor, employee, client business, or OwnerAway will be
          governed by the applicable separate written agreement and applicable law.</p>

        <h2>19. Electronic Communications and Agreements</h2>
        <p>By communicating with OwnerAway electronically, you consent to receiving communications
          electronically where permitted by law. Electronic records and signatures may have legal
          effect. For important contractual engagements, OwnerAway may require separate electronic
          acceptance or signature.</p>

        <h2>20. Governing Law</h2>
        <p>These Terms are governed by the laws of the State of Nevada, without regard to
          conflict-of-law principles, except where applicable law requires otherwise. Any venue,
          arbitration, mediation, or dispute-resolution requirements for an actual service
          engagement will be stated in the applicable written agreement.</p>

        <h2>21. Changes to These Terms</h2>
        <p>We may update these Terms from time to time. When changes are made, we will update the
          "Last updated" date at the top of this page. Continued use of the website after revised
          Terms are posted constitutes acceptance to the extent permitted by law. For significant
          contractual matters, OwnerAway may require affirmative acceptance.</p>

        <h2>22. Severability</h2>
        <p>If any provision of these Terms is determined to be invalid or unenforceable, the
          remaining provisions will remain in effect to the maximum extent permitted by law.</p>

        <h2>23. Entire Website Agreement; Separate Service Agreements</h2>
        <p>These Terms and the Privacy Policy govern use of the website. They do not replace or
          modify any separately executed Client Services Agreement, Coverage Agreement, Operator
          Agreement, NDA, or other agreement with OwnerAway. If there is a conflict, the separately
          executed agreement will control with respect to the services covered by that
          agreement.</p>

        <h2>24. Contact</h2>
        <p>Questions regarding these Terms may be sent to:</p>
        <p>OwnerAway<br />
          Email: <a href={`mailto:${INQUIRY_EMAIL}`}>{INQUIRY_EMAIL}</a><br />
          Website: ownerawayusa.com</p>
        <p>See also our <a href="/privacy">Privacy Policy</a> and{" "}
          <a href="/accessibility">Accessibility Statement</a>.</p>
      </div>
    </div>
  );
}
