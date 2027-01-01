"use client";

import { useActionState, useState } from "react";
import { prepareLogoFile } from "@/lib/images/prepare-logo";
import { safeFileName, validateUpload } from "@/lib/domain/uploads";
import { createClient } from "@/lib/supabase/client";
import { changePassword, closeOtherSessions } from "@/server/actions/account";
import { openBillingPortal } from "@/server/actions/billing";
import {
  saveCompanyProfile,
  saveDocumentPrefs,
  saveNotifyPrefs,
  saveOffer,
  saveOfferVat,
  savePaymentPrefs,
} from "@/server/actions/settings";
import { planLabel, type VendorPlan } from "@/lib/domain/plans";
import type { DocumentSettings } from "@/lib/domain/document-settings";
import { NextInvoiceForm } from "@/components/settings/next-invoice-form";

export function CompanyForm(props: {
  userId?: string;
  logoPath?: string | null;
  businessName: string;
  fullName: string;
  legalForm: DocumentSettings["legalForm"];
  siren: string;
  siret: string;
  vatFranchise: boolean;
  address: string;
  email: string;
  phone: string;
  focusSiret: boolean;
}) {
  const [state, action, pending] = useActionState(saveCompanyProfile, {});
  const [legalForm, setLegalForm] = useState(props.legalForm);
  const [vat, setVat] = useState(props.vatFranchise ? "franchise" : "assujetti");
  const [logoNote, setLogoNote] = useState("");
  async function onLogo(file: File | undefined) {
    if (!file || !props.userId) return;
    try {
      const prepared = await prepareLogoFile(file);
      const check = validateUpload(prepared, "photo");
      if (!check.ok) {
        setLogoNote(check.error);
        return;
      }
      const supabase = createClient();
      const path = `${props.userId}/logo-${crypto.randomUUID()}-${safeFileName(prepared.name)}`;
      const uploaded = await supabase.storage.from("vendor-media").upload(path, prepared, { contentType: prepared.type, upsert: false });
      if (uploaded.error) {
        setLogoNote(uploaded.error.message);
        return;
      }
      const { data: profile } = await supabase.from("vendor_profiles").select("id").eq("user_id", props.userId).maybeSingle();
      if (!profile) {
        setLogoNote("Enregistrez d'abord le nom commercial.");
        return;
      }
      const saved = await supabase.from("vendor_profiles").update({ logo_path: path }).eq("id", profile.id);
      setLogoNote(saved.error ? saved.error.message : "Logo enregistré.");
    } catch {
      setLogoNote("Cette image n'a pas pu être préparée.");
    }
  }
  return (
    <div className="form">
      <div className="group" style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <span className="logo">{props.fullName.slice(0, 2).toUpperCase() || "RL"}</span>
        <div>
          <label className="btn small">
            Changer le logo
            <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(event) => onLogo(event.target.files?.[0])} />
          </label>
          <p className="fine" style={{ marginTop: 6 }}>
            {logoNote || "PNG ou SVG, fond transparent de préférence."}
          </p>
        </div>
      </div>
      <form action={action}>
        <div className="group">
          <h3>Identité</h3>
          <div className="cols">
            <div className="field">
              <label htmlFor="business_name">Nom commercial</label>
              <input id="business_name" name="business_name" defaultValue={props.businessName} />
            </div>
            <div className="field">
              <label htmlFor="full_name">Nom et prénom</label>
              <input id="full_name" name="full_name" defaultValue={props.fullName} />
            </div>
          </div>
          <div className="field">
            <label>Statut</label>
            <input type="hidden" name="legal_form" value={legalForm} />
            <div className="choice">
              {(
                [
                  ["ei", "Entrepreneur individuel"],
                  ["micro", "Micro-entreprise"],
                  ["societe", "Société"],
                ] as const
              ).map(([id, label]) => (
                <button key={id} type="button" className={legalForm === id ? "on" : ""} onClick={() => setLegalForm(id)}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="cols">
            <div className="field">
              <label htmlFor="siren">SIREN</label>
              <input id="siren" defaultValue={props.siren} readOnly />
            </div>
            <div className="field">
              <label htmlFor="siret">SIRET</label>
              <input id="siret" name="siret" defaultValue={props.siret} inputMode="numeric" autoFocus={props.focusSiret} />
            </div>
          </div>
          <div className="field">
            <label>TVA</label>
            <input type="hidden" name="vat" value={vat} />
            <div className="choice">
              <button type="button" className={vat === "franchise" ? "on" : ""} onClick={() => setVat("franchise")}>
                Franchise en base de TVA
              </button>
              <button type="button" className={vat === "assujetti" ? "on" : ""} onClick={() => setVat("assujetti")}>
                Assujetti à la TVA
              </button>
            </div>
            <p className="fine" style={{ marginTop: 8 }}>
              En franchise : « TVA non applicable, art. L.233-3 du CIBS ». La mention « art. 293 B du CGI » reste disponible dans Documents.
            </p>
          </div>
        </div>
        <div className="group">
          <h3>Coordonnées</h3>
          <div className="cols">
            <div className="field">
              <label htmlFor="legal_address">Adresse professionnelle</label>
              <input id="legal_address" name="legal_address" defaultValue={props.address} />
            </div>
          </div>
          <div className="cols">
            <div className="field">
              <label htmlFor="contact_email">E-mail professionnel</label>
              <input id="contact_email" name="contact_email" defaultValue={props.email} />
            </div>
            <div className="field">
              <label htmlFor="contact_phone">Téléphone</label>
              <input id="contact_phone" name="contact_phone" defaultValue={props.phone} />
            </div>
          </div>
        </div>
        <div className="savebar">
          <button className="btn primary" type="submit" disabled={pending}>
            Enregistrer
          </button>
          <span className="fine">Les documents déjà émis gardent l’identité enregistrée au moment de leur émission.</span>
        </div>
        {state.error ? <p className="fine">{state.error}</p> : null}
        {state.success ? <p className="fine">{state.success}</p> : null}
      </form>
    </div>
  );
}

function Switch({ name, checked, label }: { name: string; checked: boolean; label: string }) {
  const [on, setOn] = useState(checked);
  return (
    <>
      <input type="hidden" name={name} value={on ? "on" : ""} />
      <button type="button" className="sw" role="switch" aria-checked={on} aria-label={label} onClick={() => setOn(!on)} />
    </>
  );
}

export function DocumentsForm({
  settings,
  nextInvoice,
  nextQuote,
  statusLabel,
}: {
  settings: DocumentSettings;
  nextInvoice: string;
  nextQuote: string;
  statusLabel: string;
}) {
  const [state, action, pending] = useActionState(saveDocumentPrefs, {});
  return (
    <form className="form" action={action}>
      <div className="group">
        <h3>Numérotation</h3>
        <div className="row">
          <div className="grow">
            Format<small>Préfixe, année, numéro continu sans trou</small>
          </div>
          <span className="end">F-2027-001</span>
        </div>
        <div className="row">
          <div className="grow">Prochaine facture</div>
          <span className="end">{nextInvoice}</span>
        </div>
        {process.env.FEATURE_PENNYLANE === "true" ? <NextInvoiceForm suggested={Number(nextInvoice.replace(/\D/g, "").slice(-3)) || 1} /> : null}
        <div className="row">
          <div className="grow">Prochain devis</div>
          <span className="end">{nextQuote}</span>
        </div>
        <div className="row">
          <div className="grow">Prochain avoir</div>
          <span className="end">A-2027-001</span>
        </div>
      </div>
      <div className="group">
        <h3>Mentions selon votre statut</h3>
        <div className="row">
          <div className="grow">
            Statut repris<small>Modifiable dans Profil et entreprise</small>
          </div>
          <span className="end">{statusLabel}</span>
        </div>
        <div className="row">
          <div className="grow">
            Mention « EI » à côté du nom<small>Obligatoire pour un entrepreneur individuel</small>
          </div>
          <button className="sw" type="button" role="switch" aria-checked={settings.showEi} aria-label="Mention EI" disabled />
        </div>
        <div className="row">
          <div className="grow">
            Franchise en base de TVA<small>« TVA non applicable, art. L.233-3 du CIBS »</small>
          </div>
          <Switch name="vat_franchise" checked={settings.vatFranchise} label="Franchise TVA" />
        </div>
        <div className="field">
          <label htmlFor="vat_mention">Mention de TVA</label>
          <select id="vat_mention" name="vat_mention" defaultValue={settings.vatMention}>
            <option value="cibs">TVA non applicable, art. L.233-3 du CIBS</option>
            <option value="cgi">TVA non applicable, art. 293 B du CGI</option>
          </select>
        </div>
        <div className="row insurance">
          <div className="grow">
            Assurance professionnelle<small>Assureur et couverture géographique, si vous en avez une</small>
          </div>
          <span className="end">
            <input id="insurance" name="insurance" defaultValue={settings.insurance} placeholder="À compléter" aria-label="Assurance professionnelle" />
          </span>
        </div>
      </div>
      <div className="group">
        <h3>Options</h3>
        <div className="row">
          <div className="grow">Signature électronique</div>
          <Switch name="e_sign" checked={settings.eSign} label="Signature électronique" />
        </div>
        <div className="row">
          <div className="grow">
            Suivi d’ouverture<small>Savoir si le couple a ouvert le devis</small>
          </div>
          <Switch name="open_tracking" checked={settings.openTracking} label="Suivi d’ouverture" />
        </div>
        <div className="row">
          <div className="grow">
            Échéancier automatique<small>Acompte à la signature, solde avant le mariage</small>
          </div>
          <Switch name="auto_schedule" checked={settings.autoSchedule} label="Échéancier automatique" />
        </div>
        <div className="row">
          <div className="grow">
            Conditions générales en annexe<small>Jointes en page 2 de chaque devis, avant la signature</small>
          </div>
          <Switch name="cgv_annex" checked={settings.cgvAnnex} label="Conditions générales en annexe" />
        </div>
        <div className="row">
          <div className="grow">
            Exclure l’album personnalisé du droit de rétractation
            <small>
              Désactivé par défaut. Si vous l’activez, l’exclusion doit être annoncée avant la signature, sur la ligne de l’album et dans le
              formulaire de rétractation. Elle ne vaut que pour un album réellement confectionné sur mesure.
            </small>
          </div>
          <Switch name="album_exclusion" checked={settings.albumExclusion} label="Exclure l’album personnalisé du droit de rétractation" />
        </div>
      </div>
      <div className="savebar">
        <button className="btn primary" type="submit" disabled={pending}>
          Enregistrer
        </button>
        <a className="lnk" href="/apercu/devis">
          Voir un aperçu du devis
        </a>
      </div>
      {state.error ? <p className="fine">{state.error}</p> : null}
      {state.success ? <p className="fine">{state.success}</p> : null}
    </form>
  );
}

export function NotifyForm({
  inApp,
  email,
  push,
  reminders,
}: {
  inApp: boolean;
  email: boolean;
  push: boolean;
  reminders: boolean;
}) {
  return (
    <form className="form" action={saveNotifyPrefs}>
      <div className="row">
        <div className="grow">Dans l’application</div>
        <Switch name="notify_in_app" checked={inApp} label="Dans l’application" />
      </div>
      <div className="row">
        <div className="grow">
          Par e-mail<small>Nouveaux messages, devis signés, paiements reçus</small>
        </div>
        <Switch name="notify_email" checked={email} label="Par e-mail" />
      </div>
      <div className="row">
        <div className="grow">Sur le téléphone</div>
        <Switch name="notify_push" checked={push} label="Sur le téléphone" />
      </div>
      <div className="row">
        <div className="grow">
          Rappels<small>Échéances, livraisons, actions de l’agent à valider</small>
        </div>
        <Switch name="notify_reminders" checked={reminders} label="Rappels" />
      </div>
      <div className="savebar">
        <button className="btn primary" type="submit">
          Enregistrer
        </button>
      </div>
    </form>
  );
}

export function SecurityForm() {
  const [state, action, pending] = useActionState(changePassword, {});
  return (
    <div className="form">
      <form action={action}>
        <div className="group">
          <h3>Mot de passe</h3>
          <div className="field">
            <label htmlFor="current">Mot de passe actuel</label>
            <input id="current" name="current" type="password" autoComplete="current-password" />
          </div>
          <div className="field">
            <label htmlFor="password">Nouveau mot de passe</label>
            <input id="password" name="password" type="password" placeholder="8 caractères au minimum" />
          </div>
          <div className="field">
            <label htmlFor="confirm">Confirmation</label>
            <input id="confirm" name="confirm" type="password" />
          </div>
          <div className="savebar">
            <button className="btn primary" type="submit" disabled={pending}>
              Changer le mot de passe
            </button>
          </div>
          {state.error ? <p className="fine">{state.error}</p> : null}
          {state.success ? <p className="fine">{state.success}</p> : null}
        </div>
      </form>
      <div className="group">
        <h3>Double authentification</h3>
        <div className="row">
          <div className="grow">
            Code à usage unique<small>Application d’authentification ou SMS</small>
          </div>
          <button className="sw" type="button" role="switch" aria-checked={false} aria-label="Double authentification" />
        </div>
      </div>
      <div className="group">
        <h3>Sessions</h3>
        <div className="row">
          <div className="grow">
            Cet appareil<small>Session en cours</small>
          </div>
          <span className="end">Session actuelle</span>
        </div>
        <div className="savebar" style={{ marginTop: 18 }}>
          <form action={closeOtherSessions}>
            <button className="btn" type="submit">
              Fermer les autres sessions
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function SubscriptionPanel({ plan, price }: { plan: VendorPlan; price: string }) {
  return (
    <div className="form">
      <div className="plan">
        <div>
          <div className="fine">Formule actuelle</div>
          <div className="n">{planLabel(plan)}</div>
        </div>
        <div className="p">{price}</div>
      </div>
      <div className="savebar">
        <a className="btn" href="/abonnement">
          Changer de formule
        </a>
        <form action={openBillingPortal}>
          <button className="btn" type="submit">
            Moyen de paiement
          </button>
        </form>
        <form action={openBillingPortal}>
          <button className="btn ghost" type="submit">
            Résilier
          </button>
        </form>
      </div>
      <div className="group">
        <h3>Factures Ringlink</h3>
        <p className="fine">Les factures d&apos;abonnement apparaissent ici après le premier paiement.</p>
      </div>
      <p className="fine" style={{ marginTop: 18 }}>
        En cas de résiliation, vos mariages et documents restent consultables et exportables jusqu’à la fin de la période payée.
      </p>
    </div>
  );
}

export function OffersPanel({
  offers,
  kind,
  vatFranchise = true,
  vatMention = "cibs",
}: {
  offers: { id: string; title: string; description: string; price: string }[];
  kind: "formules" | "produits";
  vatFranchise?: boolean;
  vatMention?: "cibs" | "cgi";
}) {
  const [adding, setAdding] = useState(false);
  const [vat, setVat] = useState(vatFranchise ? "franchise" : "assujetti");
  return (
    <div className="form">
      {offers.map((offer) => (
        <div className="row" key={offer.id}>
          <div className="grow">
            {offer.title}
            {offer.description ? <small>{offer.description}</small> : null}
          </div>
          <span className="end">{offer.price}</span>
        </div>
      ))}
      {adding ? (
        <form action={saveOffer} className="savebar offer-add">
          <input name="title" placeholder={kind === "formules" ? "Nouvelle formule" : "Nouveau produit"} />
          <input name="description" placeholder="Description" />
          <input name="price" placeholder="Prix €" inputMode="decimal" />
          <button className="btn primary" type="submit">
            {kind === "formules" ? "Ajouter une formule" : "Ajouter un produit"}
          </button>
        </form>
      ) : (
        <div className="savebar">
          <button className="btn primary" type="button" onClick={() => setAdding(true)}>
            {kind === "formules" ? "Ajouter une formule" : "Ajouter un produit"}
          </button>
        </div>
      )}
      {kind === "formules" ? (
        <form action={saveOfferVat}>
          <div className="group">
            <h3>TVA</h3>
            <div className="field">
              <label>Régime de TVA</label>
              <input type="hidden" name="vat" value={vat} />
              <div className="choice">
                <button type="button" className={vat === "franchise" ? "on" : ""} onClick={() => setVat("franchise")}>
                  Franchise en base de TVA
                </button>
                <button type="button" className={vat === "assujetti" ? "on" : ""} onClick={() => setVat("assujetti")}>
                  Assujetti à la TVA
                </button>
              </div>
              <p className="fine" style={{ marginTop: 8 }}>
                {vat === "franchise"
                  ? "En franchise : « TVA non applicable, art. 293 B du CGI », avec la référence CIBS sur les documents."
                  : "Les prix des formules s’entendent TVA 20 % incluse."}
              </p>
            </div>
            <div className="field">
              <label htmlFor="offer_vat_mention">Mention de TVA</label>
              <select id="offer_vat_mention" name="vat_mention" defaultValue={vatMention}>
                <option value="cibs">TVA non applicable, art. L.233-3 du CIBS</option>
                <option value="cgi">TVA non applicable, art. 293 B du CGI</option>
              </select>
            </div>
          </div>
          <div className="group">
            <h3>Options</h3>
            <div className="row">
              <div className="grow">
                Album 30 × 30 supplémentaire<small>Ajouté à une formule ou commandé après la livraison</small>
              </div>
              <span className="end">650 €</span>
            </div>
            <div className="row">
              <div className="grow">
                Page d’album en plus<small>Option proposée avec la formule</small>
              </div>
              <span className="end">24 €</span>
            </div>
            <div className="row">
              <div className="grow">
                Coffret de tirages<small>Option proposée avec la formule</small>
              </div>
              <span className="end">320 €</span>
            </div>
          </div>
          <div className="savebar">
            <button className="btn primary" type="submit">
              Enregistrer
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}

export function PaymentsForm({ stripe, depositPercent, terms }: { stripe: boolean; depositPercent: number; terms: string }) {
  return (
    <form className="form" action={savePaymentPrefs}>
      <div className="row">
        <div className="grow">
          Compte Stripe<small>Les paiements arrivent directement sur votre compte</small>
        </div>
        <span className="end">{stripe ? "Connecté" : "Non connecté"}</span>
      </div>
      <div className="field">
        <label>Acompte par défaut</label>
        <div className="choice">
          {[20, 30, 40].map((value) => (
            <label key={value} className={depositPercent === value ? "on" : ""}>
              <input type="radio" name="deposit_percent" value={value} defaultChecked={depositPercent === value} /> {value} %
            </label>
          ))}
        </div>
      </div>
      <div className="field">
        <label htmlFor="payment_terms">Délai de paiement du solde</label>
        <input id="payment_terms" name="payment_terms" defaultValue={terms || "30 jours avant le mariage"} />
      </div>
      <div className="savebar">
        <button className="btn primary" type="submit">
          Enregistrer
        </button>
      </div>
    </form>
  );
}
