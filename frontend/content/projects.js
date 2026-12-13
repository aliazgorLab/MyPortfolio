// Submissions shown in #submissions, in file order. `no` matches the page numbers
// on the hero's Contents sheet; anchors are `#project-{slug}`.
// This file is the fallback: the live site reads published submissions from Supabase
// (lib/services/submissions.js) and only uses this when Supabase is unavailable.
// Screenshots live at /public/images/projects/{slug}-{n}.jpg and may be missing;
// the case study page only shows the ones that exist.
//
// Optional case-study fields (/work/{slug}). A section is hidden when its field is
// missing, so leave a field out rather than filling it with placeholder copy:
//   problem: string            goal: string
//   process: [{ step, text }]   solution: string
//   images: [string | { src, caption }]
//   results: [string]           learned: string
//   githubUrl: string           (shown as "Code ↗")
const shots = slug => [1, 2, 3].map(n => `/images/projects/${slug}-${n}.jpg`);

export const projects = [
  {
    slug: "iiuc",
    no: "02",
    title: "IIUC Cover Page Generator",
    oneLiner: "Generates standard A4 cover pages for assignments, lab reports, lab indexes and projects in seconds.",
    role: "Design + Development",
    stack: ["React", "Tailwind CSS", "Vercel"],
    year: "2024",
    liveUrl: "https://iiuccoverpage.vercel.app",
    githubUrl: "https://github.com/aliazgorLab/iiuc-cover-generator",
    images: shots("iiuc"),
  },
  {
    slug: "osmentor",
    no: "03",
    title: "OsMentor AI",
    oneLiner: "An AI-assisted learning project exploring retrieval-augmented generation and educational support.",
    role: "AI / Full-Stack Development",
    stack: ["React", "Vite", "FastAPI", "LangChain", "ChromaDB", "Groq API"],
    year: "2024",
    githubUrl: "https://github.com/aliazgorLab/osmentor-ai",
    images: shots("osmentor"),
  },
  {
    slug: "protocolzero",
    no: "04",
    title: "ProtocolZero",
    oneLiner: "A reporting and escalation application built around structured reports and role-based workflows.",
    role: "Full-Stack Development",
    stack: ["MERN Stack", "Socket.IO", "Leaflet/Mapbox", "JWT Auth"],
    year: "2024",
    githubUrl: "https://github.com/aliazgorLab/protocolzero",
    images: shots("protocolzero"),
  },
  {
    slug: "zcc",
    no: "05",
    title: "ZCC Course Platform",
    oneLiner: "Course platform for Zahid's Chem Clinic.",
    role: "Design + Development",
    stack: ["Next.js", "Tailwind CSS", "Figma"],
    year: "TODO",
    images: shots("zcc"),
  },
  {
    slug: "confidential",
    no: "██",
    title: "Confidential",
    oneLiner: "",
    role: "",
    stack: [],
    year: "2027",
    status: "Coming 2027",
    confidential: true,
    images: [],
  },
];

