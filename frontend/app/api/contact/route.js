import { createHmac } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { contactSchema, fieldErrors } from "@/lib/validations/contact";

// Public endpoint for the Submission slip (#submit). Writes with the service role key;
// contact_messages has no anon/authenticated INSERT grant (migration 08).
const RATE_LIMIT = 3;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const MAX_BODY_BYTES = 16 * 1024;

const reply = (body, status = 200) => Response.json(body, { status });

function clientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0].trim() || request.headers.get("x-real-ip")?.trim() || "unknown";
}

// Store a keyed hash, never the raw IP.
function hashIp(ip) {
  const secret = process.env.CONTACT_IP_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  return createHmac("sha256", secret).update(ip).digest("hex");
}

export async function POST(request) {
  // Same-origin only: browsers always send Origin on cross-site POSTs.
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) {
    return reply({ error: "Cross-site submissions are not accepted." }, 403);
  }
  if (Number(request.headers.get("content-length") || 0) > MAX_BODY_BYTES) {
    return reply({ error: "That message is too large." }, 413);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return reply({ error: "Invalid request." }, 400);
  }

  // Honeypot: a hidden field people never see. Bots that fill it get a normal-looking success.
  if (typeof body?.website === "string" && body.website.trim() !== "") {
    return reply({ ok: true });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return reply({ error: "Please fix the highlighted fields.", fields: fieldErrors(parsed.error) }, 422);
  }

  const db = createAdminClient();
  if (!db) {
    console.error("Contact: SUPABASE_SERVICE_ROLE_KEY or NEXT_PUBLIC_SUPABASE_URL is not set.");
    return reply({ error: "Messages can't be received right now. Please email me directly." }, 503);
  }

  try {
    const ipHash = hashIp(clientIp(request));
    const since = new Date(Date.now() - RATE_WINDOW_MS).toISOString();
    const { count, error: countError } = await db
      .from("contact_messages")
      .select("id", { count: "exact", head: true })
      .eq("ip_hash", ipHash)
      .gte("created_at", since);
    // HEAD requests can fail without an error object (no body), so a missing count is a failure too.
    if (countError || count == null) throw countError || new Error("Rate-limit check failed.");
    if (count >= RATE_LIMIT) {
      return reply({ error: "You've sent a few already. Please try again in 10 minutes, or email me directly." }, 429);
    }

    const { error } = await db.from("contact_messages").insert({ ...parsed.data, ip_hash: ipHash });
    if (error) throw error;
    return reply({ ok: true }, 201);
  } catch (err) {
    console.error("Contact: failed to save message:", err?.message || err);
    return reply({ error: "Something went wrong saving your message. Please email me directly." }, 500);
  }
}
