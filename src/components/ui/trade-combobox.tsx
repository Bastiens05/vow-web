"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { OFFERED_CATEGORIES, categoryLabel, isVendorCategory, type VendorCategory } from "@/lib/domain/categories";

export function foldTrade(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("fr");
}

export function filterTrades(query: string): VendorCategory[] {
  const needle = foldTrade(query.trim());
  return OFFERED_CATEGORIES.filter((category) => !needle || foldTrade(categoryLabel(category)).includes(needle));
}

export function TradeCombobox({
  value,
  onChange,
  name = "category",
  label = "Métier",
  tone = "paper",
}: {
  value: string;
  onChange?: (value: VendorCategory) => void;
  name?: string;
  label?: string;
  tone?: "paper" | "stage";
}) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [sheet, setSheet] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const options = useMemo(() => filterTrades(query), [query]);
  const selected = isVendorCategory(value) ? categoryLabel(value) : "";

  useEffect(() => {
    if (!open) return;
    const narrow = window.matchMedia("(max-width: 719px)").matches;
    setSheet(narrow);
    const frame = window.requestAnimationFrame(() => input.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  function choose(next: VendorCategory) {
    onChange?.(next);
    setOpen(false);
    setQuery("");
  }

  function onKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => Math.min(options.length - 1, index + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(0, index - 1));
    } else if (event.key === "Home") {
      event.preventDefault();
      setActive(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActive(Math.max(0, options.length - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const pick = options[active];
      if (pick) choose(pick);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  const panel = open ? (
    <div className={sheet ? "fixed inset-0 z-[80] flex flex-col bg-ivory px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] text-ink" : "absolute left-0 right-0 z-30 mt-2 max-h-80 overflow-hidden rounded-2xl border border-line bg-ivory text-ink shadow-lg"}>
      <div className="flex items-center gap-2">
        <input
          ref={input}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={options[active] ? `${listId}-${options[active]}` : undefined}
          aria-label={label}
          value={query}
          placeholder="Rechercher un métier"
          className="min-h-11 w-full rounded-2xl border border-line bg-transparent px-3 text-base text-ink outline-none placeholder:text-muted"
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={onKey}
        />
        {sheet ? (
          <button type="button" className="inline-flex min-h-11 shrink-0 items-center px-2 text-sm text-ink" onClick={() => setOpen(false)}>
            Fermer
          </button>
        ) : null}
      </div>
      <ul id={listId} role="listbox" aria-label={label} className={sheet ? "mt-4 min-h-0 flex-1 overflow-y-auto" : "max-h-64 overflow-y-auto py-1"}>
        {options.length === 0 ? <li className="px-3 py-3 text-sm text-muted">Aucun métier</li> : null}
        {options.map((category, index) => (
          <li key={category} id={`${listId}-${category}`} role="option" aria-selected={category === value || index === active}>
            <button
              type="button"
              className={`flex min-h-11 w-full items-center px-3 text-left text-base ${index === active ? "bg-mist" : ""}`}
              onMouseEnter={() => setActive(index)}
              onClick={() => choose(category)}
            >
              {categoryLabel(category)}
            </button>
          </li>
        ))}
      </ul>
    </div>
  ) : null;

  return (
    <div className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        className={tone === "stage"
          ? `flex min-h-14 w-full items-center justify-between rounded-2xl border bg-[#1c1c1c] px-3 text-left text-base text-[#f6f1e8] ${selected ? "border-[#c6a15b] shadow-[inset_0_0_0_1px_#c6a15b]" : "border-white/30"}`
          : "flex min-h-11 w-full items-center justify-between rounded-2xl border border-line bg-ivory px-3 text-left text-base text-ink"}
        onClick={() => setOpen(true)}
      >
        <span>{selected || "Choisir un métier"}</span>
        <span aria-hidden className="text-muted">⌄</span>
      </button>
      <input type="hidden" name={name} value={value} />
      {open && sheet && typeof document !== "undefined" ? createPortal(panel, document.body) : null}
      {open && !sheet ? panel : null}
    </div>
  );
}
