import Home from "@/components/home/Home";
import { getLabIndex, getLabReport, getProfile, getSubmissions } from "@/lib/services/submissions";

// ISR: rebuilt at most hourly, and immediately when the admin saves (revalidatePath("/")).
export const revalidate = 3600;

export default async function Page() {
  const [submissions, profile, labReport, labIndex] = await Promise.all([
    getSubmissions(), getProfile(), getLabReport(), getLabIndex(),
  ]);
  return <Home submissions={submissions} profile={profile} labReport={labReport} labIndex={labIndex} />;
}
