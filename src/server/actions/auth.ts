"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isVendorCategory } from "@/lib/domain/categories";
import { isValidEmail } from "@/lib/domain/auth-routing";
import { safeNextPath } from "@/lib/domain/paths";
import { coupleIntentReady, coupleProfileName, intentMetadata, readSignupIntent, vendorIntentReady } from "@/lib/domain/signup-intent";
import { signupTermsAccepted, signupTermsError, signupTermsVersion } from "@/lib/domain/signup-terms";
import { slugify } from "@/lib/domain/slug";
import { normalizeEmail } from "@/lib/domain/validation";
import { otpCodeEnabled } from "@/lib/auth-providers";
import { siteUrl } from "@/lib/env";
import { supportMessage } from "@/lib/contact";
import { messageFromError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { invitationTokenFromNext } from "@/lib/domain/couple-notify";
import { landingPath } from "@/server/auth-landing";
import { materializeSignup } from "@/server/signup-materialize";
import { requireSession } from "@/server/session";

export type ActionState = {
  error?: string;
  success?: string;
};

function readRole(value: FormDataEntryValue | null): "vendor" | "couple" | null {
  if (value === "vendor" || value === "couple") return value;
  return null;
}

export async function signIn(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");
  const next = safeNextPath(formData.get("next"));
  if (!email || password.length < 8) {
    return { error: "Indiquez votre e-mail et un mot de passe d'au moins 8 caractères." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: messageFromError(error) };
  redirect(await landingPath(supabase, next));
}

export async function signUp(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");
  const role = readRole(formData.get("role"));
  const intent = readSignupIntent(formData, role);
  const coupleName = coupleProfileName(intent);
  const fullName = role === "couple" && coupleIntentReady(intent)
    ? coupleName
    : intent.fullName || intent.businessName || coupleName;
  const requested = safeNextPath(formData.get("next"), "");

  if (role === "vendor" && (!String(formData.get("first_name") ?? "").trim() || !String(formData.get("last_name") ?? "").trim()) && fullName.split(/\s+/).filter(Boolean).length < 2) {
    return { error: "Indiquez le prénom et le nom." };
  }
  if (fullName.length < 2) return { error: "Indiquez votre nom." };
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { error: "Indiquez un e-mail valide." };
  }
  if (password.length < 8) {
    return { error: role === "vendor" ? "Mot de passe trop court." : "Le mot de passe doit contenir au moins 8 caractères." };
  }
  if (!role) return { error: "Choisissez un type de compte : prestataire ou couple." };
  if (!signupTermsAccepted(formData)) {
    return { error: role === "vendor" ? "Acceptez les CGV et les CGU." : signupTermsError(role) };
  }
  if (role === "vendor" && !vendorIntentReady(intent)) {
    return { error: "Indiquez le métier, l'identité, le statut, un SIRET valide, la TVA et le médiateur." };
  }
  if (role === "couple" && (intent.partnerOne || intent.partnerTwo || intent.weddingDate) && !coupleIntentReady(intent)) {
    return { error: "Indiquez le prénom, le nom et la date du mariage." };
  }

  const destination = requested.startsWith("/invitation/") || requested.startsWith("/equipe/") ? requested : "/espace";
  const invitationToken = invitationTokenFromNext(destination);

  const supabase = await createClient();
  await rememberAuthNext(destination);
  if (invitationToken) {
    const finished = await finishInvitedSignup({
      supabase,
      email,
      password,
      invitationToken,
      destination,
      intent: { ...intent, fullName, role },
    });
    if (finished) return finished;
  }
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${siteUrl()}/auth/callback`,
      data: {
        ...intentMetadata({ ...intent, fullName, role }),
        role,
        full_name: fullName,
        terms_accepted_at: new Date().toISOString(),
        terms_version: signupTermsVersion(role),
      },
    },
  });
  if (error) {
    const message = messageFromError(error);
    if (message.includes("existe déjà") || error.message.toLowerCase().includes("already")) {
      const { recoverUnconfirmedAccount } = await import("@/server/invitation-link");
      const recovered = await recoverUnconfirmedAccount(email, destination, password);
      if (recovered === "confirmed") {
        const signed = await supabase.auth.signInWithPassword({ email, password });
        if (!signed.error && signed.data.user) {
          await materializeSignup(supabase, signed.data.user.id, { ...intent, fullName, role });
          if (destination.startsWith("/invitation/") || destination.startsWith("/equipe/")) redirect(destination);
          if (role === "vendor") redirect("/inscription/bienvenue");
          redirect(await landingPath(supabase, destination, true));
        }
      }
      if (recovered === "mailed") {
        return { success: "Un compte non confirmé existe déjà. Un nouveau lien vient d'être envoyé pour terminer l'inscription." };
      }
    }
    if (role === "vendor" && message.includes("existe déjà")) return { error: "E-mail déjà utilisé." };
    return { error: message };
  }
  if (!data.session || !data.user) {
    if (invitationToken) {
      const finished = await finishInvitedSignup({
        supabase,
        email,
        password,
        invitationToken,
        destination,
        intent: { ...intent, fullName, role },
      });
      if (finished) return finished;
    }
    const { recoverUnconfirmedAccount } = await import("@/server/invitation-link");
    const recovered = await recoverUnconfirmedAccount(email, destination, password);
    if (recovered === "confirmed") {
      const signed = await supabase.auth.signInWithPassword({ email, password });
      if (!signed.error && signed.data.user) {
        await materializeSignup(supabase, signed.data.user.id, { ...intent, fullName, role });
        if (destination.startsWith("/invitation/") || destination.startsWith("/equipe/")) redirect(destination);
        if (role === "vendor") redirect("/inscription/bienvenue");
        redirect(await landingPath(supabase, destination, true));
      }
    }
    return {
      error: "Le compte est créé, mais Supabase attend encore une confirmation par e-mail. Coupez « Confirm email » pour entrer tout de suite.",
    };
  }
  await supabase.auth.updateUser({ password });
  await materializeSignup(supabase, data.user.id, { ...intent, fullName, role });
  if (destination.startsWith("/invitation/") || destination.startsWith("/equipe/")) {
    redirect(destination);
  }
  if (role === "vendor") redirect("/inscription/bienvenue");
  redirect(await landingPath(supabase, destination, true));
}

async function finishInvitedSignup(input: {
  supabase: Awaited<ReturnType<typeof createClient>>;
  email: string;
  password: string;
  invitationToken: string;
  destination: string;
  intent: { fullName: string; role: "vendor" | "couple" } & ReturnType<typeof readSignupIntent>;
}): Promise<ActionState | null> {
  const { applyInvitedPassword, findAuthUserByEmail } = await import("@/server/invitation-link");
  const { serviceClient } = await import("@/server/service");
  const admin = serviceClient();
  const existing = admin ? await findAuthUserByEmail(admin, input.email) : null;
  if (!existing) return null;
  const saved = await applyInvitedPassword(input.email, input.password, input.invitationToken);
  if (!saved) return { error: "Le mot de passe n'a pas pu être enregistré. Réessayez." };
  const signed = await input.supabase.auth.signInWithPassword({ email: input.email, password: input.password });
  if (signed.error || !signed.data.user) {
    return { error: "Le compte est confirmé, mais la connexion avec ce mot de passe a échoué. Réessayez." };
  }
  await input.supabase.auth.updateUser({ password: input.password });
  await materializeSignup(input.supabase, signed.data.user.id, input.intent);
  redirect(input.destination);
}

export async function sendMagicLink(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const next = safeNextPath(formData.get("next"));
  if (!email) return { error: "Indiquez votre e-mail." };

  const supabase = await createClient();
  await rememberAuthNext(next);
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${siteUrl()}/auth/callback`,
      shouldCreateUser: false,
    },
  });
  if (error) return { error: messageFromError(error) };
  return { success: "Si un compte existe pour cette adresse, un lien de connexion vient d'être envoyé." };
}

