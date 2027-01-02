import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { settingsPriceLabel, subscriptionSummary, syncedSubscriptionPlan } from "./subscription-summary";

describe("abonnement synchronisé", () => {
  it("affiche la formule du webhook, pas intended_plan", () => {
    const billing = {
      plan: "studio",
      intended_plan: "pro",
      status: "active",
      stripe_subscription_id: "sub_1",
      billing_interval: "year",
      current_period_end: "2028-01-02T00:00:00.000Z",
      discount_percent: 30,
    };
    expect(syncedSubscriptionPlan(billing)).toBe("studio");
    const summary = subscriptionSummary(billing);
    expect(summary.planLabel).toBe("Studio");
    expect(summary.intervalLabel).toBe("Annuel");
    expect(summary.priceLabel).toBe("483 €/an");
    expect(summary.nextDueLabel).toMatch(/2028/);
  });

  it("garde le tarif plein sans remise fondateurs", () => {
    const summary = subscriptionSummary({
      plan: "essentiel",
      intended_plan: "studio",
      status: "active",
      stripe_subscription_id: "sub_2",
      billing_interval: "month",
      current_period_end: "2027-02-02T00:00:00.000Z",
      discount_percent: null,
    });
    expect(summary.plan).toBe("essentiel");
    expect(summary.intervalLabel).toBe("Mensuel");
    expect(summary.priceLabel).toBe("29 €/mois");
  });

  it("la page Abonnement lit la formule synchronisée, pas intended_plan", () => {
    const page = readFileSync("src/app/(chrome)/abonnement/page.tsx", "utf8");
    expect(page).toContain("displayedVendorPlan(session.billing)");
    expect(page).toContain("subscriptionSummary");
    expect(page).toContain("Période");
    expect(page).toContain("Prochaine échéance");
    expect(page).not.toContain("intended_plan");
    expect(page).toContain('dynamic = "force-dynamic"');
    expect(page).not.toContain("revalidatePath");
  });

  it("affiche 273 € par an pour un fondateur Pro annuel", () => {
    const summary = subscriptionSummary({
      plan: "pro",
      status: "active",
      stripe_subscription_id: "sub_3",
      billing_interval: "year",
      current_period_end: "2028-01-02T00:00:00.000Z",
      discount_percent: 30,
      amount_cents: 27300,
    });
    expect(summary.priceLabel).toBe("273 €/an");
    expect(summary.nextDueLabel).toMatch(/2028/);
  });

  it("affiche le tarif fondateur même si Stripe renvoie le prix plein", () => {
    const yearly = subscriptionSummary({
      plan: "pro",
      status: "active",
      stripe_subscription_id: "sub_4",
      billing_interval: "year",
      discount_percent: 30,
      amount_cents: 39000,
    });
    const studio = subscriptionSummary({
      plan: "studio",
      status: "active",
      stripe_subscription_id: "sub_5",
      billing_interval: "month",
      discount_percent: 30,
      amount_cents: 6900,
    });
    expect(yearly.priceLabel).toBe("273 €/an");
    expect(studio.priceLabel).toBe("48,30 €/mois");
    expect(settingsPriceLabel("pro", "year", 30, 39000)).toBe("273 €/an (fondateur)");
  });
});
