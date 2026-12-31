export default function LegacyLoading() {
  return (
    <div
      data-legacy-loading
      style={{
        minHeight: "100vh",
        display: "grid",
        placeContent: "center",
        backgroundColor: "#FFFCEE",
        color: "#3B2A57",
      }}
    >
      <div style={{ textAlign: "center" }}>
        <p
          style={{
            fontFamily: "var(--font-recoleta-full), 'Recoleta', Georgia, serif",
            fontSize: "14px",
            fontWeight: 800,
            letterSpacing: "0.25em",
            textTransform: "uppercase",
            color: "#6D5686",
            marginBottom: "8px",
          }}
        >
          SAME ICE CREAM.
        </p>
        <h2
          style={{
            fontFamily: "var(--font-recoleta-full), 'Recoleta', Georgia, serif",
            fontSize: "32px",
            fontWeight: 900,
            color: "#3B2A57",
            textTransform: "uppercase",
            letterSpacing: "0.05em",
          }}
        >
          A LEGACY IN EVERY SCOOP.
        </h2>
      </div>
    </div>
  );
}
