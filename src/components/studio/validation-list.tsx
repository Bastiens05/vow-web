"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export type PreviewItem = {
  id: string;
  title: string;
  detail: string;
};

export function ValidationList({
  items,
  actionLabel,
}: {
  items: PreviewItem[];
  actionLabel: string;
}) {
  const [done, setDone] = useState<Record<string, boolean>>({});

  function mark(id: string) {
    setDone((current) => ({ ...current, [id]: true }));
  }

  return (
    <ul className="grid gap-3">
      {items.map((item) => (
        <li key={item.id}>
          <Card>
            <h2 className="text-xl font-semibold tracking-tight">{item.title}</h2>
            <p className="mt-2 text-sm leading-6 text-muted">{item.detail}</p>
            {done[item.id] ? (
              <p className="mt-4 text-sm">Validé. Rien n&apos;a été envoyé.</p>
            ) : (
              <div className="mt-4">
                <Button type="button" onClick={() => mark(item.id)}>
                  {actionLabel}
                </Button>
              </div>
            )}
          </Card>
        </li>
      ))}
    </ul>
  );
}
