import { Link } from "react-router-dom";
import useDocumentHead from "../lib/useDocumentHead";
import { NAV, CTA_LABEL } from "../data";

export default function NotFound() {
  useDocumentHead({
    title: "Page Not Found | OwnerAway USA",
    description: "The page you were looking for doesn't exist.",
    noindex: true,
  });

  return (
    <div className="oa-legal oa-notfound">
      <div className="oa-container">
        <p className="oa-eyebrow">404</p>
        <h1>We couldn&rsquo;t find that page</h1>
        <p>The link may be out of date, or the address may have a typo. Here are some places to
          pick up from:</p>
        <div className="oa-notfound-actions">
          <Link to="/" className="oa-btn oa-btn-navy">Go to the homepage</Link>
          <a href="/apply" className="oa-btn oa-btn-gold">{CTA_LABEL}</a>
        </div>
        <ul className="oa-notfound-links">
          {NAV.map((n) => (
            <li key={n.to}><a href={n.to}>{n.label}</a></li>
          ))}
        </ul>
      </div>
    </div>
  );
}
