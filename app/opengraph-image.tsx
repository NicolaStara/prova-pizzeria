import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Meccatronica di Maccioni Beniamino — Officina meccanica a Iglesias (SU)";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          background: "#0A0A0C",
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 80px",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Red left bar */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: 8,
            height: "100%",
            background: "#E8102E",
          }}
        />

        {/* Radial glow background */}
        <div
          style={{
            position: "absolute",
            left: 300,
            top: "50%",
            width: 600,
            height: 600,
            background: "radial-gradient(circle, rgba(232,16,46,0.08) 0%, transparent 70%)",
            display: "flex",
          }}
        />

        {/* Left content */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
          {/* Icon */}
          <div
            style={{
              width: 72,
              height: 72,
              background: "#E8102E",
              borderRadius: 16,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 28,
              fontSize: 36,
            }}
          >
            🔧
          </div>

          {/* Brand */}
          <div
            style={{
              fontSize: 76,
              fontWeight: 700,
              color: "#F0F0F2",
              letterSpacing: 6,
              lineHeight: 1,
              marginBottom: 12,
              display: "flex",
            }}
          >
            MECCATRONICA
          </div>

          <div
            style={{
              fontSize: 26,
              color: "rgba(240,240,242,0.5)",
              letterSpacing: 3,
              marginBottom: 36,
              display: "flex",
            }}
          >
            di Maccioni Beniamino
          </div>

          {/* Divider */}
          <div
            style={{
              width: 100,
              height: 4,
              background: "#E8102E",
              borderRadius: 2,
              marginBottom: 28,
              display: "flex",
            }}
          />

          <div
            style={{
              fontSize: 22,
              color: "rgba(240,240,242,0.45)",
              letterSpacing: 1,
              display: "flex",
            }}
          >
            Officina Meccanica ed Elettronica · Iglesias (SU)
          </div>
        </div>

        {/* Right: service pills */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 14,
            alignItems: "flex-end",
          }}
        >
          {[
            "Tagliando Completo",
            "Diagnostica Avanzata",
            "Preparazione Sportiva",
            "Revisione & Collaudo",
            "Impianto Elettrico",
          ].map((s) => (
            <div
              key={s}
              style={{
                padding: "10px 22px",
                background: "rgba(232,16,46,0.1)",
                border: "1px solid rgba(232,16,46,0.25)",
                borderRadius: 10,
                color: "rgba(240,240,242,0.8)",
                fontSize: 20,
                display: "flex",
              }}
            >
              {s}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
