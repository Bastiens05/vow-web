/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { homeApps, homeDetails, type HomeCounts } from "@/lib/domain/home-apps";
import { AppHome } from "./app-home";

vi.mock("@/server/actions/sheets", () => ({ addGuest: vi.fn() }));
vi.mock("@/server/actions/space", () => ({ sendMessage: vi.fn() }));
vi.mock("@/server/actions/shots", () => ({ toggleShot: vi.fn() }));
vi.mock("@/server/actions/suite", () => ({ assignSeat: vi.fn() }));

const weddingId = "ac7f5c8d-4d7a-42ff-ae97-66f51f135cba";

function home(role: "couple" | "vendor", category: "photographer" | "dj" | null) {
  return render(
    <AppHome
      weddingId={weddingId}
      days={12}
      next={null}
      weather={null}
      apps={homeApps({ role, category, weddingId })}
      quick={{
        nextMoment: { title: "Cérémonie", time: "15h00" },
        reply: null,
        shot: null,
        guest: null,
        tables: [],
        document: null,
        canAddGuest: role === "couple",
        canSeat: role === "couple",
        canToggleShot: role === "couple" || category === "photographer",
      }}
    />,
  );
}

describe("grille d'apps", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.useRealTimers();
  });

  it("filtre les tuiles selon le métier", () => {
    const { unmount } = home("couple", null);
    expect(screen.getByRole("link", { name: "Budget" }).getAttribute("href")).toBe(`/mariage/${weddingId}/budget`);
    expect(screen.getByRole("link", { name: "Régimes" })).toBeTruthy();
    unmount();
    home("vendor", "photographer");
    expect(screen.getByRole("link", { name: "Prises" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Régimes" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Musique" })).toBeNull();
  });

  it("annonce le DJ sans les régimes", () => {
    home("vendor", "dj");
    expect(screen.getByRole("link", { name: "Musique" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Régimes" })).toBeNull();
    expect(screen.queryByText("…")).toBeNull();
  });

  it("ouvre l'app avec le lien et le panneau avec le bouton ou Maj+Entrée", async () => {
    const user = userEvent.setup();
    home("couple", null);
    const day = screen.getByRole("link", { name: "Déroulé" });
    expect(day.getAttribute("href")).toBe(`/mariage/${weddingId}/jour`);
    expect(screen.queryByText(/Majuscule et Entrée/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Moment" })).toBeNull();
    expect(screen.queryByText("…")).toBeNull();
    await user.keyboard("{Escape}");
    day.focus();
    await user.keyboard("{Shift>}{Enter}{/Shift}");
    expect(screen.getByRole("dialog", { name: "Prochain moment" })).toBeTruthy();
  });

  it("montre le résumé réel et aucun point de suspension", () => {
    const counts: HomeCounts = {
      guests: 10,
      tables: 3,
      diets: 4,
      budgetCents: 0,
      tasks: 0,
      steps: 5,
      songs: 0,
      places: 0,
      documents: 1,
      questions: 0,
      shots: 0,
      beauty: 0,
      unread: 2,
      vendors: 0,
    };
    render(
      <AppHome
        weddingId={weddingId}
        days={13}
        next={null}
        weather={null}
        apps={homeApps({ role: "couple", category: null, weddingId, details: homeDetails(counts) })}
      />,
    );
    expect(screen.getByText("10 invités")).toBeTruthy();
    expect(screen.getByText("3 tables")).toBeTruthy();
    expect(screen.getByText("4 régimes")).toBeTruthy();
    expect(screen.getByText("5 étapes")).toBeTruthy();
    expect(screen.getByText("1 document")).toBeTruthy();
    expect(screen.getByRole("link", { name: /^Messages/ })).toBeTruthy();
    expect(screen.queryByText("…")).toBeNull();
  });

  it("ouvre le panneau avec un appui long sans suivre le lien", async () => {
    home("couple", null);
    const day = screen.getByRole("link", { name: "Déroulé" });
    fireEvent.mouseDown(day);
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(screen.getByRole("dialog", { name: "Prochain moment" })).toBeTruthy();
    fireEvent.click(day);
    expect(day.getAttribute("href")).toBe(`/mariage/${weddingId}/jour`);
  });
});
