// One-time seed: content/projects.js → projects, content/profile.js → site_settings
// 'profile', content/labReport.js → site_settings 'method' + 'principles',
// data/portfolioData.js → experiences + skill_categories/skills.
//
//   cd frontend
//   node --env-file=.env.local scripts/seed-content.mjs            # insert what's missing
//   node --env-file=.env.local scripts/seed-content.mjs --force    # also overwrite existing rows
//
// Run after backend/supabase/migrations/06_submissions_content.sql. Uses the service
// role key from .env.local; it runs only on your machine, never in the browser.
import { existsSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { projects } from "../content/projects.js";
import { profile } from "../content/profile.js";
import { method, principles } from "../content/labReport.js";
import { experience, capabilities } from "../data/portfolioData.js";
import { rowFromSubmission, normalizeImages } from "../lib/submissions/shape.js";

const force = process.argv.includes("--force");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY (run with --env-file=.env.local).");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

// Rows from the old CMS seed (03) that are the same projects under older slugs.
const legacySlugs = { iiuc: "iiuc-cover-generator", osmentor: "osmentor-ai" };
const publicDir = path.resolve("public");
const check = (label, { error }) => { if (error) throw new Error(`${label}: ${error.message}`); };

async function seedProjects() {
  for (const [index, project] of projects.entries()) {
    const images = normalizeImages(project.images).filter(image => existsSync(path.join(publicDir, image.src)));
    const row = { ...rowFromSubmission({ ...project, images, published: true }), display_order: index + 1 };

    const { data: existing } = await db.from("projects").select("id").eq("slug", project.slug).maybeSingle();
    if (existing) {
      if (!force) { console.log(`  project ${project.slug}: exists, skipped`); continue; }
      check(project.slug, await db.from("projects").update(row).eq("id", existing.id));
      console.log(`  project ${project.slug}: updated`);
      continue;
    }
    const legacy = legacySlugs[project.slug];
    const { data: old } = legacy
      ? await db.from("projects").select("id").eq("slug", legacy).maybeSingle()
      : { data: null };
    if (old) {
      check(project.slug, await db.from("projects").update(row).eq("id", old.id));
      console.log(`  project ${project.slug}: took over old row "${legacy}"`);
    } else {
      check(project.slug, await db.from("projects").insert({ ...row, category: "Submission" }));
      console.log(`  project ${project.slug}: inserted`);
    }
  }
}

async function seedProfile() {
  const { data: existing } = await db.from("site_settings").select("id").eq("key", "profile").maybeSingle();
  if (existing && !force) return console.log("  profile: exists, skipped");
  check("profile", await db.from("site_settings").upsert({
    key: "profile", value: profile, is_public: true,
    description: "Hero cover fields and 'open for projects' status",
  }, { onConflict: "key" }));
  console.log(`  profile: ${existing ? "updated" : "inserted"}`);
}

async function seedLabReport() {
  const rows = [
    { key: "method", value: method, description: "Lab Report: Procedure (5 method steps)" },
    { key: "principles", value: principles, description: "Lab Report: Conclusion (3 principles)" },
  ];
  for (const row of rows) {
    const { data: existing } = await db.from("site_settings").select("id").eq("key", row.key).maybeSingle();
    if (existing && !force) { console.log(`  ${row.key}: exists, skipped`); continue; }
    check(row.key, await db.from("site_settings").upsert({ ...row, is_public: true }, { onConflict: "key" }));
    console.log(`  ${row.key}: ${existing ? "updated" : "inserted"}`);
  }
}

async function seedExperience() {
  const rows = experience.map((item, index) => ({
    slug_id: item.id, role: item.role, company: item.company, period: item.period,
    is_current: Boolean(item.current), location: item.location || null,
    description: item.description || null, points: item.points || [],
    display_order: index + 1, status: "published",
  }));
  check("experiences", await db.from("experiences").upsert(rows, { onConflict: "slug_id", ignoreDuplicates: !force }));
  console.log(`  experiences: ${rows.length} ${force ? "upserted" : "ensured"}`);
}

async function seedSkills() {
  for (const [index, group] of capabilities.entries()) {
    check(group.category, await db.from("skill_categories").upsert(
      { name: group.category, index_label: group.index, display_order: index + 1 },
      { onConflict: "name", ignoreDuplicates: !force }));
    const { data: category } = await db.from("skill_categories").select("id").eq("name", group.category).single();
    const { data: have } = await db.from("skills").select("name").eq("category_id", category.id);
    const known = new Set((have || []).map(skill => skill.name));
    const missing = group.skills
      .map((name, order) => ({ category_id: category.id, name, display_order: order + 1, status: "published" }))
      .filter(skill => !known.has(skill.name));
    if (missing.length) check(group.category, await db.from("skills").insert(missing));
    console.log(`  skills ${group.category}: ${missing.length} added`);
  }
}

console.log(`Seeding ${force ? "(force)" : ""}…`);
try {
  await seedProjects();
  await seedProfile();
  await seedLabReport();
  await seedExperience();
  await seedSkills();
  console.log("Done.");
} catch (err) {
  console.error("Seed failed:", err.message);
  process.exit(1);
}
