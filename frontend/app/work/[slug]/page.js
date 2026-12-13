import { notFound } from "next/navigation";
import CaseStudy from "@/components/case-study/CaseStudy";
import { getCaseStudy, getSubmissions } from "@/lib/services/submissions";

// Published, non-confidential submissions have a case study; everything else 404s.
// Data comes from Supabase (falling back to content/projects.js). Old CMS slugs
// are redirected in next.config.mjs.

// ISR: rebuilt at most hourly, and immediately when the admin saves
// (revalidatePath("/work/[slug]", "page")). New slugs render on first request.
export const revalidate = 3600;

export async function generateStaticParams() {
  const projects = await getSubmissions();
  return projects.filter(project => !project.confidential).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const found = await getCaseStudy((await params).slug);
  if (!found) return {};
  return { title: found.project.title, description: found.project.oneLiner || undefined };
}

export default async function CaseStudyPage({ params }) {
  const found = await getCaseStudy((await params).slug);
  if (!found) notFound();
  return <CaseStudy project={found.project} figures={found.project.images} next={found.next} />;
}
