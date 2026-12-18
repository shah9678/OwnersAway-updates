import teamShivam from "./assets/team_shivam.webp";
import teamAdit from "./assets/team_adit.webp";
import teamAnkita from "./assets/team_ankita.webp";
import {
  Store, Users, ClipboardList, MessageSquare, Truck, Siren,
  Ticket, KeyRound, Axe, FerrisWheel,
} from "lucide-react";

// One name for the primary action, used on every button that leads to the form.
export const CTA_LABEL = "Request Coverage";

export const NAV = [
  { label: "How It Works", to: "/how" },
  { label: "Services", to: "/services" },
  { label: "Industries", to: "/industries" },
  { label: "Team", to: "/team" },
  { label: "Safeguards", to: "/trust" },
  { label: "FAQ", to: "/faq" },
];

export const TOPBAR = { text: "Now accepting pilot businesses", link: "/apply" };

export const HERO = {
  badge: "Coverage While You're Away",
  lede: "A trained manager runs your business while you're on vacation, on leave, or handling a family emergency, and you get a daily update.",
  trust: [
    { title: "Peace of Mind", sub: "Your business is in good hands." },
    { title: "Operational Leadership", sub: "Coverage designed around your process." },
    { title: "Daily Reporting", sub: "Stay informed while away." },
  ],
};

export const PROBLEM = {
  title: "The Problem",
  strong: "You built the business. But if you cannot leave it, the business owns you.",
  body: "Many owners avoid taking real time off because they worry about staff, customers, cash handling, daily decisions, and operations falling apart while they are away.",
};

export const SOLUTION = {
  title: "The OwnerAway Solution",
  strong: "Someone you can trust to run things while you're gone.",
  body: "We learn how your business works, step in to manage the day-to-day, and send you a short update every day you're away.",
};

export const STEPS = [
  { title: "Tell Us About Your Business", sub: "Share your operations, team, concerns, and coverage dates." },
  { title: "We Review Operations", sub: "We learn procedures, access needs, staff structure, and escalation rules." },
  { title: "We Prepare a Coverage Plan", sub: "Scope, reporting, responsibilities, and limits are documented before coverage." },
  { title: "You Step Away", sub: "Your business continues operating while you receive daily updates." },
];

export const STATS = [
  { strong: "Customized", sub: "Coverage plan for each business" },
  { strong: "Daily", sub: "Owner updates during coverage" },
  { strong: "Defined", sub: "Scope before coverage begins" },
  { strong: "Confidential", sub: "NDA-first approach" },
];

export const SERVICES = [
  { icon: Store, title: "Daily Operations", desc: "Opening, closing, workflow, team direction, and operational rhythm." },
  { icon: Users, title: "Staff Supervision", desc: "On-site oversight so your existing team stays aligned and accountable." },
  { icon: ClipboardList, title: "Daily Owner Updates", desc: "Simple reporting so you know what happened without managing every detail." },
  { icon: MessageSquare, title: "Customer Issues", desc: "Support for escalations, service issues, and customer experience concerns." },
  { icon: Truck, title: "Vendor Coordination", desc: "Basic vendor communication using your approved process." },
  { icon: Siren, title: "Emergency Escalation", desc: "Clear rules for situations requiring owner approval or urgent action." },
];

export const INDUSTRIES = [
  { icon: Ticket, title: "Entertainment Venues", desc: "Owner-operated group activity venues." },
  { icon: KeyRound, title: "Escape Rooms", desc: "Booking-driven venues with daily procedures." },
  { icon: Axe, title: "Axe Throwing", desc: "Event-based locations with staff and safety needs." },
  { icon: FerrisWheel, title: "Family Entertainment Centers", desc: "Indoor activity venues where consistency matters." },
];

export const CONCERNS = [
  { q: "\u201CWhat if an employee does not show up while I am gone?\u201D", a: "We define escalation rules, communication flow, and coverage responsibilities before your absence." },
  { q: "\u201CWho handles customer complaints?\u201D", a: "We follow your approved customer handling process and escalate major decisions to you." },
  { q: "\u201CHow do I know what happened each day?\u201D", a: "You receive daily updates covering operations, staff, issues, and anything requiring attention." },
];

export const TRUST = [
  { title: "Confidentiality / NDA", desc: "Confidentiality protections for sensitive business information." },
  { title: "Defined Scope", desc: "Responsibilities, limits, reporting, and escalation rules documented upfront." },
  { title: "Limited System Access", desc: "Access is scoped to what is needed and agreed upon before coverage begins." },
  { title: "Daily Updates", desc: "Owner receives operational updates while away." },
  { title: "Emergency Plan", desc: "Clear escalation path for urgent issues." },
  { title: "Coverage Plan", desc: "Each coverage engagement is customized to the business." },
];

export const FOUNDER = {
  badge: "Founder Story",
  title: "Built by an Owner. Inspired by Real Life.",
  story: "I wanted to take trips with my family, but I realized my business couldn't run without me. If I felt that just two years in, I can only imagine how it feels for owners who've dedicated decades to their businesses. Whether it's a vacation, a family emergency, a health concern, or simply a much-needed break, every business owner deserves the freedom to step away.",
  storyBy: { name: "Shivam Shah", role: "Founder & CEO" },
  body: "OwnerAway exists so owners can step away with confidence, whatever life brings, knowing their business, customers, team, and standards are taken care of.",
  points: [
    "Created for owner-dependent businesses",
    "Designed for planned and unexpected absences",
    "Focused on operational coverage, not generic staffing",
    "Starting with entertainment and experience-based businesses",
  ],
};

