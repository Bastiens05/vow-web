"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/server/session";
import { saveRdvAnswer } from "@/server/rdv-answers";

export async function savePremierRdvAnswer(formData: FormData): Promise<void> {
  const session = await requireSession();
  if (!session.vendor) return;
  const questionIndex = Number(formData.get("question") ?? 0);
  if (!Number.isInteger(questionIndex) || questionIndex < 1 || questionIndex > 40) return;
  await saveRdvAnswer(session.vendor.id, questionIndex, {
    fallback: String(formData.get("fallback") ?? "").trim(),
    note: String(formData.get("note") ?? "").trim(),
  });
  revalidatePath("/premier-rdv");
}
