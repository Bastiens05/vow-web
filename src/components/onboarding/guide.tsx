"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AddressInput } from "@/components/ui/address-input";
import { VENDOR_CATEGORIES, categoryLabel, type VendorCategory } from "@/lib/domain/categories";
import { GUIDE_STEPS, type GuideScreen } from "@/lib/domain/onboarding";
import { saveGuideStep } from "@/server/actions/onboarding";

const ORDER: GuideScreen[] = [...GUIDE_STEPS.map((step) => step.id), "apercu"];

export function VendorGuide({
  initial,
  category,
  businessName,
  city,
  zone,
  price,
  email,
  phone,
  website,
  instagram,
  slug,
}: {
  initial: GuideScreen;
  category: string;
  businessName: string;
  city: string;
  zone: string;
  price: string;
  email: string;
  phone: string;
  website: string;
  instagram: string;
  slug: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState<GuideScreen>(initial);
  const [trade, setTrade] = useState(category);
  const [name, setName] = useState(businessName);
  const [town, setTown] = useState(city);
  const [area, setArea] = useState(zone);
  const [fare, setFare] = useState(price);
  const [mail, setMail] = useState(email);
  const [tel, setTel] = useState(phone);
  const [site, setSite] = useState(website);
  const [insta, setInsta] = useState(instagram);
  const [error, setError] = useState("");
  const index = Math.max(0, ORDER.indexOf(step));
  const number = Math.min(index + 1, 5);

  async function go(next: GuideScreen, skip: boolean) {
    const data = new FormData();
    data.set("step", step);
    data.set("next", next);
    data.set("category", trade);
    data.set("business_name", name);
    data.set("city", town);
    data.set("zone", area);
    data.set("starting_price", fare);
    data.set("contact_email", mail);
    data.set("contact_phone", tel);
    data.set("website", site);
    data.set("instagram", insta);
    if (skip) data.set("skip", "1");
    if (next === "apercu" && step === "contact") data.set("next", "apercu");
    const result = await saveGuideStep(data);
    if (result.error) {
      setError(result.error);
      return;
    }
    setError("");
    setStep(next);
  }

  async function finish() {
    const data = new FormData();
    data.set("finish", "1");
    await saveGuideStep(data);
    router.push("/espace");
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[#0A0A0A] px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] text-[#F5F1EA]">
      <p className="text-sm text-[#d4cdc2]">{step === "apercu" ? "Aperçu" : `Étape ${number}/5`}</p>
      <div className="mt-3 h-px bg-[rgba(245,241,234,0.2)]">
        <div className="h-px bg-[#F5F1EA]" style={{ width: `${(number / 5) * 100}%` }} />
      </div>
      <div className="mt-8 min-h-0 flex-1 overflow-y-auto">
        {step === "metier" ? (
          <>
            <h1 className="text-3xl font-medium">Quel est votre métier ?</h1>
            <div className="mt-6 grid grid-cols-2 gap-2">
              {VENDOR_CATEGORIES.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setTrade(value)}
                  className={`min-h-11 rounded-2xl border px-3 text-left text-sm ${trade === value ? "border-[#F5F1EA] bg-[#F5F1EA] text-[#0A0A0A]" : "border-[rgba(245,241,234,0.28)]"}`}
                >
                  {categoryLabel(value as VendorCategory)}
                </button>
              ))}
            </div>
          </>
        ) : null}
        {step === "activite" ? (
          <>
            <h1 className="text-3xl font-medium">Comment s&apos;appelle votre activité ?</h1>
            <label className="mt-6 block text-sm">Nom commercial
              <input value={name} onChange={(event) => setName(event.target.value)} className="mt-2 min-h-12 w-full rounded-2xl border border-[rgba(245,241,234,0.35)] bg-transparent px-3 text-base" />
            </label>
            <label className="mt-4 block text-sm">Ville
              <AddressInput name="city" mode="city" value={town} onValueChange={setTown} className="mt-2" />
            </label>
            <label className="mt-4 block text-sm">Zone
              <input value={area} onChange={(event) => setArea(event.target.value)} placeholder="Bordeaux et le vignoble" className="mt-2 min-h-12 w-full rounded-2xl border border-[rgba(245,241,234,0.35)] bg-transparent px-3 text-base" />
            </label>
          </>
        ) : null}
        {step === "photos" ? (
          <>
            <h1 className="text-3xl font-medium">Montrez votre travail</h1>
            <p className="mt-3 text-[#d4cdc2]">Le logo et les photos se déposent ensuite dans le profil. Cette étape peut être passée.</p>
          </>
        ) : null}
        {step === "tarif" ? (
          <>
            <h1 className="text-3xl font-medium">À partir de quel tarif ?</h1>
            <label className="mt-6 block text-sm">Prix de départ (€)
              <input inputMode="decimal" value={fare} onChange={(event) => setFare(event.target.value)} className="mt-2 min-h-12 w-full rounded-2xl border border-[rgba(245,241,234,0.35)] bg-transparent px-3 text-base" />
            </label>
          </>
        ) : null}
        {step === "contact" ? (
          <>
            <h1 className="text-3xl font-medium">Comment les couples vous joignent ?</h1>
            <label className="mt-6 block text-sm">E-mail<input value={mail} onChange={(event) => setMail(event.target.value)} className="mt-2 min-h-12 w-full rounded-2xl border border-[rgba(245,241,234,0.35)] bg-transparent px-3 text-base" /></label>
            <label className="mt-4 block text-sm">Téléphone<input value={tel} onChange={(event) => setTel(event.target.value)} className="mt-2 min-h-12 w-full rounded-2xl border border-[rgba(245,241,234,0.35)] bg-transparent px-3 text-base" /></label>
            <label className="mt-4 block text-sm">Site<input value={site} onChange={(event) => setSite(event.target.value)} className="mt-2 min-h-12 w-full rounded-2xl border border-[rgba(245,241,234,0.35)] bg-transparent px-3 text-base" /></label>
            <label className="mt-4 block text-sm">Instagram<input value={insta} onChange={(event) => setInsta(event.target.value)} className="mt-2 min-h-12 w-full rounded-2xl border border-[rgba(245,241,234,0.35)] bg-transparent px-3 text-base" /></label>
          </>
        ) : null}
        {step === "apercu" ? (
          <article className="rounded-3xl bg-[#F5F1EA] p-5 text-[#0A0A0A]">
            <p className="text-xs uppercase tracking-[0.16em]">{trade ? categoryLabel(trade as VendorCategory) : "Métier"}</p>
            <h1 className="mt-2 text-4xl font-medium">{name || "Votre activité"}</h1>
            <p className="mt-2 text-sm">{[town, area].filter(Boolean).join(" · ") || "Ville à préciser"}</p>
            {fare ? <p className="mt-3 text-sm">À partir de {fare} €</p> : null}
            <p className="mt-4 text-sm">{[site, insta && `@${insta.replace(/^@/, "")}`, tel].filter(Boolean).join(" · ")}</p>
            <p className="mt-6 text-xs text-[#3e3933]">Page publique {slug ? `/p/${slug}` : "après enregistrement du nom"}.</p>
          </article>
        ) : null}
        {error ? <p className="mt-4 text-sm text-[#e7a197]">{error}</p> : null}
      </div>
      <div className="mt-4 flex gap-2">
        {index > 0 ? (
          <button type="button" className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full border border-[rgba(245,241,234,0.35)]" onClick={() => setStep(ORDER[index - 1] ?? "metier")}>
            Retour
          </button>
        ) : null}
        {step !== "apercu" ? (
          <button type="button" className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full border border-[rgba(245,241,234,0.35)]" onClick={() => void go(ORDER[index + 1] ?? "apercu", true)}>
            Passer
          </button>
        ) : null}
        {step === "apercu" ? (
          <button type="button" className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-[#F5F1EA] text-[#0A0A0A]" onClick={() => void finish()}>
            Accéder à mon espace
          </button>
        ) : (
          <button type="button" className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-[#F5F1EA] text-[#0A0A0A]" onClick={() => void go(ORDER[index + 1] ?? "apercu", false)}>
            Continuer
          </button>
        )}
      </div>
    </div>
  );
}
