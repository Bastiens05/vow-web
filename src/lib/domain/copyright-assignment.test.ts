import { describe, expect, it } from "vitest";
import {
  assignmentBillableTtcCents,
  assignmentClause,
  assignmentFromForm,
  assignmentInvoiceLine,
  assignmentVatMention,
  assignmentVatRate,
  defaultAssignment,
  validateAssignment,
} from "./copyright-assignment";

const base = defaultAssignment({
  authorName: "Camille Laurent",
  companyName: "Atelier Lumière",
  beneficiary: "Léa Martin & Hugo Bernard",
  vatExempt: true,
});

describe("cession de droits d'auteur", () => {
  it("inclut l'usage privé sans l'ajouter au total ni appliquer 10 %", () => {
    const assignment = { ...base, authorConfirmed: true };
    expect(assignment.priceMode).toBe("included");
    expect(assignmentBillableTtcCents(assignment)).toBe(0);
    expect(assignmentVatRate(assignment)).toBe(0);
    expect(assignmentVatMention(assignment).toLowerCase()).toContain("incluse");
    expect(assignmentClause(assignment, "leur mariage du 12 juin 2027").toLowerCase()).toContain("usage exclusivement personnel");
    expect(assignmentClause(assignment, "leur mariage du 12 juin 2027")).toContain("L. 121-1");
  });

  it("facture une extension réseaux sociaux avec franchise ou TVA 10 %", () => {
    const social = {
      ...defaultAssignment({
        usage: "social",
        authorName: "Camille Laurent",
        companyName: "Atelier Lumière",
        beneficiary: "Léa Martin & Hugo Bernard",
        vatExempt: false,
        vatNumber: "FR123",
      }),
      authorConfirmed: true,
      imageRightsOk: true,
      cessionConfirmed: true,
    };
    expect(social.priceMode).toBe("separate");
    expect(assignmentVatRate(social)).toBe(10);
    expect(assignmentBillableTtcCents(social)).toBe(16500);
    expect(assignmentInvoiceLine(social, "12 juin 2027", "D-2027-001")).toContain("TVA 10 %");

    const franchise = { ...social, vatExempt: true };
    expect(assignmentVatRate(franchise)).toBe(0);
    expect(assignmentInvoiceLine(franchise, "12 juin 2027", "D-2027-001")).toContain("L.233-3");
    expect(assignmentInvoiceLine(franchise, "12 juin 2027", "D-2027-001")).not.toContain("0 %");
  });

  it("conserve l'usage choisi dans le formulaire", () => {
    const form = new FormData();
    form.set("assignment_usage", "social");
    form.set("assignment_author", "on");
    form.set("assignment_reproduction", "on");
    form.set("assignment_representation", "on");
    form.set("assignment_image", "on");
    form.set("assignment_cession", "on");
    const assignment = assignmentFromForm(
      form,
      defaultAssignment({
        authorName: "Camille Laurent",
        companyName: "Atelier Lumière",
        beneficiary: "Léa Martin & Hugo Bernard",
        vatExempt: true,
      }),
    );
    expect(assignment.usage).toBe("social");
    expect(assignment.priceMode).toBe("separate");
    expect(assignment.amountCents).toBe(15000);
  });

  it("bloque l'envoi si un champ obligatoire manque", () => {
    expect(validateAssignment(base)).toContain("auteur");
    expect(validateAssignment({ ...base, authorConfirmed: true })).toBeNull();
  });
});
