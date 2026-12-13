"use client";
import { useState } from "react";
import SubmissionNav from "@/components/layout/SubmissionNav";
import SiteFooter from "@/components/layout/SiteFooter";
import { sections } from "@/components/sections/PlaceholderSection";
import SubmissionHero from "@/components/sections/SubmissionHero";
import Submissions from "@/components/submissions/Submissions";
import LabReport from "@/components/lab-report/LabReport";
import LabIndex from "@/components/lab-index/LabIndex";
import Submit from "@/components/submit/Submit";
import { ANONYMOUS_READER } from "@/content/contact";

export default function Home({ submissions, profile, labReport, labIndex }) {
  const [openedFor, setOpenedFor] = useState("");
  // The name the visitor filed on the hero cover; the default for a blank name doesn't count.
  const reader = openedFor && openedFor !== ANONYMOUS_READER ? openedFor : "";
  // Rows on the hero's Contents sheet: [title, page, anchor id].
  const contents = submissions.map(project => [
    project.confidential && project.status ? `${project.title} — ${project.status}` : project.title,
    project.no,
    `project-${project.slug}`,
  ]);
  return (
    <>
      <SubmissionNav sections={sections.slice(1)} openedFor={openedFor} />
      <main className="bg-desk text-paper">
        <SubmissionHero onOpened={setOpenedFor} profile={profile} contents={contents} />
        <Submissions projects={submissions} profile={profile} />
        <LabReport profile={profile} report={labReport} />
        <LabIndex profile={profile} reader={reader} {...labIndex} />
        <Submit reader={reader} />
      </main>
      <SiteFooter profile={profile} />
    </>
  );
}
