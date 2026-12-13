"use server";

import { revalidatePath } from "next/cache";
import { requireAdminDatabase, successResponse, errorResponse } from "./helpers.js";
import { submissionSchema, reorderSchema, profileSchema, methodSchema, principlesSchema } from "../validations/submissions.js";
import { rowFromSubmission, submissionFromRow, SUBMISSION_COLUMNS } from "../submissions/shape.js";
import { profile as defaultProfile } from "../../content/profile.js";
import { method as defaultMethod, principles as defaultPrinciples } from "../../content/labReport.js";

// Every page that shows submissions: the home page (Submissions + hero Contents)
// and every case study (its "Next submission" link depends on the order).
function revalidateSite() {
  revalidatePath("/");
  revalidatePath("/work/[slug]", "page");
  revalidatePath("/admin/submissions");
}

const withOrder = row => ({ ...submissionFromRow(row), sortOrder: row.display_order });

export async function listSubmissionsAction() {
  try {
    // Admin identity is checked first; the query then runs server-side only.
    const { supabase } = await requireAdminDatabase();
    const { data, error } = await supabase
      .from("projects")
      .select(SUBMISSION_COLUMNS)
      .eq("is_submission", true)
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) throw error;
    return successResponse((data || []).map(withOrder));
  } catch (err) {
    return errorResponse(err);
  }
}

export async function saveSubmissionAction(id, payload) {
  try {
    const { supabase } = await requireAdminDatabase();
    const row = rowFromSubmission(submissionSchema.parse(payload));

    let result;
    if (id) {
      result = await supabase.from("projects").update(row)
        .eq("id", id).eq("is_submission", true).select(SUBMISSION_COLUMNS).single();
    } else {
      const { data: last } = await supabase.from("projects").select("display_order")
        .eq("is_submission", true).order("display_order", { ascending: false }).limit(1).maybeSingle();
      result = await supabase.from("projects")
        .insert({ ...row, category: "Submission", display_order: (last?.display_order ?? 0) + 1 })
        .select(SUBMISSION_COLUMNS).single();
    }
    if (result.error) throw result.error;

    revalidateSite();
    return successResponse(withOrder(result.data), id ? "Submission saved." : "Submission created.");
  } catch (err) {
    return errorResponse(err);
  }
}

export async function setSubmissionPublishedAction(id, published) {
  try {
    const { supabase } = await requireAdminDatabase();
    const { error } = await supabase.from("projects")
      .update({ status: published ? "published" : "draft" })
      .eq("id", id).eq("is_submission", true);
    if (error) throw error;
    revalidateSite();
    return successResponse(null, published ? "Published." : "Moved to draft.");
  } catch (err) {
    return errorResponse(err);
  }
}

/** ids: every submission id in the new order. */
export async function reorderSubmissionsAction(ids) {
  try {
    const { supabase } = await requireAdminDatabase();
    const order = reorderSchema.parse(ids);
    for (const [index, id] of order.entries()) {
      const { error } = await supabase.from("projects")
        .update({ display_order: index + 1 }).eq("id", id).eq("is_submission", true);
      if (error) throw error;
    }
    revalidateSite();
    return successResponse(null, "Order saved.");
  } catch (err) {
    return errorResponse(err);
  }
}

export async function deleteSubmissionAction(id) {
  try {
    const { supabase } = await requireAdminDatabase();
    const { error } = await supabase.from("projects").delete().eq("id", id).eq("is_submission", true);
    if (error) throw error;
    revalidateSite();
    return successResponse(null, "Submission deleted.");
  } catch (err) {
    return errorResponse(err);
  }
}

export async function getProfileAction() {
  try {
    const { supabase } = await requireAdminDatabase();
    const { data, error } = await supabase.from("site_settings").select("value").eq("key", "profile").maybeSingle();
    if (error) throw error;
    return successResponse({ ...defaultProfile, ...data?.value });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function saveProfileAction(payload) {
  try {
    const { supabase } = await requireAdminDatabase();
    const value = profileSchema.parse(payload);
    const { error } = await supabase.from("site_settings").upsert({
      key: "profile",
      value,
      description: "Hero cover fields and 'open for projects' status",
      is_public: true,
    }, { onConflict: "key" });
    if (error) throw error;
    revalidatePath("/");
    revalidatePath("/admin/profile");
    return successResponse(value, "Profile saved.");
  } catch (err) {
    return errorResponse(err);
  }
}

/** Lab Report method + principles (site_settings 'method' / 'principles'), falling back to content/labReport.js. */
export async function getLabReportAction() {
  try {
    const { supabase } = await requireAdminDatabase();
    const { data, error } = await supabase.from("site_settings").select("key, value").in("key", ["method", "principles"]);
    if (error) throw error;
    const stored = Object.fromEntries((data || []).map(row => [row.key, row.value]));
    const method = methodSchema.safeParse(stored.method);
    const principles = principlesSchema.safeParse(stored.principles);
    return successResponse({
      method: method.success ? method.data : defaultMethod,
      principles: principles.success ? principles.data : defaultPrinciples,
    });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function saveLabReportAction(payload) {
  try {
    const { supabase } = await requireAdminDatabase();
    const method = methodSchema.parse(payload?.method);
    const principles = principlesSchema.parse(payload?.principles);
    const { error } = await supabase.from("site_settings").upsert([
      { key: "method", value: method, is_public: true, description: "Lab Report: Procedure (5 method steps)" },
      { key: "principles", value: principles, is_public: true, description: "Lab Report: Conclusion (3 principles)" },
    ], { onConflict: "key" });
    if (error) throw error;
    revalidatePath("/");
    revalidatePath("/admin/profile");
    return successResponse({ method, principles }, "Lab Report saved.");
  } catch (err) {
    return errorResponse(err);
  }
}
