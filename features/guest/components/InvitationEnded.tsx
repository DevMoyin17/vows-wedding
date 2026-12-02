import Link from "next/link";

/** Shown once an invitation has been archived (10 days after the last event). */
export function InvitationEnded() {
  return (
    <main className="error-page">
      <p className="type-overline text-accent">VOWS</p>
      <h1 className="type-display">This celebration has passed</h1>
      <p className="type-body-lg text-secondary">
        The couple’s invitation was online until a few days after their wedding. Thank you for being
        part of it.
      </p>
      <Link className="vbtn vbtn--foil" href="/">
        Create your own invitation
      </Link>
    </main>
  );
}
