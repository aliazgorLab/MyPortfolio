"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminDatabase, successResponse, errorResponse } from "./helpers.js";

const COLUMNS = "id, name, email, subject, message, read, created_at";

/** Newest first. Admin identity is verified before the (service-role) query runs. */
export async function listMessagesAction() {
  try {
    const { supabase } = await requireAdminDatabase();
    const { data, error } = await supabase
      .from("contact_messages")
      .select(COLUMNS)
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw error;
    return successResponse(data || []);
  } catch (err) {
    return errorResponse(err);
  }
}

export async function setMessageReadAction(id, read) {
  try {
    const { supabase } = await requireAdminDatabase();
    const messageId = z.string().uuid().parse(id);
    const { error } = await supabase.from("contact_messages").update({ read: Boolean(read) }).eq("id", messageId);
    if (error) throw error;
    revalidatePath("/admin/messages");
    return successResponse(null, read ? "Marked as read." : "Marked as unread.");
  } catch (err) {
    return errorResponse(err);
  }
}
