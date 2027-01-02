import { describe, expect, it } from "vitest";
import { DEFAULT_OFFER_OPTIONS, defaultOfferOptions } from "@/lib/domain/offer-options";
import { WEDDING_TABS, weddingTabsFor } from "@/lib/domain/wedding-tabs";
import { SAMPLE_QUOTE, sampleQuoteFor } from "@/lib/domain/quote-preview";
import { getTrade, photographerTrade } from "@/trades";
import { PHOTOGRAPHER_QUESTIONS, PHOTOGRAPHER_SHOTS } from "@/trades/photographer";

describe("sortie photographe inchangée", () => {
  const photo = getTrade("photographer");

  it("garde les raccourcis, la livraison et les textes d'accueil", () => {
    expect(photo.home.shortcuts.map((item) => item.label)).toEqual([
      "Mariages",
      "Devis & factures",
      "Messages",
      "Agenda",
      "Galerie",
    ]);
    expect(photo.home.shortcuts.at(-1)?.href).toBe("/galerie");
    expect(photo.labels.deliveryRow).toBe("Livraison");
    expect(photo.labels.deliveryEmpty).toBe("Aucune galerie en cours");
    expect(photo.labels.deliveryOne).toBe("1 galerie en cours");
    expect(photo.labels.deliveryMany).toBe("galeries en cours");
  });

  it("garde les 8 onglets de la fiche mariage et le bouton Livrer", () => {
    expect(weddingTabsFor("photographer").map((tab) => tab.label)).toEqual(WEDDING_TABS.map((tab) => tab.label));
    expect(photo.wedding.tabs.map((tab) => tab.label)).toEqual([
      "Aperçu",
      "Devis & factures",
      "Documents",
      "Planning du jour J",
      "Repérage",
      "Galerie & livraison",
      "Messages",
      "Équipe",
    ]);
    expect(photo.wedding.deliverLabel).toBe("Livrer");
    expect(photo.wedding.deliverHref("abc")).toBe("/mariage/abc/galerie");
    expect(photo.labels.publicationAuth).toBe("Autorisation de publication des photos");
    expect(photo.labels.scoutStepVenue("Château")).toBe("Confirmer le repérage à Château");
    expect(photo.labels.crewBrief("Alex")).toBe("Brief du second shooter, Alex");
  });

  it("garde l'écran livraisons photo", () => {
    expect(photo.delivery.photoBoard).toBe(true);
    expect(photo.delivery.heading).toBe("Livraisons");
    expect(photo.delivery.prepareLabel).toBe("Préparer la livraison");
    expect(photo.delivery.galleryHint("Léa & Hugo")).toBe("Préparer la galerie de Léa & Hugo");
    expect(photo.delivery.footerPrimary).toBe("Droit à l'image : accord du couple, des invités et des parents");
    expect(photo.delivery.footerSecondary).toBe("Galerie conservée 12 mois · Ventes et rétractation 14 jours · RGPD");
  });

  it("garde les options de devis et les clauses photo", () => {
    expect(defaultOfferOptions("photographer")).toEqual([...DEFAULT_OFFER_OPTIONS]);
    expect(photo.quotes.defaultOptions.map((option) => option.title)).toEqual([
      "Album 30 × 30 supplémentaire",
      "Page d’album en plus",
      "Coffret de tirages",
    ]);
    expect(photo.quotes.defaultOptions.map((option) => option.priceCents)).toEqual([65000, 2400, 32000]);
    expect(photo.quotes.quoteRights).toBe(
      "Le prestataire reste auteur des photographies. Après paiement intégral, il cède au couple, à titre non exclusif, les droits de reproduire et représenter les photos livrées pour un usage privé et non commercial, dans le monde entier, sur tous supports, pendant 50 ans. Toute diffusion publique ou commerciale nécessite un accord écrit distinct.",
    );
    expect(photo.quotes.invoiceRights).toBe(
      "Le prestataire reste auteur des photographies. Après paiement intégral, il cède au couple, à titre non exclusif, les droits de reproduire et représenter les photos livrées pour un usage privé et non commercial.",
    );
    expect(photo.quotes.albumSupply).toBe(true);
    expect(sampleQuoteFor("photographer").title).toBe(SAMPLE_QUOTE.title);
    expect(SAMPLE_QUOTE.title).toBe("Reportage photo du mariage");
  });

  it("garde la liste de prises et les blocs du jour J", () => {
    expect(photo.day.goldenHour).toBe(true);
    expect(photo.day.shotHeading).toBe("Photos à prendre");
    expect(photo.day.shotList).toEqual(PHOTOGRAPHER_SHOTS);
    expect(photo.day.shotList).toEqual([
      "Famille de la mariée",
      "Famille du marié",
      "Les témoins",
      "Les grands-parents",
      "Tous les invités",
    ]);
    expect(photo.day.coupleShotNote).toBe("La liste est tenue avec le photographe.");
    expect(photo.labels.crewSection).toBe("Second shooter");
    expect(photo.day.scoutLink).toBe(true);
  });

  it("garde le prompt IA et les questions du premier rendez-vous", () => {
    expect(photo.ai.leadDraftIntro).toBe("Tu prépares un brouillon pour un photographe.");
    expect(photo.firstMeeting.questions).toEqual(PHOTOGRAPHER_QUESTIONS);
    expect(photo.firstMeeting.questions).toHaveLength(21);
    expect(photo.firstMeeting.questions[0]?.title).toBe("Comment s'appellent les mariés ?");
    expect(photo.firstMeeting.questions[1]?.title).toBe("Comment les contacter ?");
    expect(photo.firstMeeting.questions[3]?.title).toBe("Quand se marient-ils ?");
    expect(photo.firstMeeting.questions[4]?.title).toBe("Où aura lieu la cérémonie ?");
    expect(photo.firstMeeting.questions[5]?.title).toBe("Où aura lieu la réception ?");
    expect(photo.firstMeeting.questions[9]?.title).toBe("Quel budget prévoient-ils pour les photos ?");
    expect(photo.firstMeeting.questions[16]?.title).toBe("Souhaitez-vous un album photo ?");
    expect(photo.firstMeeting.questions[17]?.title).toBe("Souhaitez-vous un second photographe ?");
    expect(photographerTrade.firstMeeting.shortThemes.Photographie).toBe("Photo");
  });
});

