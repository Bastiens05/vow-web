import { invitationConfirmUrl } from "@/lib/domain/auth-confirm";
import { siteUrl } from "@/lib/env";
import { sendEmail } from "@/server/mail";
import { serviceClient } from "@/server/service";

type Admin = NonNullable<ReturnType<typeof serviceClient>>;

export async function findAuthUserByEmail(admin: Admin, email: string) {
  const clean = email.trim().toLowerCase();
  const profile = (
    await admin.from("profiles").select("id").ilike("email", clean.replace(/[%_\\]/g, "\\$&")).maybeSingle()
  ).data as { id?: string } | null;
  if (profile?.id) {
    const found = await admin.auth.admin.getUserById(profile.id);
    if (found.data.user) return found.data.user;
  }
  for (let page = 1; page <= 10; page += 1) {
    const listed = await admin.auth.admin.listUsers({ page, perPage: 200 });
    const match = listed.data.users.find((user) => user.email?.toLowerCase() === clean);
    if (match) return match;
    if ((listed.data.users.length ?? 0) < 200) break;
  }
  return null;
}

export async function buildInvitationConfirmUrl(input: {
  email: string;
  role: "couple" | "vendor";
  token: string;
  next?: string;
}): Promise<string | null> {
  const admin = serviceClient();
  if (!admin) return null;
  const next = input.next || `/invitation/${input.token}`;
  const existing = await findAuthUserByEmail(admin, input.email);
  const confirmed = Boolean(existing?.email_confirmed_at);
  const attempts: Array<"magiclink" | "invite"> = confirmed ? ["magiclink"] : existing ? ["invite", "magiclink"] : ["invite"];
  for (const type of attempts) {
    const generated = await admin.auth.admin.generateLink({
      type,
      email: input.email,
      options: {
        redirectTo: `${siteUrl()}/auth/callback`,
        data: { role: input.role, invitation_token: input.token },
      },
    });
    const hashed = generated.data.properties?.hashed_token;
    const verifyType = generated.data.properties?.verification_type || type;
    if (!generated.error && hashed) {
      return invitationConfirmUrl({
        site: siteUrl(),
        tokenHash: hashed,
        type: verifyType,
        next,
      });
    }
  }
  return null;
}

export async function invitationRecord(token: string) {
  const admin = serviceClient();
  if (!admin || !/^[0-9a-f]{64}$/.test(token)) return null;
  const { data } = await admin
    .from("invitations")
    .select("email, wedding_id, accepted_at, invited_role")
    .eq("token", token)
    .maybeSingle();
  return data;
}

/** Pose le mot de passe choisi à l'inscription sur le compte créé par l'invitation. */
export async function applyInvitedPassword(email: string, password: string, invitationToken: string): Promise<boolean> {
  if (password.length < 8) return false;
  const invite = await invitationRecord(invitationToken);
  if (!invite || invite.email.trim().toLowerCase() !== email.trim().toLowerCase()) return false;
  const admin = serviceClient();
  if (!admin) return false;
  const user = await findAuthUserByEmail(admin, email);
  if (!user) return false;
  const updated = await admin.auth.admin.updateUserById(user.id, {
    password,
    email_confirm: true,
  });
  return !updated.error;
}

export async function recoverUnconfirmedAccount(
  email: string,
  next: string,
  password?: string,
): Promise<"confirmed" | "mailed" | false> {
  const admin = serviceClient();
  if (!admin) return false;
  const user = await findAuthUserByEmail(admin, email);
  if (!user || user.email_confirmed_at) return false;
  if (password && password.length >= 8) {
    const updated = await admin.auth.admin.updateUserById(user.id, {
      password,
      email_confirm: true,
    });
    if (!updated.error) return "confirmed";
  }
  const url = await buildInvitationConfirmUrl({
    email,
    role: "couple",
    token: typeof user.user_metadata?.invitation_token === "string" ? user.user_metadata.invitation_token : "0".repeat(64),
    next,
  });
  if (!url) return false;
  const mailed = await sendEmail({
    to: email,
    subject: "Terminez votre inscription Ringlink",
    heading: "Votre compte vous attend",
    body: "Ouvrez ce lien pour confirmer votre adresse et rejoindre votre espace.",
    buttonLabel: "Confirmer mon adresse",
    buttonUrl: url,
  });
  return mailed ? "mailed" : false;
}
