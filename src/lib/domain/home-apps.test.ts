import { describe, expect, it } from "vitest";
import { ACTION_TOUCHES, couplePrimaryEntries, homeApps, homeAttention, homeDetails, nextHomeAction, nextMoment, weatherLine, type HomeCounts } from "./home-apps";

const weddingId = "ac7f5c8d-4d7a-42ff-ae97-66f51f135cba";

describe("homeApps", () => {
  it("montre au couple les apps du mariage, pas celles d'un métier seul", () => {
    const labels = homeApps({ role: "couple", category: null, weddingId }).map((app) => app.label);
    expect(labels).toEqual([
      "Déroulé",
      "Invités",
      "Tables",
      "Régimes",
      "Budget",
      "Planning",
      "Musique",
      "Lieux",
      "Documents",
      "Messages",
      "Questions",
      "Prises",
      "Beauté",
      "Prestataires",
    ]);
  });

  it("limite le photographe à ses apps", () => {
    const labels = homeApps({ role: "vendor", category: "photographer", weddingId }).map((app) => app.label);
    expect(labels).toEqual(["Prises", "Déroulé", "Messages", "Lieux", "Documents", "Questions"]);
    expect(labels).not.toContain("Régimes");
    expect(labels).not.toContain("Musique");
    expect(labels).not.toContain("Budget");
  });

  it("ouvre la musique au DJ et lui cache les prises et les régimes", () => {
    const labels = homeApps({ role: "vendor", category: "dj", weddingId }).map((app) => app.label);
    expect(labels[0]).toBe("Musique");
    expect(homeApps({ role: "vendor", category: "dj", weddingId }).find((app) => app.id === "music")?.href).toBe(
      `/mariage/${weddingId}/musique`,
    );
    expect(homeApps({ role: "couple", category: null, weddingId }).find((app) => app.id === "guests")?.href).toBe(
      `/mariage/${weddingId}/invites`,
    );
    expect(labels).not.toContain("Prises");
    expect(labels).not.toContain("Régimes");
    expect(labels).not.toContain("Tables");
    expect(labels).not.toContain("Budget");
  });

  it("laisse les régimes au traiteur et au pâtissier", () => {
    expect(homeApps({ role: "vendor", category: "caterer", weddingId }).map((app) => app.label)).toContain("Régimes");
    expect(homeApps({ role: "vendor", category: "cake", weddingId }).map((app) => app.label)).toContain("Régimes");
    expect(homeApps({ role: "vendor", category: "florist", weddingId }).map((app) => app.label)).not.toContain("Régimes");
    expect(homeApps({ role: "vendor", category: "venue", weddingId }).map((app) => app.label)).toContain("Tables");
    expect(homeApps({ role: "vendor", category: "planner", weddingId }).map((app) => app.label)).toContain("Tables");
    expect(homeApps({ role: "vendor", category: "planner", weddingId }).map((app) => app.label)).not.toContain("Régimes");
    expect(homeApps({ role: "vendor", category: "planner", weddingId }).map((app) => app.label)).not.toContain("Budget");
  });

  it("met trois entrées devant l'accueil du couple", () => {
    const apps = homeApps({ role: "couple", category: null, weddingId, badges: { messages: 2, documents: 1 } });
    expect(couplePrimaryEntries(weddingId, apps).map((entry) => entry.label)).toEqual([
      "Jour J",
      "Prestataires et messages",
      "Documents",
    ]);
    expect(couplePrimaryEntries(weddingId, apps)[1]?.badge).toBe(2);
    expect(apps.map((app) => app.label)).toContain("Invités");
  });

  it("pose un badge sur l'app concernée", () => {
    const documents = homeApps({
      role: "couple",
      category: null,
      weddingId,
      badges: { documents: 2, messages: 0 },
    }).find((app) => app.id === "documents");
    expect(documents?.badge).toBe(2);
  });
});