export async function requestEmailCode(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const next = safeNextPath(formData.get("next"), "/espace");
  const role = readRole(formData.get("role"));
  const intent = readSignupIntent(formData, role);
  const create = formData.get("create") === "1";
  if (!isValidEmail(email)) return { error: "Indiquez un e-mail valide." };
  if (create && role === "vendor" && (intent.businessName || intent.category) && !vendorIntentReady(intent)) {
    return { error: "Indiquez le métier, l'identité, le statut, un SIRET valide, la TVA et le médiateur." };
  }
  if (create && role === "couple" && (intent.partnerOne || intent.partnerTwo || intent.weddingDate) && !coupleIntentReady(intent)) {
    return { error: "Indiquez le prénom, le nom et la date du mariage." };
  }

  const supabase = await createClient();
  await rememberAuthNext(next);
  const metadata = intentMetadata(intent);
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: create,
      emailRedirectTo: `${siteUrl()}/auth/callback`,
      data: Object.keys(metadata).length ? metadata : undefined,
    },
  });
  if (error) return { error: otpError(error.message, otpCodeEnabled()) };
  return { success: otpCodeEnabled() ? `code:${Date.now()}` : `link:${Date.now()}` };
}

export async function verifyEmailCode(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const token = String(formData.get("token") ?? "").replace(/\D/g, "");
  const next = safeNextPath(formData.get("next"), "/espace");
  if (!isValidEmail(email)) return { error: "Indiquez un e-mail valide." };
  if (!/^\d{6}$/.test(token)) return { error: "Le code comporte 6 chiffres." };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) return { error: "Code incorrect ou expiré. Demandez-en un nouveau." };
  redirect(await landingPath(supabase, next, true));
}

