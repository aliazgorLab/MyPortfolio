import { z } from "zod";

const optional = max => z.string().trim().max(max).default("");
const optionalUrl = z.string().trim().url("Must be a full URL (https://…)").or(z.literal("")).default("");
// Screenshots: a path in /public or an https URL (e.g. Supabase Storage public URL).
const imageSrc = z.string().trim().regex(/^(?:\/(?!\/)[^\s]*|https:\/\/[^\s]+)$/, "Use /images/… or an https:// URL");

export const submissionSchema = z.object({
  slug: z.string().trim().min(2).max(60)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and hyphens only"),
  no: z.string().trim().min(1, "Number is required").max(4),
  title: z.string().trim().min(1, "Title is required").max(120),
  oneLiner: optional(300),
  role: optional(120),
  stack: z.array(z.string().trim().min(1).max(60)).max(20).default([]),
  year: z.string().trim().regex(/^(\d{4})?$/, "Year must be 4 digits or empty").default(""),
  liveUrl: optionalUrl,
  githubUrl: optionalUrl,
  status: optional(60),
  confidential: z.boolean().default(false),
  images: z.array(z.object({
    src: imageSrc,
    caption: optional(200),
    alt: optional(200),
  })).max(12).default([]),
  problem: optional(4000),
  goal: optional(4000),
  process: z.array(z.object({
    step: z.string().trim().min(1, "Each process step needs a name").max(60),
    text: optional(600),
  })).max(8).default([]),
  solution: optional(6000),
  results: z.array(z.string().trim().min(1).max(300)).max(12).default([]),
  learned: optional(4000),
  published: z.boolean().default(false),
});

export const reorderSchema = z.array(z.string().uuid()).min(1).max(100);

export const profileSchema = z.object({
  name: z.string().trim().min(1).max(80),
  role: z.string().trim().max(120),
  portfolioYear: z.string().trim().max(12),
  openForProjects: z.boolean(),
  statusText: z.string().trim().max(80),
  location: z.string().trim().max(80),
  course: z.string().trim().max(80),
  department: z.string().trim().max(80),
  signature: z.string().trim().max(40),
  // Lab Report "Aim" paragraphs. Empty entries fall back to content/profile.js.
  about: z.array(z.string().trim().max(700)).max(2).default([]),
});

// Lab Report "Procedure": site_settings key 'method'.
export const methodSchema = z.array(z.object({
  step: z.string().trim().min(1, "Each step needs a name").max(40),
  text: z.string().trim().min(1, "Each step needs a line of text").max(200),
})).length(5, "The method has exactly 5 steps");

// Lab Report "Conclusion": site_settings key 'principles'.
export const principlesSchema = z.array(z.object({
  title: z.string().trim().min(1, "Each principle needs a title").max(40),
  text: z.string().trim().min(1, "Each principle needs a line of text").max(200),
})).length(3, "There are exactly 3 principles");
