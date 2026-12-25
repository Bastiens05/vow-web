"use client";

import { useId, useState, type MouseEvent } from "react";
import { fieldClass } from "@/components/ui/field";
import { formatFrenchDateInput, frenchDateToIso, isoToFrench, weddingDateMessage } from "@/lib/domain/french-date";
import { todayIso } from "@/lib/domain/format";
import { cn } from "@/lib/cn";

export function FrenchDateInput({
  name,
  required = false,
  defaultValue = "",
  value,
  onValueChange,
  className,
  intent = "any",
  ariaLabel,
}: {
  name: string;
  required?: boolean;
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  className?: string;
  intent?: "any" | "wedding";
  ariaLabel?: string;
}) {
  const pickerId = useId();
  const described = useId();
  const [draft, setDraft] = useState(defaultValue ? isoToFrench(defaultValue) : "");
  const [error, setError] = useState("");
  const shown = value ?? draft;

  function publish(next: string) {
    setDraft(next);
    onValueChange?.(next);
  }

  function apply(raw: string, previous: string) {
    const deleting = raw.length < previous.length && previous.endsWith("/") && raw === previous.slice(0, -1);
    const source = deleting ? previous.replace(/\D/g, "").slice(0, -1) : raw;
    const next = formatFrenchDateInput(source);
    publish(next);
    if (error) setError(messageFor(next));
  }

  function messageFor(next: string): string {
    if (!next) return required ? "Indiquez la date au format jj/mm/aaaa." : "";
    if (intent === "wedding") return weddingDateMessage(next, todayIso()) ?? "";
    if (!frenchDateToIso(next)) return "Cette date n'existe pas. Utilisez le format jj/mm/aaaa.";
    const year = Number(frenchDateToIso(next)?.slice(0, 4));
    if (year < 1900 || year > 2100) return "Choisissez une date entre 1900 et 2100.";
    return "";
  }

  function openOnDesktop(event: MouseEvent<HTMLInputElement>) {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!fine) return;
    const picker = event.currentTarget;
    if (typeof picker.showPicker !== "function") return;
    try {
      picker.showPicker();
    } catch {
      // The transparent field still receives the click.
    }
  }

  const iso = frenchDateToIso(shown) ?? "";

  return (
    <div>
      <div className="flex min-w-0 items-center gap-2">
        <input
          lang="fr"
          inputMode="numeric"
          autoComplete="off"
          placeholder="jj/mm/aaaa"
          aria-label={ariaLabel}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? described : undefined}
          required={required}
          value={shown}
          className={cn(fieldClass, "min-h-11 flex-1", className)}
          onChange={(event) => apply(event.target.value, shown)}
          onBlur={() => setError(messageFor(shown))}
        />
        <span className="relative inline-flex h-11 shrink-0">
          <span className="inline-flex h-11 items-center rounded-full border border-line px-3 text-sm text-ink" aria-hidden>
            Calendrier
          </span>
          <input
            id={pickerId}
            type="date"
            aria-label="Ouvrir le calendrier"
            value={iso}
            className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
            onClick={openOnDesktop}
            onChange={(event) => {
              const next = event.target.value ? isoToFrench(event.target.value) : "";
              publish(next);
              setError(messageFor(next));
            }}
          />
        </span>
      </div>
      <input type="hidden" name={name} value={iso || shown} />
      {error ? (
        <p id={described} className="mt-1.5 text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
