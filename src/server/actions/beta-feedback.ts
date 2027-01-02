"use server";

import { revalidatePath } from "next/cache";
import {
  FEEDBACK_SCREENSHOT_MAX_BYTES,
  FEEDBACK_SCREENSHOT_TYPES,
  isFeedbackCategory,
} from "@/lib/domain/beta-testers";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/actions/auth";
import { notifyUser } from "@/server/notify";
import { requireSession } from "@/server/session";
import { serviceClient } from "@/server/service";

export async function submitBetaFeedback(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  const tester = Boolean(session.profile && "beta_tester" in session.profile && session.profile.beta_tester);
  if (!session.isAdmin && !tester) return { error: "Réservé aux testeurs." };
  const body = String(formData.get("body") ?? "").trim();
  const category = String(formData.get("category") ?? "");
  const pageUrl = String(formData.get("page_url") ?? "").slice(0, 2000);
  const viewport = String(formData.get("viewport") ?? "").slice(0, 40);
  if (!body) return { error: "Écrivez votre avis." };
  if (!isFeedbackCategory(category)) return { error: "Choisissez une catégorie." };

  const supabase = await createClient();
  let screenshotPath: string | null = null;
  const file = formData.get("screenshot");
  if (file instanceof File && file.size > 0) {
    if (!FEEDBACK_SCREENSHOT_TYPES.has(file.type)) return { error: "La capture doit être une image JPG, PNG ou WebP." };
    if (file.size > FEEDBACK_SCREENSHOT_MAX_BYTES) return { error: "La capture doit faire moins de 5 Mo." };
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    screenshotPath = `${session.userId}/${Date.now()}.${ext}`;
    const uploaded = await supabase.storage.from("beta-feedback").upload(screenshotPath, file, {
      contentType: file.type,
      upsert: false,
    });
    if (uploaded.error) return { error: "La capture n'a pas pu être envoyée." };
  }

  const { data: feedbackId, error } = await supabase.rpc("submit_beta_feedback" as never, {
    p_body: body,
    p_category: category,
    p_page_url: pageUrl,
    p_viewport: viewport,
    p_screenshot_path: screenshotPath,
  } as never);
  if (error || !feedbackId) return { error: "L'avis n'a pas pu être envoyé." };

  const admin = serviceClient();
  if (admin) {
    const { data: admins } = await admin.from("admins").select("user_id");
    for (const row of admins ?? []) {
      const { data: profile } = await admin.from("profiles").select("email").eq("id", row.user_id).maybeSingle();
      if (!profile?.email) continue;
      await notifyUser({
        userId: row.user_id,
        authorId: session.userId,
        eventType: "beta_feedback",
        eventKey: `beta-feedback:${String(feedbackId)}`,
        body: "Nouvel avis testeur",
        href: "/admin/avis",
        email: {
          to: profile.email,
          subject: "Nouvel avis testeur Ringlink",
          heading: "Nouvel avis testeur",
          body: `Un testeur a envoyé un avis (${category}).`,
          buttonLabel: "Ouvrir les avis",
        },
      });
    }
  }

  revalidatePath("/admin/avis");
  return { success: "Merci. Votre avis a bien été envoyé." };
}
