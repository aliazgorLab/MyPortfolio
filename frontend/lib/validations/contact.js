import { z } from "zod";

export const CONTACT_SUBJECTS = ["Freelance project", "Job opportunity", "Collaboration", "Just saying hi"];

// Shared by the slip (inline validation) and app/api/contact/route.js (authoritative check).
// Limits mirror the CHECK constraints in backend/supabase/migrations/08_contact_messages.sql.
export const contactSchema = z.object({
  name: z.string().trim().min(1, "Please tell me your name.").max(80, "Keep your name under 80 characters."),
  email: z.string().trim().max(254, "That email is too long.").email("That email doesn't look right."),
  subject: z.enum(CONTACT_SUBJECTS, { message: "Pick a subject." }),
  message: z.string().trim().min(10, "A few more words, please (10+ characters).").max(4000, "Keep it under 4000 characters."),
});

/** { field: firstMessage } for inline errors. */
export function fieldErrors(error) {
  const errors = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (field && !errors[field]) errors[field] = issue.message;
  }
  return errors;
}
