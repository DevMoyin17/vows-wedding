import Link from "next/link";
import { BrandMark } from "@/features/brand/BrandMark";
import type { ReactNode } from "react";
import { CONTACT_WHATSAPP } from "./content";

export type LegalSection = { id: string; title: string; body: ReactNode };

/** A legal document (privacy, terms): contents list, then numbered sections. */
export function LegalPage({
  title,
  updated,
  intro,
  sections,
}: {
  title: string;
  updated: string;
  intro: ReactNode;
  sections: LegalSection[];
}) {
  return (
    <div className="mkt mkt-legal">
      <header className="mkt-start__nav">
        <Link className="mkt-wordmark" href="/">
          <BrandMark size={30} />
          VOWS<span>.</span>
        </Link>
        <Link className="mkt-start__back" href="/">
          Back to VOWS
        </Link>
      </header>
      <main className="mkt-legal__doc">
        <p className="mkt-kicker">VOWS</p>
        <h1 className="mkt-title">{title}</h1>
        <p className="mkt-legal__updated">Last updated {updated}</p>
        <div className="mkt-legal__intro">{intro}</div>

        <nav aria-label="Contents" className="mkt-legal__toc">
          <p>Contents</p>
          <ol>
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`}>{s.title}</a>
              </li>
            ))}
          </ol>
        </nav>

        {sections.map((s, i) => (
          <section
            key={s.id}
            id={s.id}
            className="mkt-legal__section"
            aria-labelledby={`${s.id}-title`}
          >
            <h2 id={`${s.id}-title`}>
              <span>{i + 1}.</span> {s.title}
            </h2>
            {s.body}
          </section>
        ))}

        <div className="mkt-legal__contact">
          <p>Questions about this page?</p>
          <a
            className="mkt-btn mkt-btn--ink"
            href={CONTACT_WHATSAPP}
            target="_blank"
            rel="noreferrer"
          >
            Message us on WhatsApp
          </a>
        </div>
      </main>
    </div>
  );
}
