import { ImageResponse } from "next/og";

export const alt = "Borhan — Interactive Lean 4 Theorem Proving";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 28,
          padding: "72px 80px",
          background: "#F2F5FA",
          color: "#111827",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 14,
              background: "#1E56C5",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#FFFFFF",
              fontSize: 38,
              fontWeight: 700,
            }}
          >
            B
          </div>
          <div style={{ fontSize: 64, fontWeight: 700 }}>Borhan</div>
        </div>
        <div style={{ fontSize: 40, fontWeight: 600, color: "#1E56C5" }}>
          Interactive Lean 4 Theorem Proving
        </div>
        <div style={{ fontSize: 28, color: "#47546B" }}>
          Learn formal mathematics and proof in Persian
        </div>
      </div>
    ),
    size
  );
}
