"use client";

import Image from "next/image";
import Link from "next/link";
import { BrandMark } from "@/features/brand/BrandMark";
import { useEffect, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Icon } from "./Icons";
import {
  CONTACT_WHATSAPP,
  faqs,
  journey,
  navLinks,
  packages,
  promises,
  steps,
  templates,
} from "./content";
import { TEMPLATE_SLUGS, TEMPLATES } from "@/lib/invitation/templates";
import { SCREEN_SIZE, screen } from "@/lib/invitation/screens";
import { DEMO_SLUG } from "@/lib/site";

const INVITATION_BASE = `/${DEMO_SLUG}`;

function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduced ? false : { opacity: 0, y: 24 }}
      whileInView={reduced ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-70px" }}
      transition={{ duration: 0.72, delay, ease: [0.22, 0.61, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function Wordmark({ light = false }) {
  return (
    <Link
      className={`lp-wordmark${light ? " lp-wordmark--light" : ""}`}
      href="/"
      aria-label="VOWS home"
    >
      <BrandMark size={30} />
      VOWS<span>.</span>
    </Link>
  );
}

function MarketingNav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className={`lp-nav${scrolled ? " is-scrolled" : ""}`}>
      <Wordmark />
      <nav className="lp-nav__links" aria-label="VOWS">
        {navLinks.map((link) => (
          <a key={link.href} href={link.href}>
            {link.label}
          </a>
        ))}
      </nav>
      <div className="lp-nav__actions">
        <a className="lp-nav__preview" href={INVITATION_BASE}>
          Live invitation
        </a>
        <Link className="lp-nav__preview" href="/signin">
          Sign in
        </Link>
        <Link className="lp-btn lp-btn--wine lp-nav__cta" href="/new">
          Create invitation
        </Link>
        <button
          type="button"
          className="lp-nav__menu"
          aria-expanded={open}
          aria-controls="vows-mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((value) => !value)}
        >
          <Icon name={open ? "close" : "menu"} size={22} />
        </button>
      </div>

      {open && (
        <div className="lp-mobile-menu" id="vows-mobile-menu">
          {navLinks.map((link) => (
            <a key={link.href} href={link.href} onClick={() => setOpen(false)}>
              {link.label}
            </a>
          ))}
          <a href={INVITATION_BASE} onClick={() => setOpen(false)}>
            Live invitation
          </a>
          <Link href="/signin" onClick={() => setOpen(false)}>
            Sign in
          </Link>
          <Link className="lp-btn lp-btn--wine" href="/new" onClick={() => setOpen(false)}>
            Create invitation
          </Link>
        </div>
      )}
    </header>
  );
}

/** A phone frame around a real screen of a VOWS invitation. */
function Phone({
  src,
  alt,
  className = "",
  preload = false,
  sizes = "(min-width: 1000px) 260px, 46vw",
}: {
  src: string;
  alt: string;
  className?: string;
  preload?: boolean;
  sizes?: string;
}) {
  return (
    <div className={`lp-phone${className ? ` ${className}` : ""}`}>
      <div className="lp-phone__body">
        <span className="lp-phone__island" aria-hidden="true" />
        <div className="lp-phone__screen">
          <Image
            src={src}
            alt={alt}
            width={SCREEN_SIZE.width}
            height={SCREEN_SIZE.height}
            sizes={sizes}
            preload={preload}
          />
        </div>
      </div>
    </div>
  );
}

type Prices = Record<"essential" | "signature" | "luxe", string>;

function Hero({ from }: { from: string }) {
  return (
    <section className="lp-hero" aria-labelledby="vows-hero-title">
      <div className="lp-hero__wash" aria-hidden="true" />
      <div className="lp-wrap lp-hero__inner">
        <div className="lp-hero__copy">
          <p className="lp-eyebrow">Digital wedding invitations</p>
          <h1 id="vows-hero-title">
            Every love story deserves an <em>extraordinary</em> invitation.
          </h1>
          <p className="lp-lede">
            A wax seal in your initials, your story, your photographs and every reply, in one
            beautiful link your guests will never forget.
          </p>
          <div className="lp-actions">
            <Link className="lp-btn lp-btn--wine" href="/new">
              Create your invitation <Icon name="arrow" size={17} />
            </Link>
            <a className="lp-btn lp-btn--outline" href={INVITATION_BASE}>
              Open a live invitation
            </a>
          </div>
          <p className="lp-hero__note">From {from} · Ready in minutes · Pay when you go live</p>
        </div>

        <div className="lp-hero__phones" aria-label="The three VOWS templates">
          <Phone
            className="lp-phone--back lp-phone--left"
            src={screen("essential-opening")}
            alt="The Essential opening"
            sizes="(min-width: 1000px) 230px, 34vw"
          />
          <Phone
            className="lp-phone--back lp-phone--right"
            src={screen("signature-opening")}
            alt="The Signature opening"
            sizes="(min-width: 1000px) 230px, 34vw"
          />
          <Phone
            className="lp-phone--front"
            src={screen("luxe-opening")}
            alt="The Luxe 3D envelope"
            preload
            sizes="(min-width: 1000px) 280px, 44vw"
          />
        </div>
      </div>
    </section>
  );
}

function Promises() {
  return (
    <section className="lp-promises" aria-label="What every invitation includes">
      <div className="lp-wrap lp-promises__grid">
        {promises.map((p) => (
          <div key={p.title} className="lp-promise">
            <span className="lp-promise__icon">
              <Icon name={p.icon} size={20} />
            </span>
            <div>
              <p className="lp-promise__title">{p.title}</p>
              <p className="lp-promise__copy">{p.copy}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Experience() {
  return (
    <section className="lp-section" id="experience" aria-labelledby="vows-experience-title">
      <div className="lp-wrap">
        <SectionHead
          id="vows-experience-title"
          kicker="The experience"
          title={
            <>
              What your guests <em>see.</em>
            </>
          }
          lede="Not a PDF and not a website. A short, beautiful film that ends with their reply."
          align="center"
        />
        <ol className="lp-journey">
          {journey.map((step, index) => (
            <Reveal key={step.number} className="lp-journey__step" delay={index * 0.06}>
              <Phone
                src={step.screen}
                alt={step.alt}
                className="lp-phone--small"
                sizes="(min-width: 1000px) 220px, 60vw"
              />
              <p className="lp-journey__number">{step.number}</p>
              <h3>{step.title}</h3>
              <p>{step.copy}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Every design, with the lowest package that includes it. */
function Designs() {
  return (
    <section className="lp-section" id="designs" aria-labelledby="vows-designs-title">
      <div className="lp-wrap">
        <SectionHead
          id="vows-designs-title"
          kicker="The designs"
          title={
            <>
              Seven designs, <em>one of them yours.</em>
            </>
          }
          lede="Each design changes the paper, the colours, the type and the way your portrait is framed. Your package decides which ones you can choose."
          align="center"
        />
        <ul className="lp-designs">
          {TEMPLATE_SLUGS.map((slug, index) => {
            const t = TEMPLATES[slug];
            return (
              <Reveal key={slug} className="lp-design" delay={Math.min(index, 4) * 0.05}>
                <Link href={`/new?template=${slug}`} className="lp-design__link">
                  <Phone
                    src={t.screens.card}
                    alt={`${t.name}: the invitation card`}
                    className="lp-phone--small"
                    sizes="(min-width: 1200px) 160px, 210px"
                  />
                  <span className="lp-design__name">{t.name}</span>
                </Link>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function Templates({ prices }: { prices: Prices }) {
  return (
    <section
      className="lp-section lp-section--paper"
      id="templates"
      aria-labelledby="vows-templates-title"
    >
      <div className="lp-wrap">
        <SectionHead
          id="vows-templates-title"
          kicker="Packages & pricing"
          title={
            <>
              Choose your package, then <em>make it yours.</em>
            </>
          }
          lede="Three packages, three experiences. Each one decides your sections, your opening and which designs you can choose. Pay once, when you go live."
          align="center"
        />

        <div className="lp-tiers">
          {packages.map((pkg, index) => {
            const t = templates.find((x) => x.slug === pkg.slug)!;
            return (
              <Reveal
                key={pkg.slug}
                className={`lp-tier lp-tier--${pkg.slug}${pkg.badge ? " lp-tier--featured" : ""}`}
                delay={index * 0.06}
              >
                {pkg.badge && <span className="lp-tier__badge">{pkg.badge}</span>}
                <a
                  className="lp-tier__screens"
                  href={t.demo}
                  aria-label={`Open the ${pkg.name} demo`}
                >
                  <Phone
                    src={
                      pkg.slug === "essential"
                        ? screen("template-royalty-date")
                        : screen(`${pkg.slug}-opening`)
                    }
                    alt={
                      pkg.slug === "essential"
                        ? `${pkg.name}: save the date`
                        : `${pkg.name}: the opening`
                    }
                    className="lp-phone--tier lp-phone--tier-back"
                    sizes="200px"
                  />
                  <Phone
                    src={screen(`${pkg.slug}-card`)}
                    alt={`${pkg.name}: the invitation card`}
                    className="lp-phone--tier lp-phone--tier-front"
                    sizes="200px"
                  />
                </a>
                <div className="lp-tier__head">
                  <h3 className="lp-tier__name">{pkg.name}</h3>
                  <p className="lp-tier__price">{prices[pkg.slug] ?? pkg.price}</p>
                  <p className="lp-tier__description">{pkg.description}</p>
                </div>
                <ul className="lp-tier__list">
                  {pkg.features.map((feature) => (
                    <li key={feature.text} className={feature.soon ? "is-soon" : undefined}>
                      <Icon name="check" size={14} />
                      <span>
                        {feature.text}
                        {feature.soon && <em className="lp-soon-tag">Coming soon</em>}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="lp-tier__actions">
                  <Link
                    className="lp-btn lp-btn--wine lp-tier__cta"
                    href={`/new?package=${pkg.slug}`}
                  >
                    {pkg.cta}
                  </Link>
                  <a className="lp-link" href={t.demo}>
                    Open the demo <Icon name="arrow" size={14} />
                  </a>
                </div>
              </Reveal>
            );
          })}
        </div>

        <Reveal className="lp-pricing-note">
          <a
            className="lp-link"
            href={`${CONTACT_WHATSAPP}?text=${encodeURIComponent("Hello VOWS, I'd like to ask about a custom invitation.")}`}
            target="_blank"
            rel="noreferrer"
          >
            Ask about a custom design <Icon name="arrow" size={15} />
          </a>
        </Reveal>
      </div>
    </section>
  );
}

function FirstYes() {
  return (
    <section
      className="lp-section lp-section--blush"
      id="founding-invitation"
      aria-labelledby="vows-first-title"
    >
      <div className="lp-wrap lp-first">
        <Reveal className="lp-first__media">
          <div className="lp-first__photo">
            <Image
              src="/assets/photos/prewedding-burgundy-traditional.jpg"
              alt="Simeon and Janet in burgundy traditional wedding attire"
              width={720}
              height={790}
              sizes="(min-width: 900px) 420px, 80vw"
            />
          </div>
          <Phone
            src={screen("luxe-card")}
            alt="Simeon and Janet's Luxe invitation"
            className="lp-phone--small lp-first__phone"
            sizes="200px"
          />
        </Reveal>
        <Reveal className="lp-first__copy" delay={0.08}>
          <p className="lp-kicker">The first yes</p>
          <h2 className="lp-title" id="vows-first-title">
            A real celebration,
            <br />
            <em>built here first.</em>
          </h2>
          <p className="lp-first__names">Simeon &amp; Janet</p>
          <p className="lp-first__place">Ibadan · 20 February 2027 · Luxe</p>
          <p className="lp-lede">
            The first VOWS invitation: a velvet envelope sealed in gold, their story, their
            countdown and every reply in one link. Every VOWS invitation starts with a real story.
            Yours is next.
          </p>
          <div className="lp-actions">
            <a className="lp-btn lp-btn--wine" href={INVITATION_BASE}>
              Open their invitation <Icon name="arrow" size={16} />
            </a>
            <Link className="lp-link" href="/new">
              Start yours <Icon name="arrow" size={14} />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function SectionHead({
  kicker,
  title,
  lede,
  align = "left",
  light = false,
  id,
}: {
  kicker: ReactNode;
  title: ReactNode;
  lede?: ReactNode;
  align?: "left" | "center";
  light?: boolean;
  id?: string;
}) {
  return (
    <Reveal
      className={`lp-section-head lp-section-head--${align}${light ? " lp-section-head--light" : ""}`}
    >
      <p className="lp-kicker">{kicker}</p>
      <h2 className="lp-title" id={id}>
        {title}
      </h2>
      {lede && <p className="lp-lede">{lede}</p>}
    </Reveal>
  );
}

function HowItWorks() {
  return (
    <section
      className="lp-section lp-section--wine"
      id="how-it-works"
      aria-labelledby="vows-how-title"
    >
      <div className="lp-wrap">
        <SectionHead
          id="vows-how-title"
          kicker="How it works"
          title={
            <>
              From first idea to live in <em>four steps.</em>
            </>
          }
          lede="No forms to send and no waiting on a designer. You build it, preview it and go live yourself."
          light
        />

        <div className="lp-steps">
          {steps.map((step, index) => (
            <Reveal key={step.number} className="lp-step" delay={index * 0.06}>
              <span className="lp-step__number">{step.number}</span>
              <h3>{step.title}</h3>
              <p>{step.copy}</p>
            </Reveal>
          ))}
        </div>

        <Reveal className="lp-inline-cta lp-inline-cta--light">
          <p>Want the full experience before you commit?</p>
          <a className="lp-link lp-link--light" href={INVITATION_BASE}>
            Open a real VOWS invitation <Icon name="arrow" size={15} />
          </a>
        </Reveal>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section className="lp-section" id="faq" aria-labelledby="vows-faq-title">
      <div className="lp-wrap lp-faq-wrap">
        <SectionHead
          id="vows-faq-title"
          kicker="Questions"
          title={
            <>
              Questions couples <em>ask first.</em>
            </>
          }
          lede="Questions? Chat with us on WhatsApp. We answer personally."
        />
        <div className="lp-faq">
          {faqs.map((faq) => (
            <details key={faq.q} className="lp-faq__item">
              <summary>
                <span>{faq.q}</span>
                <span className="lp-faq__mark" aria-hidden="true" />
              </summary>
              <p>{faq.a}</p>
            </details>
          ))}
        </div>
        <Reveal className="lp-inline-cta">
          <p>Still deciding?</p>
          <a className="lp-link" href={CONTACT_WHATSAPP} target="_blank" rel="noreferrer">
            Chat with us on WhatsApp <Icon name="whatsapp" size={16} />
          </a>
        </Reveal>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="lp-final" aria-labelledby="vows-final-title">
      <div className="lp-final__watermark" aria-hidden="true">
        VOWS
      </div>
      <div className="lp-final__orb" aria-hidden="true" />
      <div className="lp-wrap lp-final__inner">
        <Reveal>
          <p className="lp-kicker lp-kicker--gold">The next chapter</p>
          <h2 id="vows-final-title">
            Your wedding deserves more than an <em>ordinary</em> invitation.
          </h2>
          <p className="lp-lede lp-lede--light">
            Give your guests something they will remember. Start with the invitation, and let the
            rest of the day follow.
          </p>
          <div className="lp-actions">
            <Link className="lp-btn lp-btn--gold" href="/new">
              Create your invitation <Icon name="arrow" size={17} />
            </Link>
            <a className="lp-btn lp-btn--light-outline" href={INVITATION_BASE}>
              View a live invitation
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function MarketingFooter() {
  return (
    <footer className="lp-footer">
      <div className="lp-wrap lp-footer__top">
        <div className="lp-footer__brand">
          <Wordmark light />
          <p>Digital wedding invitations for modern love.</p>
          <a href={CONTACT_WHATSAPP} target="_blank" rel="noreferrer">
            WhatsApp VOWS <Icon name="arrow" size={14} />
          </a>
        </div>
        <div className="lp-footer__col">
          <p>Explore</p>
          <Link href="/#experience">Experience</Link>
          <Link href="/#templates">Pricing</Link>
          <a href={INVITATION_BASE}>Live invitation</a>
        </div>
        <div className="lp-footer__col">
          <p>Company</p>
          <Link href="/#founding-invitation">About VOWS</Link>
          <Link href="/#how-it-works">How it works</Link>
          <Link href="/#faq">FAQ</Link>
          <a href={CONTACT_WHATSAPP} target="_blank" rel="noreferrer">
            Contact
          </a>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </div>
      </div>
      <div className="lp-wrap lp-footer__bottom">
        <span>© VOWS. Made for modern love.</span>
      </div>
    </footer>
  );
}

const FALLBACK_PRICES: Prices = { essential: "₦10,000", signature: "₦20,000", luxe: "₦35,000" };

/** The page title comes from the root layout's metadata; prices come from the database. */
export function LandingPage({ prices = FALLBACK_PRICES }: { prices?: Prices }) {
  return (
    <div className="lp">
      <MarketingNav />
      <main>
        <Hero from={prices.essential} />
        <Promises />
        <Experience />
        <Designs />
        <Templates prices={prices} />
        <FirstYes />
        <HowItWorks />
        <Faq />
        <FinalCta />
      </main>
      <MarketingFooter />
    </div>
  );
}
