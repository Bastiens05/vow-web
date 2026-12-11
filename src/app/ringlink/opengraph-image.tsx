import { ImageResponse } from "next/og";

export const alt = "Ringlink — Les mariés et leurs prestataires, enfin connectés.";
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
          background: "#F4F5F7",
          color: "#121417",
          padding: "76px 84px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", fontSize: 28, letterSpacing: 10, fontWeight: 300 }}>
          <span style={{ marginRight: 22 }}>RING</span>
          <svg width="78" height="44" viewBox="14 22 58 36" fill="none">
            <circle cx="32" cy="40" r="16" stroke="#121417" strokeWidth="1.6" />
            <circle cx="54" cy="40" r="16" stroke="#1F4E79" strokeWidth="1.6" />
          </svg>
          <span style={{ marginLeft: 22 }}>LINK</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 48, fontWeight: 300, lineHeight: 1.15, letterSpacing: -1 }}>
          <span>Les mariés et leurs prestataires,</span>
          <span>enfin connectés.</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", fontSize: 22 }}>
          <span style={{ color: "#1F4E79", letterSpacing: 4 }}>DU PREMIER DEVIS AU DERNIER SLOW</span>
          <span style={{ color: "#3E4651" }}>Bastien Sellier</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