describe("nextHomeAction", () => {
  it("propose une seule action, la signature d'abord", () => {
    const action = nextHomeAction({
      weddingId,
      role: "couple",
      days: 12,
      hasPlace: false,
      hasTimeline: false,
      pendingSign: true,
    });
    expect(action?.label).toBe("Signer un document");
  });

  it("ouvre le Jour J le jour même", () => {
    const action = nextHomeAction({
      weddingId,
      role: "vendor",
      days: 0,
      hasPlace: true,
      hasTimeline: true,
      pendingSign: false,
    });
    expect(action?.label).toBe("Ouvrir le Jour J");
  });
});

describe("actions courantes", () => {
  it("reste à deux touchers au plus depuis l'accueil", () => {
    for (const touches of Object.values(ACTION_TOUCHES)) {
      expect(touches).toBeLessThanOrEqual(2);
    }
    expect(ACTION_TOUCHES["voir le prochain moment"]).toBe(0);
    expect(ACTION_TOUCHES["cocher une prise"]).toBe(1);
    expect(ACTION_TOUCHES["ajouter un invité"]).toBe(1);
    expect(ACTION_TOUCHES["ouvrir un document"]).toBe(1);
    expect(ACTION_TOUCHES["répondre à un message"]).toBe(2);
    expect(ACTION_TOUCHES["placer un invité"]).toBe(2);
  });
});

describe("nextMoment", () => {
  it("prend le premier moment encore à venir", () => {
    expect(
      nextMoment(
        [
          { title: "Cérémonie", startsAt: "15:00" },
          { title: "Cocktail", startsAt: "16:30" },
        ],
        15 * 60 + 10,
      ),
    ).toEqual({ kind: "day", title: "Cocktail", time: "16h30" });
  });

  it("avant le jour J, ne montre pas une heure seule", () => {
    const line = nextMoment([{ title: "Dîner", startsAt: "22:30" }], 8 * 60, {
      daysUntil: 8,
      weddingDate: "2027-06-19",
    });
    expect(line?.time).toBe("19 juin · 22h30");
    expect(line?.time).not.toBe("22h30");
    expect(
      nextMoment([{ title: "Dîner", startsAt: "22:30" }], 8 * 60, {
        daysUntil: 8,
        weddingDate: "2027-06-19",
        preparation: { title: "Essai menu", dueOn: "2026-12-12" },
      }),
    ).toEqual({ kind: "preparation", title: "Essai menu", time: "12 décembre" });
  });
});

describe("sous-titres des tuiles", () => {
  const none: HomeCounts = {
    guests: 0,
    tables: 0,
    diets: 0,
    budgetCents: 0,
    tasks: 0,
    steps: 0,
    songs: 0,
    places: 0,
    documents: 0,
    questions: 0,
    shots: 0,
    beauty: 0,
    unread: 0,
    vendors: 0,
  };

  it("résume les données et n'écrit rien quand le compte est à zéro", () => {
    const details = homeDetails({
      ...none,
      guests: 10,
      tables: 3,
      diets: 4,
      steps: 5,
      documents: 1,
      unread: 2,
    });
    expect(details.guests).toBe("10 invités");
    expect(details.seating).toBe("3 tables");
    expect(details.diets).toBe("4 régimes");
    expect(details.day).toBe("5 étapes");
    expect(details.documents).toBe("1 document");
    expect(details.messages).toBe("2 non lus");
    expect(details.budget).toBeUndefined();
    expect(details.questions).toBeUndefined();
    expect(details.music).toBeUndefined();
    expect(details.beauty).toBeUndefined();
    expect(homeAttention({ ...none, guests: 10 })).toEqual({ budget: "0", questions: "0", music: "0", beauty: "0", places: "Lieu" });
    expect(homeAttention({ ...none, budgetCents: 1200, questions: 2, songs: 3, beauty: 1, places: 2, steps: 5 })).toEqual({});
    expect(details.planning).toBeUndefined();
    expect(details.places).toBeUndefined();
    expect(homeDetails({ ...none, guests: 1, unread: 1 })).toMatchObject({
      guests: "1 invité",
      messages: "1 non lu",
    });
  });
});

describe("weatherLine", () => {
  it("n'affiche la météo que dans les deux semaines", () => {
    expect(weatherLine(40, false)).toBeNull();
    expect(weatherLine(3, true)).toBe("Météo du jour J suivie");
    expect(weatherLine(0, false)).toBe("Météo du jour J");
  });
});
