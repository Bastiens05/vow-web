"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { SEASON_LIST_FILTERS, seasonListMatches, type SeasonListFilter } from "@/lib/domain/season-list";

export type WeddingListItem = {
  id: string;
  title: string;
  dateLabel: string;
  detail: string;
  statusLabel: string;
  weddingDate: string | null;
  quoteStatuses: string[];
};

export function WeddingList({ items }: { items: WeddingListItem[] }) {
  const [filter, setFilter] = useState<SeasonListFilter>("all");
  const visible = useMemo(
    () => items.filter((item) => seasonListMatches(filter, { weddingDate: item.weddingDate, quoteStatuses: item.quoteStatuses })),
    [filter, items],
  );

  return (
    <>
      <div className="season-chips" role="tablist" aria-label="Filtrer les mariages">
        {SEASON_LIST_FILTERS.map((chip) => (
          <button
            key={chip.id}
            type="button"
            role="tab"
            aria-selected={filter === chip.id}
            className={filter === chip.id ? "season-chip on" : "season-chip"}
            onClick={() => setFilter(chip.id)}
          >
            {chip.label}
          </button>
        ))}
      </div>
      {visible.length === 0 ? <p className="muted">Aucun mariage dans ce filtre.</p> : null}
      {visible.map((wedding) => (
        <Link key={wedding.id} className="row" href={`/mariage/${wedding.id}`}>
          <span className="time" style={{ width: 90 }}>
            {wedding.dateLabel}
          </span>
          <span className="grow">
            {wedding.title}
            <small>{wedding.detail}</small>
          </span>
          <span className="end">{wedding.statusLabel} ›</span>
        </Link>
      ))}
    </>
  );
}
