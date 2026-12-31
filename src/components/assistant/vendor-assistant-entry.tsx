"use client";

import { ChevronRight, Sparkles } from "lucide-react";
import { useState } from "react";
import { AssistantDock } from "@/components/assistant/assistant-dock";

export function VendorAssistantEntry({ weddingId }: { weddingId: string | null }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="rl-vendor-assistant-card" onClick={() => setOpen(true)}>
        <span className="rl-vendor-assistant-copy">
          <span className="rl-vendor-assistant-title">Votre assistant IA</span>
          <span className="rl-vendor-assistant-detail">Propositions et réponses</span>
        </span>
        <span className="rl-bubble">Voir</span>
      </button>
      <button type="button" className="rl-couple-row rl-vendor-assistant-row" onClick={() => setOpen(true)}>
        <Sparkles className="rl-couple-row-icon" strokeWidth={1.5} aria-hidden />
        <span className="rl-couple-row-copy">
          <span className="rl-couple-row-title">Assistant IA</span>
          <span className="rl-couple-row-detail">Propositions et réponses</span>
        </span>
        <ChevronRight className="rl-couple-row-chevron" strokeWidth={1.5} aria-hidden />
      </button>
      <AssistantDock role="vendor" defaultWeddingId={weddingId} trigger="none" open={open} onOpenChange={setOpen} />
    </>
  );
}
