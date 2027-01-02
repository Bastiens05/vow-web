"use client";

import { useState } from "react";
import { publicObjectUrl } from "@/lib/storage";
import { vendorInitials, vendorShowsLogo } from "@/lib/domain/vendor-avatar";

export function VendorAvatar({
  logoPath,
  name,
  className = "logo",
}: {
  logoPath?: string | null;
  name: string;
  className?: string;
}) {
  const src = vendorShowsLogo(logoPath) ? publicObjectUrl("vendor-media", logoPath!.trim()) : null;
  const [failed, setFailed] = useState(false);
  const showPhoto = Boolean(src) && !failed;
  return (
    <span className={className}>
      {showPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src!}
          alt=""
          onError={() => setFailed(true)}
          style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "inherit" }}
        />
      ) : (
        vendorInitials(name)
      )}
    </span>
  );
}
