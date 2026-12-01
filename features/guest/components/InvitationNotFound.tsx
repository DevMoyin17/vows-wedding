import Link from "next/link";

/** Shown for an unknown or unpublished invitation, or a section it doesn't have. */
export function InvitationNotFound() {
  return (
    <main className="error-page">
      <p className="type-overline text-accent">VOWS</p>
      <h1 className="type-display">We couldn’t find this invitation</h1>
      <p className="type-body-lg text-secondary">
        The link may be incomplete, or the invitation is no longer available. Please check the link
        you were sent, or ask the couple for a new one.
      </p>
      <Link className="vbtn vbtn--foil" href="/">
        Visit VOWS
      </Link>
    </main>
  );
}
