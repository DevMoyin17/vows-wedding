// Temporary home page. The marketing landing page is ported in phase 1, step 8.
export default function HomePage() {
  return (
    <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: 24 }}>
      <div style={{ textAlign: "center", fontFamily: "var(--font-cormorant), serif" }}>
        <p style={{ fontSize: 48, margin: 0 }}>VOWS</p>
        <p style={{ fontFamily: "var(--font-dm-sans), sans-serif", opacity: 0.7 }}>
          The rebuild is in progress.
        </p>
      </div>
    </main>
  );
}