describe("wording neutre hors photo", () => {
  const dj = getTrade("dj");
  const other = getTrade("other");
  const missing = getTrade(null);

  it("retire galerie, album et second shooter des libellés communs", () => {
    for (const trade of [dj, other, missing]) {
      expect(trade.photoModules).toBe(false);
      expect(trade.home.shortcuts.map((item) => item.label)).not.toContain("Galerie");
      expect(trade.labels.deliveryRow).toBe("Suivi de prestation");
      expect(trade.labels.deliveryOne).toBe("1 prestation en cours");
      expect(trade.wedding.tabs.map((tab) => tab.label)).not.toContain("Galerie & livraison");
      expect(trade.wedding.tabs.map((tab) => tab.label)).not.toContain("Repérage");
      expect(trade.wedding.deliverLabel).not.toBe("Livrer");
      expect(trade.labels.publicationAuth).toBe("Autorisation de diffusion");
      expect(trade.labels.crewSection).toBe("Renforts");
      expect(trade.day.goldenHour).toBe(false);
      expect(trade.day.shotHeading).toBe("Points de contrôle");
      expect(trade.day.shotList?.join(" ")).not.toMatch(/photo/i);
      expect(trade.delivery.photoBoard).toBe(false);
      expect(trade.delivery.heading).toBe("Suivi de prestation");
      expect(trade.quotes.defaultOptions).toEqual([]);
      expect(defaultOfferOptions(trade.id === "generic" ? null : trade.id)).toEqual([]);
      expect(trade.quotes.quoteRights).not.toMatch(/photographie/i);
      expect(trade.quotes.invoiceRights).not.toMatch(/photographie/i);
      expect(trade.quotes.albumSupply).toBe(false);
      expect(trade.ai.leadDraftIntro).not.toMatch(/photographe/);
      expect(trade.firstMeeting.questions.map((question) => question.title).join(" ")).not.toMatch(/album|second photographe|photos/i);
      expect(trade.firstMeeting.questions[0]?.title).toBe("Comment s'appellent les mariés ?");
      expect(trade.firstMeeting.questions[1]?.title).toBe("Comment les contacter ?");
      expect(trade.firstMeeting.questions[3]?.title).toBe("Quand se marient-ils ?");
    }
  });

  it("oriente le raccourci principal selon le métier déjà ouvert", () => {
    expect(dj.home.shortcuts.at(-1)).toMatchObject({ href: "/musique", label: "Musique" });
    expect(getTrade("caterer").home.shortcuts.at(-1)?.href).toBe("/invites");
    expect(getTrade("florist").home.shortcuts.at(-1)?.href).toBe("/fleurs");
    expect(other.home.shortcuts.at(-1)?.href).toBe("/coffre-fort");
  });
});
