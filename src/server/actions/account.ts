"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isVendorCategory } from "@/lib/domain/categories";
import { coupleIntentReady, readSignupIntent } from "@/lib/domain/signup-intent";
import { slugify } from "@/lib/domain/slug";
import { messageFromError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/actions/auth";
import { requireSession } from "@/server/session";

export async function saveAccountName(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  const fullName = String(formData.get("full_name") ?? "").trim();
  if (fullName.length < 2 || fullName.length > 120) {
    return { error: "Indiquez votre nom (2 à 120 caractères)." };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ full_name: fullName }).eq("id", session.userId);
  if (error) return { error: messageFromError(error) };
  revalidatePath("/reglages");
  revalidatePath("/espace");
  return { success: "Nom enregistré." };
}

export async function saveNotificationPrefs(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      notify_in_app: formData.get("notify_in_app") === "on",
      notify_push: formData.get("notify_push") === "on",
      notify_email: formData.get("notify_email") === "on",
      notify_reminders: formData.get("notify_reminders") === "on",
    })
    .eq("id", session.userId);
  if (error) return { error: messageFromError(error) };
  revalidatePath("/reglages");
  return { success: "Préférences enregistrées." };
}

export async function recordMarketingOptout(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  void formData;
  await requireSession();
  const supabase = await createClient();
  const { error } = await supabase.rpc("record_marketing_optout", { p_vendor_id: null });
  if (error) {
    if (error.code === "PGRST202" || error.code === "PGRST205" || /schema cache|does not exist|Could not find/i.test(error.message ?? "")) {
      return { error: "La désinscription marketing n'est pas encore ouverte." };
    }
    return { error: messageFromError(error) };
  }
  revalidatePath("/reglages");
  return { success: "Désinscription enregistrée." };
}

export async function clearMarketingOptout(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  void formData;
  const session = await requireSession();
  const supabase = await createClient();
  const email = (session.email ?? session.profile.email).toLowerCase();
  const { error } = await supabase.from("marketing_optouts").delete().eq("email", email).is("vendor_id", null);
  if (error) return { error: messageFromError(error) };
  revalidatePath("/reglages");
  return { success: "Vous pouvez à nouveau recevoir les e-mails marketing." };
}

export async function changePassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  const current = String(formData.get("current") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (!current) return { error: "Indiquez le mot de passe actuel." };
  if (password.length < 8) return { error: "Le mot de passe doit contenir au moins 8 caractères." };
  if (password !== confirm) return { error: "Les deux mots de passe ne correspondent pas." };
  const supabase = await createClient();
  const email = session.email || session.profile.email;
  if (!email) return { error: "E-mail du compte introuvable." };
  const checked = await supabase.auth.signInWithPassword({ email, password: current });
  if (checked.error) return { error: "Le mot de passe actuel est incorrect." };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: messageFromError(error) };
  return { success: "Mot de passe mis à jour." };
}

export async function closeOtherSessions() {
  await requireSession();
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "others" });
  revalidatePath("/reglages");
}

export async function saveBusinessBasics(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (session.profile.role !== "vendor") return { error: "Réservé aux prestataires." };
  const businessName = String(formData.get("business_name") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const phone = String(formData.get("contact_phone") ?? "").trim();
  const category = String(formData.get("category") ?? "");
  if (businessName.length < 2 || businessName.length > 120) return { error: "Indiquez le nom commercial." };
  if (city.length > 120) return { error: "La ville est trop longue." };
  if (phone.length > 40) return { error: "Le téléphone est trop long." };
  if (!isVendorCategory(category)) return { error: "Choisissez un métier." };

  const supabase = await createClient();
  if (session.vendor) {
    const { error } = await supabase
      .from("vendor_profiles")
      .update({ business_name: businessName, city, contact_phone: phone, category })
      .eq("id", session.vendor.id);
    if (error) return { error: messageFromError(error) };
  } else {
    const { error } = await supabase.from("vendor_profiles").insert({
      user_id: session.userId,
      business_name: businessName,
      slug: slugify(businessName),
      category,
      city,
      contact_phone: phone,
    });
    if (error) return { error: messageFromError(error) };
  }
  revalidatePath("/reglages");
  revalidatePath("/espace");
  return { success: "Informations enregistrées." };
}

export async function createCoupleWedding(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (session.profile.role !== "couple") return { error: "Réservé aux mariés." };
  const intent = readSignupIntent(formData, "couple");
  if (!coupleIntentReady(intent)) return { error: "Indiquez le prénom, le nom et la date du mariage." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_couple_wedding", {
    p_partner_one: intent.partnerOne,
    p_partner_two: intent.partnerTwo,
    p_wedding_date: intent.weddingDate,
    p_city: intent.city,
    p_partner_one_last: intent.partnerOneLast,
    p_partner_two_last: intent.partnerTwoLast,
  });
  if (error || !data) return { error: error ? messageFromError(error) : "Le mariage n'a pas pu être créé." };
  revalidatePath("/espace");
  redirect(`/mariage/${data}`);
}