export async function startOAuth(provider: "google" | "apple", nextPath: string) {
  const supabase = await createClient();
  const next = safeNextPath(nextPath, "/espace");
  await rememberAuthNext(next);
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: `${siteUrl()}/auth/callback` },
  });
  if (error || !data.url) return;
  redirect(data.url);
}

export async function completeVendor(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const businessName = String(formData.get("business_name") ?? "").trim();
  const category = String(formData.get("category") ?? "");
  const city = String(formData.get("city") ?? "").trim();
  if (businessName.length < 2 || businessName.length > 120) return { error: "Indiquez le nom de votre activité." };
  if (!isVendorCategory(category)) return { error: "Choisissez votre métier." };
  if (city.length < 2 || city.length > 120) return { error: "Indiquez votre ville." };

  const supabase = await createClient();
  if (!session.profile.full_name) {
    await supabase.from("profiles").update({ full_name: businessName }).eq("id", session.userId);
  }
  if (!session.vendor) {
    const slug = `${slugify(businessName)}-${session.userId.slice(0, 4)}`;
    const { error } = await supabase.from("vendor_profiles").insert({
      user_id: session.userId,
      business_name: businessName,
      slug,
      category,
      city,
    });
    if (error) return { error: messageFromError(error) };
  } else {
    const { error } = await supabase.from("vendor_profiles").update({ business_name: businessName, category, city }).eq("id", session.vendor.id);
    if (error) return { error: messageFromError(error) };
  }
  redirect("/bienvenue?etape=logo");
}

async function rememberAuthNext(next: string) {
  const jar = await cookies();
  jar.set("vow-auth-next", next, { path: "/", maxAge: 60 * 30, sameSite: "lax", httpOnly: true });
}

function otpError(message: string, code: boolean): string {
  const lower = message.toLowerCase();
  if (lower.includes("rate") || lower.includes("once every")) {
    return code ? "Patientez un instant avant de redemander un code." : "Patientez un instant avant de renvoyer le lien.";
  }
  if (lower.includes("signups not allowed") || lower.includes("user not found") || lower.includes("signups")) {
    return "Aucun compte pour cette adresse. Créez-le d'abord.";
  }
  return supportMessage(code ? "L'envoi du code a échoué. Réessayez." : "L'envoi du lien a échoué. Réessayez.");
}

export async function requestPasswordReset(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  if (!isValidEmail(email)) return { error: "Indiquez un e-mail valide." };
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl()}/auth/callback?next=/mot-de-passe`,
  });
  if (error) return { error: supportMessage("L'envoi n'a pas abouti. Réessayez dans un instant.") };
  return { success: "Si un compte existe pour cette adresse, un e-mail permet de choisir un nouveau mot de passe." };
}

export async function setNewPassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireSession();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) return { error: "Le mot de passe doit contenir au moins 8 caractères." };
  if (password !== confirm) return { error: "Les deux mots de passe ne correspondent pas." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: messageFromError(error) };
  const next = safeNextPath(formData.get("next"), "/espace");
  redirect(next);
}

export async function preparePhoneFactor(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireSession();
  if (process.env.SMS_ENABLED !== "true") return { error: "Le SMS n'est pas activé." };
  const phone = String(formData.get("phone") ?? "").replace(/\s/g, "");
  if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
    return { error: "Indiquez le numéro au format international, par exemple +33600000000." };
  }
  return {
    success: "Le numéro est noté ici seulement. L'envoi du code attend un fournisseur SMS dans Supabase. Rien n'est activé.",
  };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
