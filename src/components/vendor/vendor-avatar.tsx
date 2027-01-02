"use client";

import { useState } from "react";
import { vendorInitials, vendorLogoUrl } from "@/lib/domain/vendor-avatar";

export function VendorAvatar({
  logoPath,
  name,
  className = "logo",
}: {
  logoPath?: string | null;
  name: string;
  className?: string;
}) {
  const src = vendorLogoUrl(logoPath);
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
