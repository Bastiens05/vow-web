"use client";

import { useEffect } from "react";

export function ScrollToQuote({ quoteId }: { quoteId: string }) {
  useEffect(() => {
    const node = document.getElementById(`devis-${quoteId}`);
    node?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [quoteId]);
  return null;
}