export const TEAM = {
  title: "Meet the Team",
  sub: "A small, hands-on team focused on one thing: keeping your business steady while you step away.",
  members: [
    {
      initials: "SS",
      photo: teamShivam,
      name: "Shivam Shah",
      role: "Founder & CEO",
      bio: "Business owner and operator with firsthand experience navigating the challenges of stepping away from an owner-dependent business. Leads OwnerAway’s coverage strategy, operator standards, and pilot engagements with a focus on reliability and continuity.",
    },
    {
      initials: "AS",
      photo: teamAdit,
      name: "Adit Shah",
      role: "Technology Lead",
      bio: "Builds the technology behind OwnerAway’s coverage experience, from daily reporting and operational playbooks to owner communication. Focused on creating reliable, scalable tools that give owners and relief managers clarity and consistency.",
    },
    {
      initials: "AS",
      photo: teamAnkita,
      name: "Ankita Shah",
      role: "Operations Lead",
      bio: "Brings hands-on operational experience and a practical understanding of how day-to-day issues impact business performance. Leads the systems, standards, and support that help relief managers step in confidently and keep businesses running smoothly.",
    },
    {
      initials: "YOU",
      name: "Your Name Here",
      role: "Join the OwnerAway Team",
      bio: "We're looking for people who believe great businesses shouldn't depend on one person. Bring your experience, leadership, and ideas to help us build a smarter, more reliable way for business owners to step away.",
    },
  ],
};

export const COMPARE = {
  title: "Why OwnerAway Is Different",
  sub: "We are designed around business continuity, not just filling a shift.",
  head: ["Need", "Traditional Temporary Help", "OwnerAway"],
  rows: [
    ["Run daily operations", "Limited", "Planned operational coverage"],
    ["Understand owner concerns", "Usually no", "Built for owner-dependent businesses"],
    ["Daily reporting", "Not standard", "Included in coverage plan"],
    ["Confidentiality and scope", "Varies", "Defined before engagement"],
  ],
};

export const FAQ = [
  { q: "Is OwnerAway a staffing agency?", a: "No. A staffing agency fills a shift. We step in to run your day-to-day operations, follow your rules, and send you a daily update while you're away." },
  { q: "How much does coverage cost?", a: "Pricing depends on your business type, how long you'll be away, and what needs to be covered. After a free 20-minute discovery call, we send you a clear quote. There's no commitment until you approve it." },
  { q: "Will I still have control?", a: "Yes. You define the scope, access, limits, and escalation rules before coverage begins." },
  { q: "Can you cover an unexpected absence?", a: "Yes. Life doesn't always give notice, so we recommend setting up your coverage plan ahead of time. Then, if a family emergency or health concern comes up, we already know how your business runs and can step in quickly. If you don't have a plan yet, reach out anyway. We'll reply within one business day and do our best to arrange coverage as soon as possible." },
  { q: "Do you sign an NDA?", a: "Yes. Confidentiality is a core part of the process because business owners share sensitive operational information." },
  { q: "What if there is an emergency?", a: "Each coverage plan includes emergency escalation procedures and owner approval rules for major decisions." },
];

export const APPLY = {
  badge: "Pilot Program",
  title: "Ready to Take a Real Break?",
  body: "Join our limited pilot program. Here's exactly what happens after you send a request:",
  // "What happens next" replaces a price: each step says what the owner gets.
  steps: [
    { title: "We aim to reply within one business day", sub: "A real person from our team reaches out, not an automated sales sequence." },
    { title: "Free 20-minute discovery call", sub: "We learn how your business runs and what worries you about stepping away. No commitment." },
    { title: "You get a coverage plan and a clear quote", sub: "Pricing is based on your business, dates, and responsibilities. Nothing starts until you approve it." },
  ],
  reassurance: "Free discovery call · No commitment · We aim to reply within one business day",
};

export const BUSINESS_TYPES = [
  "Entertainment Venue", "Escape Room", "Axe Throwing",
  "Family Entertainment Center", "Other",
];

export const REVENUE_RANGES = [
  "Under $10K/week", "$10K–$20K/week", "$20K–$30K/week", "$30K+/week",
];

export const SOCIALS = {
  linkedin: "https://www.linkedin.com/company/owneraway-usa/about/",
  instagram: "https://www.instagram.com/ownerawayusa",
  facebook: "https://www.facebook.com/ownerawayusa",
};

export const INQUIRY_EMAIL = "inquiry@ownerawayusa.com";

// "Last updated" date and the version recorded with each form submission for
// the Terms of Service and the Accessibility statement. Update this when
// either of them changes. The Privacy Policy has its own version below.
export const LEGAL_VERSION = { iso: "2026-12-02", label: "December 2, 2026" };

// The Privacy Policy is versioned separately so changes to it do not alter the
// dates on the unchanged Terms and Accessibility pages. Update this whenever
// the Privacy Policy changes; it is recorded with each form submission.
export const PRIVACY_VERSION = { iso: "2026-12-18", label: "December 18, 2026" };

// Shown next to the optional SMS checkbox and saved verbatim with each
// opt-in as proof of consent. Changing it changes what people agree to, so
// update LEGAL_VERSION and PRIVACY_VERSION and the Privacy Policy's
// text-message section too.
export const SMS_CONSENT_TEXT =
  "Text me at the phone number above about my request, scheduling, and coverage updates. Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help. Consent is not required to request coverage.";
export const WEB3FORMS_ACCESS_KEY = "63257dfe-e59b-476d-baba-95c222638e0d";
