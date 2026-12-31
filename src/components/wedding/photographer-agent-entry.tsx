import Link from "next/link";
import { ChevronRight, Sparkles } from "lucide-react";
import { photographerAgentHomeCopy } from "@/lib/domain/agent-preview";

export function PhotographerAgentEntry() {
  const copy = photographerAgentHomeCopy();
  return (
    <>
      <Link href="/agent" className="rl-vendor-assistant-card rl-vendor-agent-card">
        <span className="rl-vendor-assistant-copy">
          <span className="rl-vendor-assistant-title">{copy.title}</span>
          <span className="rl-vendor-assistant-detail">{copy.detail}</span>
        </span>
        <span className="rl-bubble">{copy.action}</span>
      </Link>
      <Link href="/agent" className="rl-couple-row rl-vendor-assistant-row">
        <Sparkles className="rl-couple-row-icon" strokeWidth={1.5} aria-hidden />
        <span className="rl-couple-row-copy">
          <span className="rl-couple-row-title">{copy.title}</span>
          <span className="rl-couple-row-detail">{copy.detail}</span>
        </span>
        <ChevronRight className="rl-couple-row-chevron" strokeWidth={1.5} aria-hidden />
      </Link>
    </>
  );
}
