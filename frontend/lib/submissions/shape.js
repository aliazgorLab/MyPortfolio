// One mapping between the content/projects.js shape (used by every component) and
// rows of public.projects (see backend/supabase/migrations/06_submissions_content.sql).
// Plain module: imported by server services, server actions and the seed script.

const text = value => (typeof value === "string" && value.trim() && value.trim() !== "TODO" ? value.trim() : "");
const list = value => (Array.isArray(value) ? value : []);

// images may be "path" strings or { src | url, caption, alt }.
export function normalizeImages(images) {
  return list(images)
    .map(image => (typeof image === "string" ? { src: image } : image || {}))
    .map(image => ({ src: text(image.src || image.url), caption: text(image.caption), alt: text(image.alt || image.alt_text) }))
    .filter(image => image.src);
}

// Content-shaped object with every optional field present, so components can rely on it.
export function normalizeSubmission(project) {
  return {
    id: project.id || null,
    slug: project.slug,
    no: text(project.no) || "00",
    title: text(project.title),
    oneLiner: text(project.oneLiner),
    role: text(project.role),
    stack: list(project.stack).map(text).filter(Boolean),
    year: text(project.year),
    liveUrl: text(project.liveUrl),
    githubUrl: text(project.githubUrl),
    status: text(project.status),
    confidential: Boolean(project.confidential),
    images: normalizeImages(project.images),
    problem: text(project.problem),
    goal: text(project.goal),
    process: list(project.process)
      .map(item => ({ step: text(item?.step), text: text(item?.text) }))
      .filter(item => item.step),
    solution: text(project.solution),
    results: list(project.results).map(text).filter(Boolean),
    learned: text(project.learned),
    published: project.published !== false,
  };
}

export function submissionFromRow(row) {
  return normalizeSubmission({
    id: row.id,
    slug: row.slug,
    no: row.number,
    title: row.title,
    oneLiner: row.one_liner,
    role: row.role,
    stack: row.tech,
    year: row.year,
    liveUrl: row.live_url,
    githubUrl: row.github_url,
    status: row.status_label,
    confidential: row.is_confidential,
    images: [...list(row.gallery_images)].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)),
    problem: row.problem,
    goal: row.goal,
    process: row.process,
    solution: row.solution,
    results: row.results,
    learned: row.learned,
    published: row.status === "published",
  });
}

// Columns written for a submission. display_order is handled by the caller.
export function rowFromSubmission(input) {
  const s = normalizeSubmission(input);
  const orNull = value => value || null;
  return {
    is_submission: true,
    slug: s.slug,
    number: s.no,
    title: s.title,
    one_liner: orNull(s.oneLiner),
    role: orNull(s.role),
    tech: s.stack,
    year: orNull(s.year),
    live_url: orNull(s.liveUrl),
    github_url: orNull(s.githubUrl),
    status_label: orNull(s.status),
    is_confidential: s.confidential,
    gallery_images: s.images.map((image, i) => ({
      url: image.src, caption: image.caption, alt_text: image.alt, display_order: i + 1,
    })),
    problem: orNull(s.problem),
    goal: orNull(s.goal),
    process: s.process,
    solution: orNull(s.solution),
    results: s.results,
    learned: orNull(s.learned),
    status: s.published ? "published" : "draft",
  };
}

// Columns the public site needs (never select("*") on a public read).
export const SUBMISSION_COLUMNS = [
  "id", "slug", "number", "title", "one_liner", "role", "tech", "year", "live_url", "github_url",
  "status_label", "is_confidential", "gallery_images", "problem", "goal", "process", "solution",
  "results", "learned", "status", "display_order",
].join(", ");
