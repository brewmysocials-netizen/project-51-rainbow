"use client";

/** Shown only if the page frame itself fails, so it cannot rely on any site styles. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          display: "grid",
          placeContent: "center",
          justifyItems: "center",
          gap: 16,
          minHeight: "100vh",
          margin: 0,
          padding: 24,
          background: "#fffcee",
          color: "#3d3347",
          fontFamily: "Georgia, serif",
          textAlign: "center",
        }}
      >
        <title>Something went wrong | 51 Rainbow Ice Cream</title>
        <h1 style={{ margin: 0, color: "#6d5686" }}>Something went wrong</h1>
        <p style={{ margin: 0 }}>The website did not load properly. Trying again usually fixes it.</p>
        <button
          type="button"
          onClick={() => retry()}
          style={{
            padding: "14px 28px",
            border: 0,
            borderRadius: 999,
            background: "#6d5686",
            color: "#fff",
            font: "inherit",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
