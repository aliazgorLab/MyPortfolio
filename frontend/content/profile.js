import { personalInfo } from "../data/portfolioData.js";

// Hero cover fields. Fallback for the `profile` row in site_settings (edited at /admin/profile).
export const profile = {
  name: "MD Ali Azgor",
  role: "UI/UX Designer & Frontend Developer",
  portfolioYear: "2026",
  openForProjects: true,
  statusText: "Open for projects",
  location: "Chittagong, BD",
  course: "UI/UX Design & Web Development",
  department: "CSE, IIUC",
  signature: "Ali Azgor",
  // Lab Report "Aim": two short paragraphs.
  about: personalInfo.aboutParagraphs.slice(0, 2),
};
