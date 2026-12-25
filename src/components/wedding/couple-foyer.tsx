import { TeslaWeddingHome, weddingTeslaModel } from "@/components/wedding/tesla-wedding-home";
import { categoryLabel, isVendorCategory } from "@/lib/domain/categories";
import { coupleProgress, coupleVendorNext } from "@/lib/domain/couple-home";
import { nextPreparation, retroProgress } from "@/lib/domain/retro";
import { formatLongDate } from "@/lib/domain/format";
import { daysUntil } from "@/lib/domain/next-actions";
import { homeApps } from "@/lib/domain/home-apps";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace } from "@/server/data";

export async function CoupleFoyer({ weddingId }: { weddingId: string }) {
  const space = await getWeddingSpace(weddingId);
  const supabase = await createClient();
  const vendors = space.members.filter((member) => member.role === "vendor");
  const vendorIds = vendors.map((member) => member.userId);
  const [questions, items, signatures, quotes, profiles, latest, tasks] = await Promise.all([
    supabase.from("questionnaires").select("id, vendor_id").eq("wedding_id", weddingId),
    supabase.from("questionnaire_items").select("answer, questionnaire_id"),
    supabase.from("signature_requests").select("status").eq("wedding_id", weddingId),
    supabase.from("quotes").select("status").eq("wedding_id", weddingId),
    vendorIds.length
      ? supabase.from("vendor_profiles").select("id, user_id, business_name, category").in("user_id", vendorIds)
      : Promise.resolve({ data: [] as { id: string; user_id: string; business_name: string; category: string }[] }),
    vendorIds.length
      ? supabase.from("messages").select("body, author_id, created_at").eq("wedding_id", weddingId).in("author_id", vendorIds).order("created_at", { ascending: false }).limit(1)
      : Promise.resolve({ data: [] as { body: string; author_id: string; created_at: string }[] }),
    supabase.from("wedding_tasks").select("title, due_on, done, removed").eq("wedding_id", weddingId),
  ]);

  const questionIds = new Set((questions.data ?? []).map((row) => row.id));
  const related = (items.data ?? []).filter((row) => questionIds.has(row.questionnaire_id));
  const unanswered = related.filter((row) => !row.answer.trim()).length;
  const pendingSignatures = (signatures.data ?? []).filter((row) => row.status === "pending").length;
  const quoteRows = quotes.data ?? [];
  const quotesToValidate = quoteRows.filter((row) => row.status === "sent").length;
  const taskRows = (tasks.data ?? []).filter((row) => !row.removed);
  const taskProgress = retroProgress(taskRows.map((row) => ({ done: row.done })));
  const progress = taskProgress.total === 0 ? null : coupleProgress(taskProgress.done, taskProgress.total);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const openTask = nextPreparation(
    taskRows.map((row) => ({ title: row.title, dueOn: row.due_on, done: row.done })),
    today,
  );
  const openQuestion = (questions.data ?? []).find((row) => related.some((item) => item.questionnaire_id === row.id && !item.answer.trim()));
  const profile = (profiles.data ?? []).find((row) => row.id === openQuestion?.vendor_id);
  const trade = profile && isVendorCategory(profile.category) ? categoryLabel(profile.category).toLowerCase() : null;
  const who = profile?.business_name || (trade ? `Votre ${trade}` : null);
  const baseNext = coupleVendorNext({
    weddingId,
    unanswered,
    pendingSignatures,
    quotesToValidate,
  });
  const vendorNext = baseNext && unanswered > 0 && who
    ? { ...baseNext, label: `${who} attend votre questionnaire` }
    : baseNext && pendingSignatures > 0 && who
      ? { ...baseNext, label: `${who} attend votre signature` }
      : baseNext && quotesToValidate > 0 && who
        ? { ...baseNext, label: `${who} attend la validation du devis` }
        : baseNext;
  const next = progress === null
    ? { label: "Commencez votre rétroplanning", href: `/mariage/${weddingId}/retroplanning` }
    : openTask
      ? { label: openTask.late ? `${openTask.title} est en retard` : openTask.title, href: `/mariage/${weddingId}/retroplanning` }
      : vendorNext;

  const authorId = latest.data?.[0]?.author_id;
  const authorProfile = (profiles.data ?? []).find((row) => row.user_id === authorId);
  const authorTrade = authorProfile && isVendorCategory(authorProfile.category) ? categoryLabel(authorProfile.category).toLowerCase() : null;
  const message = latest.data?.[0]
    ? {
        author: [authorProfile?.business_name, authorTrade].filter(Boolean).join(", ") || "Prestataire",
        body: latest.data[0].body.trim(),
      }
    : null;

  const apps = homeApps({ role: "couple", category: null, weddingId });
  const quick = ["vendors", "guests", "day", "budget", "documents"] as const;
  const tiles = quick.flatMap((id) => {
    const app = apps.find((item) => item.id === id);
    if (!app) return [];
    return [{ href: id === "day" ? `/mariage/${weddingId}/jour-j` : app.href, label: id === "day" ? "Jour J" : app.label }];
  });
  const shown = new Set(tiles.map((tile) => tile.href));
  const more = apps.filter((app) => !shown.has(app.href)).map((app) => ({ href: app.href, label: app.label }));
  const one = space.wedding.partner_one_name.trim();
  const two = space.wedding.partner_two_name.trim();

  void progress;
  void next;
  void message;
  void tiles;
  void more;
  const model = weddingTeslaModel({
    weddingId,
    role: "couple",
    dateLabel: formatLongDate(space.wedding.wedding_date),
    venue: [space.wedding.venue_name, space.wedding.venue_city].filter(Boolean).join(" · "),
    quoteDetail: quotesToValidate > 0 ? `${quotesToValidate} devis à valider` : "Devis et factures",
    documentDetail: "Contrats et pièces partagées",
  });
  const days = daysUntil(space.wedding.wedding_date, today);
  return (
    <TeslaWeddingHome
      actions={model.actions}
      rows={model.rows}
      title={[one, two].filter(Boolean).join(" & ") || space.title}
      dateLabel={formatLongDate(space.wedding.wedding_date)}
      countdown={days === null ? undefined : days > 0 ? `J-${days}` : days === 0 ? "Aujourd'hui" : "Mariage passé"}
    />
  );
}
