"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { publicObjectUrl } from "@/lib/storage";
import { logoSrcWithVersion } from "@/lib/images/logo-src";
import { vendorAvatarName, vendorInitials } from "@/lib/domain/vendor-avatar";
import { prepareLogoFile } from "@/lib/images/prepare-logo";
import { safeFileName, validateUpload } from "@/lib/domain/uploads";
import { createClient } from "@/lib/supabase/client";
import { changePassword, closeOtherSessions } from "@/server/actions/account";
import { openBillingPortal } from "@/server/actions/billing";
import {
  saveCompanyProfile,
  saveDocumentPrefs,
  saveNotifyPrefsState,
  saveOfferState,
  saveFormulesState,
  savePaymentPrefsState,
} from "@/server/actions/settings";
import { planLabel, type VendorPlan } from "@/lib/domain/plans";
import type { DocumentSettings } from "@/lib/domain/document-settings";
import { NextInvoiceForm } from "@/components/settings/next-invoice-form";

export function CompanyForm(props: {
  userId?: string;
  logoPath?: string | null;
  businessName: string;
  fullName: string;
  firstName?: string;
  lastName?: string;
  legalForm: DocumentSettings["legalForm"];
  siren: string;
  siret: string;
  vatFranchise: boolean;
  vatNumber?: string;
  address: string;
  email: string;
  phone: string;
  mediator: string;
  mediatorWebsite?: string;
  focusSiret: boolean;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState(saveCompanyProfile, {});
  const [logoToast, setLogoToast] = useState<string | null>(null);
  const nameParts = props.fullName.trim().split(/\s+/).filter(Boolean);
  const [legalForm, setLegalForm] = useState(props.legalForm);
  const [vat, setVat] = useState(props.vatFranchise ? "franchise" : "assujetti");
  const [logoNote, setLogoNote] = useState("");
  const initialLogo = props.logoPath ? publicObjectUrl("vendor-media", props.logoPath) : null;
  const [logoSrc, setLogoSrc] = useState<string | null>(logoSrcWithVersion(initialLogo, props.logoPath));
  const [logoFailed, setLogoFailed] = useState(false);
  const toast = logoToast ?? state.success ?? null;
  async function onLogo(file: File | undefined) {
    if (!file || !props.userId) return;
    try {
      const preview = URL.createObjectURL(file);
      setLogoFailed(false);
      setLogoSrc(preview);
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
      if (saved.error) {
        setLogoNote(saved.error.message);
        return;
      }
      const remote = publicObjectUrl("vendor-media", path);
      setLogoFailed(false);
      setLogoSrc(logoSrcWithVersion(remote, Date.now()) ?? URL.createObjectURL(prepared));
      setLogoNote("Logo enregistré.");
      setLogoToast("Logo enregistré.");
      router.refresh();
    } catch {
      setLogoNote("Cette image n'a pas pu être préparée.");
    }
  }
  return (
    <div className="form">
      <div className="group" style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <span className="logo">
          {logoSrc && !logoFailed ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoSrc} alt="" onError={() => setLogoFailed(true)} style={{ width: "100%", height: "100%", objectFit: "contain", borderRadius: 14 }} />
          ) : (
            vendorInitials(vendorAvatarName(props.businessName, props.fullName))
          )}
        </span>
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
              <label htmlFor="first_name">Prénom</label>
              <input id="first_name" name="first_name" defaultValue={props.firstName ?? (nameParts.length > 1 ? nameParts.slice(0, -1).join(" ") : "")} />
            </div>
            <div className="field">
              <label htmlFor="last_name">Nom</label>
              <input id="last_name" name="last_name" defaultValue={props.lastName ?? (nameParts.length > 1 ? nameParts[nameParts.length - 1] : props.fullName)} />
            </div>
          </div>
          <div className="field">
            <label>Statut</label>
            <input type="hidden" name="legal_form" value={legalForm} />
            <div className="choice">
              {(
                [
                  ["micro", "EI micro-entrepreneur"],
                  ["ei", "EI au réel"],
                  ["eurl", "EURL"],
                  ["sasu", "SASU"],
                  ["sarl", "SARL"],
                  ["sas", "SAS"],
                  ["societe", "Autre"],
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
              <input id="siren" name="siren" defaultValue={props.siren} inputMode="numeric" />
              <p className="fine">Le SIREN identifie votre entreprise : il compte 9 chiffres.</p>
            </div>
            <div className="field">
              <label htmlFor="siret">SIRET</label>
              <input id="siret" name="siret" defaultValue={props.siret} inputMode="numeric" autoFocus={props.focusSiret} />
              <p className="fine">Le SIRET identifie l&apos;établissement : 14 chiffres, soit le SIREN suivi de 5 chiffres.</p>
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
              En franchise : « TVA non applicable, art. L.233-3 du CIBS ».
            </p>
            {vat === "assujetti" ? (
              <div className="field" style={{ marginTop: 12 }}>
                <label htmlFor="vat_number">Numéro de TVA intracommunautaire</label>
                <input id="vat_number" name="vat_number" defaultValue={props.vatNumber ?? ""} placeholder="FR + 11 caractères" />
              </div>
            ) : null}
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
          <div className="field">
            <label htmlFor="mediator">Médiateur de la consommation</label>
            <input id="mediator" name="mediator" defaultValue={props.mediator} placeholder="Nom du médiateur" />
          </div>
          <div className="field">
            <label htmlFor="mediator_website">Site internet du médiateur</label>
            <input id="mediator_website" name="mediator_website" defaultValue={props.mediatorWebsite ?? ""} placeholder="https://" />
          </div>
        </div>
        <div className="savebar">
          <button className="btn primary" type="submit" disabled={pending}>
            {pending ? "Enregistrement…" : "Enregistrer"}
          </button>
          <span className="fine">Les documents déjà émis gardent l’identité enregistrée au moment de leur émission.</span>
        </div>
        {state.error ? <p role="alert">{state.error}</p> : null}
        {state.success ? <p role="status">{state.success}</p> : null}
      </form>
      {toast ? (
        <p className="toast" role="status">
          {toast}
        </p>
      ) : null}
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
  nextAvoir,
  statusLabel,
}: {
  settings: DocumentSettings;
  nextInvoice: string;
  nextQuote: string;
  nextAvoir: string;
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
          <span className="end">{nextAvoir}</span>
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
        <div className="field">
          <label htmlFor="mediator">Médiateur de la consommation</label>
          <input id="mediator" name="mediator" defaultValue={settings.mediator} placeholder="Nom, adresse de saisine" />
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
  reminders,
  events = [],
}: {
  inApp: boolean;
  email: boolean;
  reminders: boolean;
  events?: { id: string; label: string; inApp: boolean; email: boolean; lockedEmail?: boolean }[];
}) {
  const [state, action, pending] = useActionState(saveNotifyPrefsState, {});
  return (
    <form className="form" action={action}>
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
        <div className="grow">
          Sur le téléphone — bientôt<small>Les notifications du téléphone ne sont pas encore disponibles.</small>
        </div>
        <button className="sw" type="button" role="switch" aria-checked={false} aria-label="Sur le téléphone — bientôt" disabled />
      </div>
      <div className="row">
        <div className="grow">
          Rappels<small>Échéances, livraisons, actions de l’agent à valider</small>
        </div>
        <Switch name="notify_reminders" checked={reminders} label="Rappels" />
      </div>
      {events.map((event) => (
        <div className="row" key={event.id}>
          <div className="grow">
            {event.label}
            {event.lockedEmail ? <small>Ces e-mails sont nécessaires au suivi de votre abonnement et restent activés.</small> : null}
          </div>
          <Switch name={`in_app_${event.id}`} checked={event.inApp} label={`${event.label} dans l’application`} />
          {event.lockedEmail ? (
            <input type="hidden" name={`email_${event.id}`} value="on" />
          ) : (
            <Switch name={`email_${event.id}`} checked={event.email} label={`${event.label} par e-mail`} />
          )}
        </div>
      ))}
      <div className="savebar">
        <button className="btn primary" type="submit" disabled={pending}>
          Enregistrer
        </button>
      </div>
      {state.success ? <p role="status">{state.success}</p> : null}
      {state.error ? <p role="alert">{state.error}</p> : null}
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

export function SubscriptionPanel({
  plan,
  price,
  portalReady,
  billingOpen = false,
  testMode = false,
  cancelAt = null,
  portalError = false,
  invoices = [],
  testerNote,
  planName,
}: {
  plan: VendorPlan;
  price: string;
  portalReady: boolean;
  billingOpen?: boolean;
  testMode?: boolean;
  cancelAt?: string | null;
  portalError?: boolean;
  invoices?: { id: string; number: string | null; created: string; amountCents: number; pdfUrl: string | null }[];
  testerNote?: string | null;
  planName?: string;
}) {
  return (
    <div className="form">
      <div className="plan">
        <div>
          <div className="fine">Formule actuelle</div>
          <div className="n">{planName ?? planLabel(plan)}</div>
        </div>
        <div className="p">{price}</div>
      </div>
      {cancelAt ? (
        <p className="fine" role="status">
          Résiliation prévue le {new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(cancelAt))}
        </p>
      ) : null}
      {portalError ? <p className="fine" role="alert">Le portail d&apos;abonnement n&apos;a pas pu s&apos;ouvrir. Réessayez, ou écrivez à contact@ringlink.fr.</p> : null}
      {testerNote ? (
        <p className="fine" style={{ marginTop: 12 }}>
          <span className="rounded-full border border-line px-2 py-0.5 text-xs">Testeur</span> {testerNote}
        </p>
      ) : null}
      <div className="savebar">
        {portalReady ? (
          <>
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
          </>
        ) : billingOpen ? (
          <>
            <a className="btn" href="/abonnement">
              Souscrire
            </a>
            <p className="fine">
              Le portail s&apos;ouvre après le premier abonnement.
              {testMode ? " Mode test : aucun prélèvement réel." : ""}
            </p>
          </>
        ) : (
          <>
            <button className="btn" type="button" disabled>
              Changer de formule
            </button>
            <button className="btn" type="button" disabled>
              Moyen de paiement
            </button>
            <button className="btn ghost" type="button" disabled>
              Résilier
            </button>
            <p className="fine">Disponible à l&apos;ouverture du paiement</p>
          </>
        )}
      </div>
      <div className="group">
        <h3>Factures Ringlink</h3>
        {invoices.length === 0 ? (
          <p className="fine">Les factures d&apos;abonnement apparaissent ici après le premier paiement.</p>
        ) : (
          <ul>
            {invoices.map((invoice) => (
              <li key={invoice.id} className="fine">
                {invoice.number ?? "Facture"} · {(invoice.amountCents / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2 })} €
                {invoice.created
                  ? ` · ${new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" }).format(new Date(invoice.created))}`
                  : ""}
                {invoice.pdfUrl ? (
                  <>
                    {" · "}
                    <a href={invoice.pdfUrl}>PDF</a>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="fine" style={{ marginTop: 18 }}>
        En cas de résiliation, vos mariages et documents restent consultables et exportables jusqu’à la fin de la période payée.
        La remise fondateurs, si elle vous a été accordée, est perdue à la résiliation.
      </p>
      <p className="fine" style={{ marginTop: 12 }}>
        <a href="/tarifs">Voir les tarifs</a>
      </p>
    </div>
  );
}

export function OffersPanel({
  offers,
  options = [],
  kind,
  vatFranchise = true,
  vatMention = "cibs",
}: {
  offers: { id: string; title: string; description: string; price: string; priceValue?: string }[];
  options?: { id: string; title: string; description: string; priceValue: string }[];
  kind: "formules" | "produits";
  vatFranchise?: boolean;
  vatMention?: "cibs" | "cgi";
}) {
  const [adding, setAdding] = useState(false);
  const [vatOpen, setVatOpen] = useState(false);
  const [vat, setVat] = useState(vatFranchise ? "franchise" : "assujetti");
  const [formulas, setFormulas] = useState(offers);
  const [editingFormula, setEditingFormula] = useState<string | null>(null);
  const [rows, setRows] = useState(options);
  const [editingOption, setEditingOption] = useState<number | null>(null);
  const [formulaState, formulaAction, formulaPending] = useActionState(saveFormulesState, {});
  const [offerState, offerAction, offerPending] = useActionState(saveOfferState, {});
  return (
    <div className="form">
      {kind === "formules" ? (
        <div className="formules-bar">
          <button className="lnk" type="button" onClick={() => setVatOpen((open) => !open)}>
            Changer de profil TVA
          </button>
        </div>
      ) : null}
      {kind === "formules" ? (
        <form action={formulaAction}>
          <input type="hidden" name="vat" value={vat} />
          <input type="hidden" name="vat_mention" value={vatMention} />
          <input type="hidden" name="option_count" value={rows.length} />
          {vatOpen ? (
            <div className="group">
              <h3>Profil TVA</h3>
              <div className="choice">
                <button type="button" className={vat === "franchise" ? "on" : ""} onClick={() => setVat("franchise")}>
                  Franchise en base de TVA
                </button>
                <button type="button" className={vat === "assujetti" ? "on" : ""} onClick={() => setVat("assujetti")}>
                  Assujetti à la TVA
                </button>
              </div>
            </div>
          ) : null}
          <div className="formula-grid">
          {formulas.map((offer) => (
            <div key={offer.id}>
              <input type="hidden" name="formula_id" value={offer.id} />
              {editingFormula === offer.id ? (
                <div className="offer-edit">
                  <input
                    name={`formula_title_${offer.id}`}
                    value={offer.title}
                    aria-label="Nom de la formule"
                    onChange={(event) =>
                      setFormulas((current) => current.map((row) => (row.id === offer.id ? { ...row, title: event.target.value } : row)))
                    }
                  />
                  <input
                    name={`formula_description_${offer.id}`}
                    value={offer.description}
                    aria-label="Description de la formule"
                    onChange={(event) =>
                      setFormulas((current) => current.map((row) => (row.id === offer.id ? { ...row, description: event.target.value } : row)))
                    }
                  />
                  <input
                    name={`formula_price_${offer.id}`}
                    value={offer.priceValue ?? ""}
                    inputMode="decimal"
                    aria-label="Prix de la formule"
                    onChange={(event) =>
                      setFormulas((current) => current.map((row) => (row.id === offer.id ? { ...row, priceValue: event.target.value } : row)))
                    }
                  />
                  <button className="btn ghost" type="button" onClick={() => setEditingFormula(null)}>
                    Fermer
                  </button>
                </div>
              ) : (
                <div className="offer-card">
                  <input type="hidden" name={`formula_title_${offer.id}`} value={offer.title} />
                  <input type="hidden" name={`formula_description_${offer.id}`} value={offer.description} />
                  <input type="hidden" name={`formula_price_${offer.id}`} value={offer.priceValue ?? ""} />
                  <div className="grow">
                    {offer.title}
                    {offer.description ? <small>{offer.description}</small> : null}
                    {offer.description ? null : null}
                  </div>
                  <span className="price">{offer.price}</span>
                  <button className="edit" type="button" aria-label={`Modifier ${offer.title}`} onClick={() => setEditingFormula(offer.id)}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M15 5l4 4M4 20l4.5-1L20 7.5a2.1 2.1 0 0 0-3-3L5.5 16 4 20z" />
                    </svg>
                  </button>
                </div>
              )}
            </div>
          ))}
          </div>
          {adding ? null : (
            <div className="savebar">
              <button className="btn primary" type="button" onClick={() => setAdding(true)}>
                Ajouter une formule
              </button>
            </div>
          )}
          <div className="group">
            <h3>Options</h3>
            <div className="option-grid">
            {rows.map((option, index) =>
              editingOption === index ? (
                <div className="offer-edit" key={`${option.id}-${index}`}>
                  <input
                    name={`option_title_${index}`}
                    value={option.title}
                    aria-label="Nom de l’option"
                    onChange={(event) =>
                      setRows((current) => current.map((row, rowIndex) => (rowIndex === index ? { ...row, title: event.target.value } : row)))
                    }
                  />
                  <input
                    name={`option_description_${index}`}
                    value={option.description}
                    aria-label="Description de l’option"
                    onChange={(event) =>
                      setRows((current) => current.map((row, rowIndex) => (rowIndex === index ? { ...row, description: event.target.value } : row)))
                    }
                  />
                  <input
                    name={`option_price_${index}`}
                    value={option.priceValue}
                    inputMode="decimal"
                    aria-label="Prix de l’option"
                    onChange={(event) =>
                      setRows((current) => current.map((row, rowIndex) => (rowIndex === index ? { ...row, priceValue: event.target.value } : row)))
                    }
                  />
                  <button
                    className="btn ghost"
                    type="button"
                    onClick={() => {
                      setRows((current) => current.filter((_, rowIndex) => rowIndex !== index));
                      setEditingOption(null);
                    }}
                  >
                    Retirer
                  </button>
                </div>
              ) : (
                <div className="offer-card" key={`${option.id}-${index}`}>
                  <input type="hidden" name={`option_title_${index}`} value={option.title} />
                  <input type="hidden" name={`option_description_${index}`} value={option.description} />
                  <input type="hidden" name={`option_price_${index}`} value={option.priceValue} />
                  <div className="grow">
                    {option.title || "Nouvelle option"}
                    {option.description ? <small>{option.description}</small> : null}
                  </div>
                  <span className="price">{option.priceValue ? `${option.priceValue.replace(".", ",")} €` : ""}</span>
                  <button className="edit" type="button" aria-label={`Modifier ${option.title || "l’option"}`} onClick={() => setEditingOption(index)}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M15 5l4 4M4 20l4.5-1L20 7.5a2.1 2.1 0 0 0-3-3L5.5 16 4 20z" />
                    </svg>
                  </button>
                </div>
              ),
            )}
            </div>
            <div className="savebar">
              <button
                className="btn"
                type="button"
                onClick={() => {
                  setRows((current) => {
                    setEditingOption(current.length);
                    return [...current, { id: `new-${current.length}`, title: "", description: "", priceValue: "" }];
                  });
                }}
              >
                Ajouter une option
              </button>
            </div>
          </div>
          <div className="savebar formules-save">
            <button className="btn primary" type="submit" disabled={formulaPending}>
              Enregistrer
            </button>
            <a className="lnk" href="/premier-rdv">
              Voir dans le rendez-vous
            </a>
          </div>
          {formulaState.success ? <p role="status">{formulaState.success}</p> : null}
          {formulaState.error ? <p role="alert">{formulaState.error}</p> : null}
          <p className="fine legal-foot">
            Album et tirages : vente de marchandises, comptée dans le plafond vente. Rétractation 14 jours, sauf album personnalisé.
          </p>
        </form>
      ) : (
        <>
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
            <form action={offerAction} className="savebar offer-add">
              <input name="title" placeholder="Nouveau produit" />
              <input name="description" placeholder="Description" />
              <input name="price" placeholder="Prix €" inputMode="decimal" />
              <button className="btn primary" type="submit" disabled={offerPending}>
                Ajouter un produit
              </button>
              {offerState.success ? <p role="status">{offerState.success}</p> : null}
            </form>
          ) : (
            <div className="savebar">
              <button className="btn primary" type="button" onClick={() => setAdding(true)}>
                Ajouter un produit
              </button>
            </div>
          )}
        </>
      )}
      {kind === "formules" && adding ? (
        <form id="offer-add" action={offerAction} className="savebar offer-add">
          <input name="title" placeholder="Nouvelle formule" />
          <input name="description" placeholder="Description" />
          <input name="price" placeholder="Prix €" inputMode="decimal" />
          <button className="btn primary" type="submit">
            Ajouter une formule
          </button>
        </form>
      ) : null}
    </div>
  );
}

export function PaymentsForm({ stripe, depositPercent, terms }: { stripe: boolean; depositPercent: number; terms: string }) {
  const [state, action, pending] = useActionState(savePaymentPrefsState, {});
  return (
    <form className="form" action={action}>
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
        <button className="btn primary" type="submit" disabled={pending}>
          Enregistrer
        </button>
      </div>
      {state.success ? <p role="status">{state.success}</p> : null}
      {state.error ? <p role="alert">{state.error}</p> : null}
    </form>
  );
}
