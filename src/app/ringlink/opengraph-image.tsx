import { ImageResponse } from "next/og";

export const alt = "Ringlink — Tous vos prestataires. Un seul lien. Bientôt disponible.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0B0B0C",
          color: "#F7F5F0",
          padding: "76px 84px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", fontSize: 28, letterSpacing: 10, fontWeight: 300 }}>
          <span style={{ marginRight: 22 }}>RING</span>
          <svg width="78" height="44" viewBox="14 22 58 36" fill="none">
            <circle cx="32" cy="40" r="16" stroke="#F7F5F0" strokeWidth="1.6" />
            <circle cx="54" cy="40" r="16" stroke="#C9A96E" strokeWidth="1.6" />
          </svg>
          <span style={{ marginLeft: 22 }}>LINK</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 68, fontWeight: 300, lineHeight: 1.12, letterSpacing: -1 }}>
          <span>Tous vos prestataires.</span>
          <span>Un seul lien.</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", fontSize: 22 }}>
          <span style={{ color: "#C9A96E", letterSpacing: 4 }}>BIENTÔT DISPONIBLE</span>
          <span style={{ color: "#C8C4BA" }}>Bastien Sellier</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
