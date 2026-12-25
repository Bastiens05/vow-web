import type { Metadata } from "next";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AnswerForm, type AnswerItem } from "@/components/wedding/answer-form";
import { categoryLabel, isVendorCategory } from "@/lib/domain/categories";
import { isQuestionField } from "@/lib/domain/questions";
import { createClient } from "@/lib/supabase/server";
import { applyQuestionTemplate, sendQuestionnaire } from "@/server/actions/daypack";
import { getWeddingSpace } from "@/server/data";

export const metadata: Metadata = { title: "Questions" };

const STATUS: Record<string, string> = {
  draft: "Brouillon",
  sent: "Envoyé",
  answered: "Répondu",
};

export default async function QuestionsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const couple = space.role === "couple" || space.actingAsCouple;
  const supabase = await createClient();
  const { data: forms } = await supabase.from("questionnaires").select("id, vendor_id, title, status").eq("wedding_id", id).order("created_at");
  const ids = (forms ?? []).map((form) => form.id);
  const itemsResult = ids.length
    ? await supabase.from("questionnaire_items").select("id, questionnaire_id, prompt, answer, sort_order, field_type, choices").in("questionnaire_id", ids).order("sort_order")
    : { data: [], error: null };
  let itemRows = itemsResult.data ?? [];
  if (itemsResult.error && /field_type|choices/i.test(itemsResult.error.message ?? "")) {
    const again = await supabase.from("questionnaire_items").select("id, questionnaire_id, prompt, answer, sort_order").in("questionnaire_id", ids).order("sort_order");
    itemRows = (again.data ?? []).map((item) => ({ ...item, field_type: "text", choices: "" }));
  }
  const draftsResult = couple && ids.length
    ? await supabase.from("questionnaire_drafts").select("item_id, body").eq("wedding_id", id)
    : { data: [] as { item_id: string; body: string }[], error: null };
  const drafts = new Map((draftsResult.data ?? []).map((row) => [row.item_id, row.body]));
  const vendorId = space.session.vendor?.id ?? null;
  const visible = (forms ?? []).filter((form) => couple || form.vendor_id === vendorId);
  const mine = visible.find((form) => form.vendor_id === vendorId);
  const canPrepare = space.host && Boolean(vendorId);
  const category = space.session.vendor?.category;
  return (
    <div className="grid min-w-0 max-w-full gap-4">
      <header>
        <h1 className="font-serif text-4xl font-normal tracking-tight text-ink sm:text-5xl">Questions</h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
          {canPrepare
            ? `Un modèle pour ${category && isVendorCategory(category) ? categoryLabel(category) : "votre métier"}. Vous ne voyez que vos questions. Le couple répond en brouillon, puis envoie.`
            : "Répondez quand le prestataire vous envoie ses questions. Le brouillon reste chez vous jusqu'à l'envoi."}
        </p>
      </header>
      {canPrepare && !mine ? (
        <Card>
          <h2 className="text-lg font-semibold tracking-tight">Aucune question</h2>
          <p className="mt-1 text-sm text-muted">Texte, choix, date ou oui / non, selon le modèle du métier.</p>
          <form action={applyQuestionTemplate.bind(null, id)} className="mt-4">
            <input type="hidden" name="wedding_id" value={id} />
            <Button type="submit">Utiliser le modèle</Button>
          </form>
        </Card>
      ) : null}
      {visible.map((form) => {
        const rows = itemRows.filter((item) => item.questionnaire_id === form.id);
        const answerItems: AnswerItem[] = rows.map((item) => ({
          id: item.id,
          prompt: item.prompt,
          answer: item.answer,
          draft: drafts.get(item.id) ?? "",
          field: isQuestionField(item.field_type) ? item.field_type : "text",
          choices: item.choices,
        }));
        const own = form.vendor_id === vendorId;
        return (
          <Card key={form.id}>
            <p className="text-xs text-muted">{STATUS[form.status] ?? form.status}</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight">{form.title}</h2>
            {canPrepare && own ? (
              <ul className="mt-4 grid gap-3">
                {answerItems.map((item) => (
                  <li key={item.id} className="min-w-0">
                    <p className="break-words text-sm font-medium">{item.prompt}</p>
                    <p className="text-xs text-muted">{fieldLabel(item.field)}</p>
                    <p className="mt-1 break-words text-sm text-muted">{item.answer || "En attente de réponse"}</p>
                  </li>
                ))}
              </ul>
            ) : null}
            {canPrepare && own && form.status === "draft" ? (
              <form action={sendQuestionnaire} className="mt-4">
                <input type="hidden" name="id" value={form.id} />
                <input type="hidden" name="wedding_id" value={id} />
                <Button type="submit" variant="secondary">Envoyer au couple</Button>
              </form>
            ) : null}
            {couple && form.status !== "draft" ? (
              <AnswerForm weddingId={id} questionnaireId={form.id} items={answerItems} />
            ) : null}
          </Card>
        );
      })}
      {visible.length === 0 && couple ? <Alert tone="info">Aucune question pour le moment.</Alert> : null}
    </div>
  );
}

function fieldLabel(field: AnswerItem["field"]) {
  if (field === "choice") return "Choix";
  if (field === "date") return "Date";
  if (field === "yesno") return "Oui / non";
  return "Texte";
}
