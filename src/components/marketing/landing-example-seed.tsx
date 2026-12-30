"use client";

import { useEffect } from "react";
import { PREVIEW_WORK_KEY } from "@/lib/domain/agent-work";

export function LandingExampleSeed({ scenario }: { scenario: "idle" | "recorded" }) {
  useEffect(() => {
    window.localStorage.setItem(
      PREVIEW_WORK_KEY,
      JSON.stringify({
        scenario,
        ticketSource: null,
        validatedActions: [],
        preparedConnections: [],
      }),
    );
    window.dispatchEvent(new Event("ringlink-preview-work"));
  }, [scenario]);
  return null;
}
