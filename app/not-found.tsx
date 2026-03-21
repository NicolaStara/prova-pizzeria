import Link from "next/link";

export default function NotFound() {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--dark-1)",
        color: "var(--text-primary)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 24px",
        textAlign: "center",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Ambient background glow */}
      <div
        style={{
          position: "absolute",
          top: "20%",
          left: "50%",
          transform: "translateX(-50%)",
          width: 600,
          height: 600,
          background:
            "radial-gradient(circle, rgba(232, 16, 46, 0.12) 0%, transparent 70%)",
          pointerEvents: "none",
        }}
      />

      {/* 404 number */}
      <div
        style={{
          fontFamily: "var(--font-bebas, 'Bebas Neue', sans-serif)",
          fontSize: "clamp(120px, 25vw, 220px)",
          lineHeight: 1,
          color: "var(--red)",
          letterSpacing: 8,
          animation: "notFoundPulse 3s ease-in-out infinite",
          position: "relative",
          zIndex: 1,
          textShadow: "0 0 60px rgba(232, 16, 46, 0.4)",
        }}
      >
        404
      </div>

      {/* Subtitle */}
      <h1
        style={{
          fontFamily: "var(--font-bebas, 'Bebas Neue', sans-serif)",
          fontSize: "clamp(24px, 5vw, 48px)",
          letterSpacing: 4,
          marginBottom: 16,
          position: "relative",
          zIndex: 1,
        }}
      >
        Pagina non trovata
      </h1>

      {/* Description */}
      <p
        style={{
          fontSize: 16,
          color: "var(--text-secondary)",
          maxWidth: 440,
          lineHeight: 1.65,
          marginBottom: 40,
          position: "relative",
          zIndex: 1,
        }}
      >
        La pagina che cerchi non esiste o è stata spostata.
      </p>

      {/* Buttons */}
      <div
        style={{
          display: "flex",
          gap: 16,
          flexWrap: "wrap",
          justifyContent: "center",
          position: "relative",
          zIndex: 1,
        }}
      >
        <Link
          href="/"
          style={{
            padding: "12px 32px",
            background: "var(--red)",
            color: "white",
            border: "none",
            borderRadius: 10,
            fontSize: 15,
            fontWeight: 600,
            cursor: "pointer",
            textDecoration: "none",
            boxShadow: "0 4px 24px rgba(232, 16, 46, 0.35)",
            letterSpacing: 0.5,
            display: "inline-block",
            transition: "all 0.3s",
          }}
        >
          ← Torna alla Home
        </Link>
        <Link
          href="/#contatti"
          style={{
            padding: "12px 32px",
            background: "rgba(255, 255, 255, 0.04)",
            color: "var(--text-primary)",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            borderRadius: 10,
            fontSize: 15,
            fontWeight: 500,
            cursor: "pointer",
            textDecoration: "none",
            backdropFilter: "blur(12px)",
            display: "inline-block",
            transition: "all 0.3s",
          }}
        >
          Prenota un Intervento
        </Link>
      </div>

      <style>{`
        @keyframes notFoundPulse {
          0%, 100% {
            opacity: 1;
            text-shadow: 0 0 60px rgba(232, 16, 46, 0.4);
          }
          50% {
            opacity: 0.85;
            text-shadow: 0 0 100px rgba(232, 16, 46, 0.7), 0 0 30px rgba(232, 16, 46, 0.5);
          }
        }
      `}</style>
    </div>
  );
}
