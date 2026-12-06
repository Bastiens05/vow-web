import type { Metadata } from "next";
import Link from "next/link";
import { CircleBoard, circlePeople, circlePlacement } from "@/components/wedding/circle-board";
import { ConfirmFactsButton, RemoveVendorButton } from "@/components/wedding/circle-actions";
import { CircleContactForm, RemoveCircleContactButton } from "@/components/wedding/circle-contact-form";
import { CircleNoteForm } from "@/components/wedding/circle-note";
import { isVendorCategory } from "@/lib/domain/categories";
import { CIRCLE_CONTACTS, parseCircleContacts, showsTradeSlices, slicesForTrade } from "@/lib/domain/circle";
import { factsFromJson } from "@/lib/domain/profile";
import { createClient } from "@/lib/supabase/server";
import { circleConfirmations } from "@/server/actions/circle";
import { getWeddingSpace } from "@/server/data";

export const metadata: Metadata = { title: "Cercle" };

export default async function CirclePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const couple = space.role === "couple" || space.actingAsCouple;
  const supabase = await createClient();
  const [{ data: directory }, { data: notes }] = await Promise.all([
    supabase.rpc("wedding_directory", { p_wedding_id: id }),
    supabase
      .from("messages")
      .select("id, body, created_at, author_id")
      .eq("wedding_id", id)
      .is("vendor_user_id", null)
      .order("created_at", { ascending: true })
      .limit(40),
  ]);
  const vendors = (directory ?? []).filter((person) => person.member_role === "vendor");
  const people = circlePeople(
    id,
    vendors.map((person) => ({
      userId: person.user_id,
      name: person.business_name || person.full_name || "Prestataire",
      category: person.category,
    })),
  );
  const trade = couple ? null : space.session.vendor?.category ?? null;
  const slices = slicesForTrade(trade);
  const confirmed = await circleConfirmations(id);
  const factSource = couple
    ? await supabase.from("wedding_profile").select("facts").eq("wedding_id", id).maybeSingle()
    : null;
  const slice = couple ? null : await supabase.rpc("my_profile_slice", { p_wedding: id });
  const facts = factsFromJson(couple ? factSource?.data?.facts : slice?.data);
  const extras = parseCircleContacts(facts[CIRCLE_CONTACTS]);
  const placed = circlePlacement(people, confirmed);
  return (
    <div className="min-h-dvh bg-ivory px-4 py-6 text-ink">
      <p className="text-sm text-muted">{couple ? "Espace mariés" : "Espace prestataire"}</p>
      <h1 className="mt-1 text-3xl font-medium">Cercle</h1>
      <p className="mt-2 max-w-md text-sm text-muted">
        Le couple est au centre. Chaque prestataire voit ce qui sert son métier. Les devis, contrats et messages privés restent dans sa bulle.
      </p>
      <div className="mt-6">
        <CircleBoard weddingId={id} coupleName={space.title} people={placed.ring} canAdd={couple} />
      </div>
      <ul className="mt-6 grid gap-3">
        {placed.pending.map((person) => (
          <li key={person.userId} className="rounded-2xl border border-line px-3 py-3 text-left">
            <span className="block">{person.name}</span>
            <span className="text-sm text-muted">{person.trade}</span>
            <span className="mt-1 block text-xs uppercase tracking-[0.12em] text-muted">
              {confirmed[person.userId] ? "À jour" : "Pas encore confirmé"}
            </span>
            {couple ? <SeenBy trade={vendors.find((row) => row.user_id === person.userId)?.category ?? null} /> : null}
            {couple ? <RemoveVendorButton weddingId={id} vendorUserId={person.userId} name={person.name} /> : null}
          </li>
        ))}
        {extras.map((contact) => (
          <li key={contact.id} className="rounded-2xl border border-line px-3 py-3">
            <span className="block">{contact.name}</span>
            <span className="text-sm text-muted">{contact.trade}</span>
            {contact.phone ? (
              <a className="mt-1 block text-sm underline" href={`tel:${contact.phone.replace(/\s/g, "")}`}>{contact.phone}</a>
            ) : null}
            <p className="mt-1 text-sm text-muted">Contact seulement. Aucune info du mariage ne lui est transmise.</p>
            {couple ? <RemoveCircleContactButton weddingId={id} contactId={contact.id} /> : null}
          </li>
        ))}
      </ul>
      {couple ? <CircleContactForm weddingId={id} /> : <ConfirmFactsButton weddingId={id} />}
      {showsTradeSlices(couple ? "couple" : "vendor") ? (
        <section className="mt-8">
          <h2 className="text-sm uppercase tracking-[0.16em] text-muted">Utile à votre métier</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {slices.map((slice) => (
              <li key={slice} className="rounded-full border border-line px-3 py-2 text-sm">
                {slice}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section className="mt-8">
        <h2 className="text-lg font-medium">Partagé</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <QuietLink href={`/mariage/${id}/jour`}>Déroulé</QuietLink>
          <QuietLink href={`/mariage/${id}/carte`}>Lieux</QuietLink>
          <QuietLink href={`/mariage/${id}/jour-j`}>Jour J</QuietLink>
          <QuietLink href={`/mariage/${id}/equipe`}>Contacts</QuietLink>
        </div>
      </section>
      <section className="mt-8">
        <h2 className="text-lg font-medium">Équipe du mariage</h2>
        <p className="mt-1 text-sm text-muted">Un fil pour tout le cercle. Il n&apos;est pas visible dans les échanges privés.</p>
        <ul className="mt-4 grid gap-3">
          {(notes ?? []).length === 0 ? <li className="text-sm text-muted">Aucun message d&apos;équipe.</li> : null}
          {(notes ?? []).map((note) => (
            <li key={note.id} className="rounded-2xl border border-line px-3 py-2 text-sm">
              {note.body}
            </li>
          ))}
        </ul>
        <CircleNoteForm weddingId={id} />
      </section>
    </div>
  );
}

function SeenBy({ trade }: { trade: string | null }) {
  const slices = trade && isVendorCategory(trade) ? slicesForTrade(trade) : [];
  return (
    <details className="mb-2 text-left text-sm">
      <summary className="min-h-11 cursor-pointer">Ce que voit ce prestataire</summary>
      <ul className="mt-1 grid gap-1 text-muted">
        {slices.map((slice) => (
          <li key={slice}>{slice}</li>
        ))}
      </ul>
    </details>
  );
}

function QuietLink({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm">
      {children}
    </Link>
  );
}
