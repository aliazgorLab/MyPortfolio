// Fallbacks for the Lab Report section. The live copies are site_settings rows
// 'method' and 'principles' (edited at /admin/profile). The method lines are
// condensed from the old site's Process section; principles from data/portfolioData.js.
export const method = [
  { step: "Discovery", text: "A proposal, system architecture, database schema mapping, and a timeline estimate." },
  { step: "Design concept", text: "Responsive layouts in Figma, focused on typography, accessibility, and micro-interactions." },
  { step: "Engineering", text: "Next.js and React builds with clean API contracts and modular state." },
  { step: "Optimization", text: "Fast loads, no layout shift, WCAG accessibility checks, and stress testing." },
  { step: "Deployment", text: "Automated Vercel deploys, DNS and SSL, monitoring, and a clean handover." },
];

export const principles = [
  { title: "Intention", text: "Every interface choice should have a reason." },
  { title: "Clarity", text: "Visual quality must improve usability, not compete with it." },
  { title: "Craft", text: "The small details matter: spacing, timing, transitions, responsiveness, and performance." },
];

export const subjects = ["Graphic Design", "UI/UX Design", "Motion & Video", "Web Development"];
