"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { frenchDateToIso } from "@/lib/domain/french-date";
import { joinFieldAnswers } from "@/lib/domain/rdv-answers";
import { generateInvitationToken } from "@/lib/domain/token";
import { normalizeEmail } from "@/lib/domain/validation";
import { requireSession } from "@/server/session";
import { clearRdvAnswers, loadAllRdvAnswers, loadRdvAnswer, saveRdvAnswer } from "@/server/rdv-answers";
import { createClient } from "@/lib/supabase/server";

export async function savePremierRdvAnswer(formData: FormData): Promise<void> {
  const session = await requireSession();
  if (!session.vendor) return;
  const questionIndex = Number(formData.get("question") ?? 0);
  if (!Number.isInteger(questionIndex) || questionIndex < 1 || questionIndex > 40) return;
  const current = await loadRdvAnswer(session.vendor.id, questionIndex);
  const answerRaw = String(formData.get("answer") ?? "").trim();
  await saveRdvAnswer(session.vendor.id, questionIndex, {
    fallback: String(formData.get("fallback") ?? current.fallback).trim(),
    note: String(formData.get("note") ?? current.note).trim(),
    answer: answerRaw || current.answer,
  });
  revalidatePath("/premier-rdv");
}

export async function savePremierRdvStep(formData: FormData): Promise<void> {
  const session = await requireSession();
  if (!session.vendor) redirect("/espace");
  const questionIndex = Number(formData.get("question") ?? 0);
  const next = Number(formData.get("next") ?? 0);
  if (!Number.isInteger(questionIndex) || questionIndex < 1 || questionIndex > 40) redirect("/premier-rdv");
  const current = await loadRdvAnswer(session.vendor.id, questionIndex);
  const fields = formData.getAll("field").map((value) => String(value));
  const choices = formData.getAll("choice").map((value) => String(value).trim()).filter(Boolean);
  const choice = choices.join(" · ") || String(formData.get("choice") ?? "").trim();
  const direction = String(formData.get("direction") ?? "");
  const answer = choice || joinFieldAnswers(fields) || current.answer;
  await saveRdvAnswer(session.vendor.id, questionIndex, {
    fallback: current.fallback,
    note: current.note,
    answer,
  });
  revalidatePath("/premier-rdv");
  if (direction === "back") {
    const previous = Math.max(1, questionIndex - 1);
    redirect(`/premier-rdv?q=${previous}`);
  }
  if (Number.isInteger(next) && next >= 1) redirect(`/premier-rdv?q=${next}`);
  redirect("/premier-rdv?q=resume");
}

export async function finishPremierRdv(): Promise<void> {
  const session = await requireSession();
  if (!session.vendor) redirect("/espace");
  const answers = await loadAllRdvAnswers(session.vendor.id);
  const names = (answers["1"]?.answer ?? "").split("·").map((part) => part.trim());
  const contact = (answers["2"]?.answer ?? "").split("·").map((part) => part.trim());
  const dateRaw = answers["4"]?.answer ?? "";
  const ceremony = answers["5"]?.answer ?? "";
  const reception = answers["6"]?.answer ?? "";
  const one = names[0] || "Couple";
  const two = names[1] || "À venir";
  const date = frenchDateToIso(dateRaw);
  const venue = (reception || ceremony).trim();
  const cityGuess = venue.includes(",") ? venue.split(",").at(-1)?.trim() ?? venue : venue;
  const supabase = await createClient();
  const { data: weddingId, error } = await supabase.rpc("create_wedding", {
    p_partner_one: one.slice(0, 80),
    p_partner_two: two.slice(0, 80),
    p_wedding_date: date,
    p_venue_name: venue.slice(0, 160),
    p_venue_city: cityGuess.slice(0, 120),
    p_partner_one_last: "",
    p_partner_two_last: "",
  });
  if (error || !weddingId) redirect("/premier-rdv?q=resume&erreur=1");
  const email = normalizeEmail(contact[0] ?? "");
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    await supabase.rpc("create_invitation", {
      p_wedding_id: weddingId,
      p_email: email,
      p_role: "couple",
      p_token: generateInvitationToken(),
    });
  }
  await clearRdvAnswers(session.vendor.id);
  revalidatePath("/dossiers");
  revalidatePath("/espace");
  redirect(`/mariage/${weddingId}/inviter`);
}
