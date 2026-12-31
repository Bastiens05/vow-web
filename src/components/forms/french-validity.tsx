"use client";

import { useEffect } from "react";

function messageFor(field: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement): string {
  const validity = field.validity;
  if (validity.valueMissing) return "Veuillez renseigner ce champ.";
  if (validity.typeMismatch && field instanceof HTMLInputElement && field.type === "email") {
    return "Indiquez une adresse e-mail valide.";
  }
  if (validity.typeMismatch) return "Cette valeur n'est pas valide.";
  if (validity.tooShort) return "Ce texte est trop court.";
  if (validity.tooLong) return "Ce texte est trop long.";
  if (validity.rangeUnderflow || validity.rangeOverflow) return "Cette valeur est hors limites.";
  if (validity.stepMismatch) return "Cette valeur n'est pas valide.";
  if (validity.patternMismatch) return "Le format attendu n'est pas respecté.";
  if (validity.badInput) return "Cette valeur n'est pas valide.";
  return "Veuillez vérifier ce champ.";
}

export function FrenchValidity() {
  useEffect(() => {
    function onInvalid(event: Event) {
      const field = event.target;
      if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement)) return;
      field.setCustomValidity("");
      if (!field.validity.valid) field.setCustomValidity(messageFor(field));
    }
    function clear(event: Event) {
      const field = event.target;
      if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement)) return;
      field.setCustomValidity("");
    }
    document.addEventListener("invalid", onInvalid, true);
    document.addEventListener("input", clear, true);
    document.addEventListener("change", clear, true);
    return () => {
      document.removeEventListener("invalid", onInvalid, true);
      document.removeEventListener("input", clear, true);
      document.removeEventListener("change", clear, true);
    };
  }, []);
  return null;
}
