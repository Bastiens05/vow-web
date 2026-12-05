"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import { RingsFallback } from "./rings-fallback";

const RingsScene = dynamic(() => import("./rings-scene").then((mod) => mod.RingsScene), {
  ssr: false,
  loading: () => null,
});

export function RingsCanvas() {
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  return (
    <div className="ringlink-stage" aria-hidden="true">
      <RingsFallback hidden={ready} />
      <RingsScene onReady={onReady} />
    </div>
  );
}
