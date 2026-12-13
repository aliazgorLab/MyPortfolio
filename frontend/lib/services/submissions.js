import { existsSync } from "node:fs";
import path from "node:path";
import { cache } from "react";
import { createPublicClient } from "../supabase/public.js";
import { normalizeSubmission, submissionFromRow, SUBMISSION_COLUMNS } from "../submissions/shape.js";
import { profileSchema, methodSchema, principlesSchema } from "../validations/submissions.js";
import { projects as fallbackProjects } from "../../content/projects.js";
import { profile as fallbackProfile } from "../../content/profile.js";
import { method as fallbackMethod, principles as fallbackPrinciples } from "../../content/labReport.js";
import { capabilities, experience } from "../../data/portfolioData.js";
import { education as fallbackEducation } from "../../content/labIndex.js";

// Local screenshots may not exist yet; remote (Storage) URLs are kept as-is.
const exists = src => !src.startsWith("/") || existsSync(path.join(process.cwd(), "public", src));
const withExistingImages = project => ({ ...project, images: project.images.filter(image => exists(image.src)) });

const fallback = () => fallbackProjects.map(normalizeSubmission).map(withExistingImages);

/**
 * Published submissions in file order, from Supabase. Falls back to
 * content/projects.js if Supabase is unconfigured, unreachable, not migrated,
 * or has no published submissions, so the site never renders empty.
 */
export const getSubmissions = cache(async () => {
  const db = createPublicClient();
  if (!db) return fallback();
  try {
    const { data, error } = await db
      .from("projects")
      .select(SUBMISSION_COLUMNS)
      .eq("is_submission", true)
      .eq("status", "published")
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) throw error;
    if (!data?.length) return fallback();
    return data.map(submissionFromRow).map(withExistingImages);
  } catch (err) {
    console.warn("Submissions: using content/projects.js fallback:", err?.message || err);
    return fallback();
  }
});

/** One filed (non-confidential) submission plus the next one, for /work/[slug]. */
export async function getCaseStudy(slug) {
  const filed = (await getSubmissions()).filter(project => !project.confidential);
  const index = filed.findIndex(project => project.slug === slug);
  if (index < 0) return null;
  const next = filed.length > 1 ? filed[(index + 1) % filed.length] : null;
  return { project: filed[index], next };
}

/** Hero cover fields from site_settings 'profile', merged over content/profile.js. */
export const getProfile = cache(async () => {
  const db = createPublicClient();
  if (!db) return fallbackProfile;
  try {
    const { data, error } = await db
      .from("site_settings")
      .select("value")
      .eq("key", "profile")
      .eq("is_public", true)
      .maybeSingle();
    if (error) throw error;
    const parsed = profileSchema.safeParse({ ...fallbackProfile, ...data?.value });
    return parsed.success ? parsed.data : fallbackProfile;
  } catch (err) {
    console.warn("Profile: using content/profile.js fallback:", err?.message || err);
    return fallbackProfile;
  }
});

/** A site_settings JSON row validated by `schema`, or `fallback` if missing/invalid/unreachable. */
async function getSetting(db, key, schema, fallback) {
  const { data, error } = await db
    .from("site_settings")
    .select("value")
    .eq("key", key)
    .eq("is_public", true)
    .maybeSingle();
  if (error) throw error;
  const parsed = schema.safeParse(data?.value);
  return parsed.success ? parsed.data : fallback;
}

/** Published skills grouped by category, in display order. Empty categories are dropped. */
async function getSkillGroups(db) {
  const { data, error } = await db
    .from("skill_categories")
    .select("name, display_order, skills(name, status, display_order)")
    .order("display_order", { ascending: true });
  if (error) throw error;
  const groups = (data || [])
    .map(category => ({
      category: category.name,
      skills: (category.skills || [])
        .filter(skill => skill.status === "published")
        .sort((a, b) => a.display_order - b.display_order)
        .map(skill => skill.name),
    }))
    .filter(group => group.skills.length);
  return groups.length ? groups : fallbackSkillGroups();
}

const fallbackSkillGroups = () => capabilities.map(({ category, skills }) => ({ category, skills }));

/**
 * Lab Report data: Procedure (site_settings 'method'), Conclusion ('principles')
 * and Apparatus (skill_categories + skills). Each part falls back to static content
 * independently, so one missing row never blanks the section.
 */
export const getLabReport = cache(async () => {
  const fallbackReport = { method: fallbackMethod, principles: fallbackPrinciples, skills: fallbackSkillGroups() };
  const db = createPublicClient();
  if (!db) return fallbackReport;
  const settled = await Promise.allSettled([
    getSetting(db, "method", methodSchema, fallbackMethod),
    getSetting(db, "principles", principlesSchema, fallbackPrinciples),
    getSkillGroups(db),
  ]);
  const [method, principles, skills] = settled.map((result, i) => {
    if (result.status === "fulfilled") return result.value;
    console.warn("Lab Report: using static fallback:", result.reason?.message || result.reason);
    return Object.values(fallbackReport)[i];
  });
  return { method, principles, skills };
});

const strings = value => (Array.isArray(value) ? value.filter(item => typeof item === "string" && item.trim()) : []);
const fallbackExperience = () => experience.map(item => ({
  id: item.id, role: item.role, organization: item.company, period: item.period,
  current: Boolean(item.current), description: item.description || "", points: strings(item.points), skills: [],
}));

/**
 * Lab Index: published experiences (display_order) and the first published education row.
 * Each falls back to static content independently.
 */
export const getLabIndex = cache(async () => {
  const db = createPublicClient();
  if (!db) return { experiences: fallbackExperience(), education: fallbackEducation };
  const [experiences, education] = await Promise.allSettled([
    db.from("experiences")
      .select("slug_id, role, company, period, is_current, description, points, skills")
      .eq("status", "published")
      .order("display_order", { ascending: true })
      .then(({ data, error }) => {
        if (error) throw error;
        if (!data?.length) return fallbackExperience();
        return data.map(row => ({
          id: row.slug_id, role: row.role, organization: row.company, period: row.period,
          current: row.is_current, description: row.description || "", points: strings(row.points), skills: strings(row.skills),
        }));
      }),
    db.from("education")
      .select("institution, degree, start_year, end_year")
      .eq("status", "published")
      .order("display_order", { ascending: true })
      .limit(1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) throw error;
        return data
          ? { institution: data.institution, degree: data.degree, startYear: data.start_year, endYear: data.end_year }
          : fallbackEducation;
      }),
  ]);
  const settle = (result, fallback) => {
    if (result.status === "fulfilled") return result.value;
    console.warn("Lab Index: using static fallback:", result.reason?.message || result.reason);
    return fallback;
  };
  return { experiences: settle(experiences, fallbackExperience()), education: settle(education, fallbackEducation) };
});
