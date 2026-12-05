"use client";

import { useEffect, useId, useRef, useState } from "react";
import { fieldClass } from "@/components/ui/field";
import type { AddressSuggestion } from "@/lib/domain/address";
import { cn } from "@/lib/cn";
import { rememberVenuePoint } from "@/server/actions/venue";

export function AddressInput({
  name,
  defaultValue = "",
  value,
  onValueChange,
  placeholder,
  required,
  disabled,
  mode = "address",
  weddingId,
  onPick,
  className,
}: {
  name: string;
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  mode?: "address" | "city" | "place";
  weddingId?: string;
  onPick?: (item: AddressSuggestion) => void;
  className?: string;
}) {
  const listId = useId();
  const [draft, setDraft] = useState(defaultValue);
  const text = value ?? draft;
  const [items, setItems] = useState<AddressSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const picked = useRef(false);
  const touched = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  const request = useRef(0);

  useEffect(() => {
    if (!touched.current || picked.current) {
      picked.current = false;
      return;
    }
    const query = text.trim();
    if (query.length < 3 || disabled) {
      request.current += 1;
      return;
    }
    const handle = window.setTimeout(() => {
      const id = request.current + 1;
      request.current = id;
      const kind = mode === "city" ? "municipality" : "place";
      void fetch(`/api/address?q=${encodeURIComponent(query)}&kind=${kind}`)
        .then((response) => (response.ok ? response.json() : { suggestions: [] }))
        .then((body: { suggestions?: AddressSuggestion[] }) => {
          if (id !== request.current) return;
          const next = body.suggestions ?? [];
          setItems(next);
          setOpen(next.length > 0);
          setActive(0);
        })
        .catch(() => {
          if (id !== request.current) return;
          setItems([]);
          setOpen(false);
        });
    }, 300);
    return () => window.clearTimeout(handle);
  }, [text, disabled, mode]);

  useEffect(() => {
    if (!open) return;
    function close(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  function commit(next: string) {
    setDraft(next);
    onValueChange?.(next);
    if (next.trim().length < 3) {
      setItems([]);
      setOpen(false);
    }
  }

  function choose(item: AddressSuggestion) {
    picked.current = true;
    request.current += 1;
    commit(mode === "city" ? item.city || item.label : mode === "place" ? item.street || item.label : item.label);
    setOpen(false);
    setItems([]);
    onPick?.(item);
    if (weddingId) void rememberVenuePoint(weddingId, item.latitude, item.longitude);
  }

  return (
    <div className="relative" ref={root}>
      <input
        name={name}
        value={text}
        required={required}
        disabled={disabled}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        className={cn(fieldClass, "min-h-11", className)}
        onChange={(event) => {
          touched.current = true;
          commit(event.target.value);
        }}
        onKeyDown={(event) => {
          if (!open || items.length === 0) return;
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setActive((index) => (index + 1) % items.length);
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActive((index) => (index - 1 + items.length) % items.length);
          } else if (event.key === "Enter" && items[active]) {
            event.preventDefault();
            choose(items[active]);
          } else if (event.key === "Escape") {
            setOpen(false);
          }
        }}
        onBlur={() => {
          window.setTimeout(() => setOpen(false), 160);
        }}
      />
      {open ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-30 mt-1 max-h-64 w-full overflow-auto rounded-2xl border border-line bg-paper py-1 shadow-lg"
        >
          {items.map((item, index) => (
            <li key={`${item.label}-${index}`} role="option" aria-selected={index === active}>
              <button
                type="button"
                className={`block min-h-11 w-full px-3 py-2.5 text-left text-sm ${index === active ? "bg-ink/[0.06]" : ""}`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(item)}
              >
                <span className="block">{item.street}</span>
                <span className="block text-xs text-muted">
                  {[item.postcode, item.city].filter(Boolean).join(" ")}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
