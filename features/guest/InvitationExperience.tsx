"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MotionConfig, useReducedMotion } from "framer-motion";
import type { InvitationView } from "@/lib/invitation/view";
import { themeStyle } from "@/lib/invitation/theme";
import { Confetti } from "./components/Confetti";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { ExploreMenu } from "./components/ExploreMenu";
import { RsvpDock } from "./components/RsvpDock";
import { ScrollProgress } from "./components/ScrollProgress";
import { TopBar } from "./components/TopBar";
import { InvitationProvider, useInvitation, type GuestInfo } from "./context";
import { invitationBase, pathFor, sceneFromPath, type SceneNumber } from "./lib/routes";
import { buildSections, mainSections, sectionFor } from "./lib/sections";
import { sound } from "./lib/sound";
import { Scene01Entrance3D } from "./scenes/Scene01Entrance3D";
import { Scene01EntranceCard } from "./scenes/Scene01EntranceCard";
import { Scene02Card } from "./scenes/Scene02Card";
import { Scene03SaveDate } from "./scenes/Scene03SaveDate";
import { Scene04Letters } from "./scenes/Scene04Letters";
import { Scene06Details } from "./scenes/Scene06Details";
import { Scene07Gallery } from "./scenes/Scene07Gallery";
import { Scene08Rsvp } from "./scenes/Scene08Rsvp";
import { Scene09Closing } from "./scenes/Scene09Closing";

/**
 * The invitation experience for one couple.
 * - `/i/<slug>` is the opening envelope.
 * - Opening it moves to the invitation itself, a single continuous page
 *   starting at `/i/<slug>/the-couple` and ending at `/with-love`.
 * - A shared section URL still opens the envelope first for a new guest
 *   session, then lands on the requested section; `/rsvp` skips the envelope.
 */
export function InvitationExperience({
  view,
  guest,
  initialScene,
  base,
  preview = false,
}: {
  view: InvitationView;
  guest: GuestInfo | null;
  initialScene: SceneNumber;
  /** Where the section URLs live; "/i/<slug>" unless previewing a draft. */
  base?: string;
  /** The couple previewing their draft (dashboard). */
  preview?: boolean;
}) {
  const value = useMemo(
    () => ({
      view,
      guest,
      base: base ?? invitationBase(view.slug),
      sections: buildSections(view.features, view.dates.short),
      preview,
    }),
    [view, guest, base, preview],
  );

  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary names={view.couple.names}>
        <InvitationProvider value={value}>
          <Experience initialScene={initialScene} />
        </InvitationProvider>
      </ErrorBoundary>
    </MotionConfig>
  );
}

type Boot = {
  /** The scene in the URL when the page loaded. */
  initial: SceneNumber;
  /** A section to restore after the envelope opens (0 = none). */
  pendingTarget: SceneNumber | 0;
  /** The device can render the 3D envelope (WebGL2). */
  webgl: boolean;
};

function supportsWebGL2(): boolean {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

/** The 3D entrance is the desktop experience, even if capability detection is flaky. */
function isDesktopViewport(): boolean {
  try {
    return window.matchMedia("(min-width: 1024px)").matches;
  } catch {
    return false;
  }
}

/**
 * Browser-only decisions (session storage, WebGL, the live URL) are made after
 * mount. The server and the first client render both show the empty opening
 * page, so hydration always matches.
 */
function Experience({ initialScene }: { initialScene: SceneNumber }) {
  const { view, base, sections, preview } = useInvitation();
  // The opening link (/i/<slug>) is drawn on the server, so a guest sees the
  // names and the envelope before any JavaScript runs. Everything else waits
  // for the browser.
  const [boot, setBoot] = useState<Boot | null>(() =>
    initialScene === 1 && view.features.opening
      ? { initial: 1, pendingTarget: 0, webgl: view.features.cinematicEntrance }
      : null,
  );

  // start fetching the 3D envelope while the page hydrates
  if (typeof window !== "undefined" && view.features.cinematicEntrance) {
    void import("./three/envelope/EnvelopeCanvas");
  }

  useEffect(() => {
    sound.configure(view.features.music ? (view.content.music?.src ?? null) : null);
  }, [view.features.music, view.content.music?.src]);

  useEffect(() => {
    let initial = sceneFromPath(window.location.pathname, base);
    if (initial === 1 && initialScene !== 1) initial = initialScene;
    if (initial !== 1 && !sectionFor(sections, initial)) initial = 2;
    // Essential has no opening: its link lands straight on the invitation
    if (initial === 1 && !view.features.opening) initial = 2;

    let pendingTarget: SceneNumber | 0 = 0;
    if (initial > 1 && initial !== 8 && view.features.opening) {
      pendingTarget = initial;
      try {
        // the couple editing a section lands on it, not on the opening
        if (preview || window.sessionStorage.getItem("vows:opened") === "1") pendingTarget = 0;
      } catch {
        /* storage blocked: still show the envelope first */
      }
    }

    // the 3D envelope is a Luxe feature; other tiers get the plain opening.
    // Desktop always gets the 3D scene: a false negative from capability
    // detection must not drop a Luxe invitation back to the gatefold card.
    const next: Boot = {
      initial,
      pendingTarget,
      webgl: view.features.cinematicEntrance && (isDesktopViewport() || supportsWebGL2()),
    };
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time browser-only boot decision
    setBoot((prev) =>
      prev &&
      prev.initial === next.initial &&
      prev.pendingTarget === next.pendingTarget &&
      prev.webgl === next.webgl
        ? prev
        : next,
    );
  }, [
    base,
    initialScene,
    sections,
    view.features.cinematicEntrance,
    view.features.opening,
    preview,
  ]);

  if (!boot) return <main className="opening-page" />;
  return <Invitation key={`${boot.initial}-${boot.pendingTarget}-${boot.webgl}`} boot={boot} />;
}

function Invitation({ boot }: { boot: Boot }) {
  const { view, base, sections } = useInvitation();
  const reduced = useReducedMotion();
  const { initial, pendingTarget } = boot;
  const MAIN_SECTIONS = useMemo(() => mainSections(sections), [sections]);

  const [mode, setMode] = useState<"opening" | "invitation">(
    initial === 1 || pendingTarget > 0 ? "opening" : "invitation",
  );
  const [active, setActive] = useState<SceneNumber>(
    pendingTarget !== 0 ? pendingTarget : initial === 1 ? 2 : initial,
  );
  const [menuOpen, setMenuOpen] = useState(false);
  // confetti for a few seconds after the guest opens the envelope
  const [celebrate, setCelebrate] = useState(false);
  const endCelebration = useCallback(() => setCelebrate(false), []);
  const activeRef = useRef<SceneNumber>(active);
  const ready = useRef(initial > 1);
  const initialised = useRef(false);
  const suppressSpy = useRef(false);
  const settling = useRef(initial > 1);
  const navigated = useRef(false);
  const scrollRaf = useRef(0);

  // Keep the date out of the tab title until the invitation is opened.
  useEffect(() => {
    document.title =
      mode === "opening"
        ? `${view.couple.names} · You are invited`
        : `${view.couple.names} · ${view.dates.long.replace(/^[A-Za-z]+, /, "")}`;
  }, [mode, view.couple.names, view.dates.long]);

  const stopScroll = useCallback(() => {
    if (scrollRaf.current) window.cancelAnimationFrame(scrollRaf.current);
    scrollRaf.current = 0;
    suppressSpy.current = false;
  }, []);

  /** A short, consistent glide: native smooth scrolling is too slow over long pages. */
  const glideTo = useCallback(
    (targetY: number) => {
      window.cancelAnimationFrame(scrollRaf.current);
      if (reduced) {
        window.scrollTo(0, targetY);
        return;
      }

      const startY = window.scrollY;
      const distance = targetY - startY;
      if (Math.abs(distance) < 2) {
        window.scrollTo(0, targetY);
        return;
      }

      suppressSpy.current = true;
      const started = performance.now();
      const duration = 680;

      const tick = (now: number) => {
        const t = Math.min(1, (now - started) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        window.scrollTo(0, startY + distance * eased);
        if (t < 1) {
          scrollRaf.current = window.requestAnimationFrame(tick);
        } else {
          scrollRaf.current = 0;
          suppressSpy.current = false;
        }
      };

      scrollRaf.current = window.requestAnimationFrame(tick);
    },
    [reduced],
  );

  /** Move to the opening envelope page. */
  const showEnvelope = useCallback(() => {
    const path = pathFor(1, base);
    if (window.location.pathname !== path) {
      window.history.pushState(null, "", path + window.location.search);
    }
    setMenuOpen(false);
    stopScroll();
    setMode("opening");
    setActive(2);
    activeRef.current = 2;
    ready.current = true;
    settling.current = false;
    window.scrollTo(0, 0);
  }, [base, stopScroll]);

  /** Leave the envelope for the invitation page. */
  const openInvitation = useCallback(() => {
    const target: SceneNumber = pendingTarget !== 0 && !initialised.current ? pendingTarget : 2;
    try {
      window.sessionStorage.setItem("vows:opened", "1");
    } catch {
      /* storage blocked: the page still opens */
    }

    const path = pathFor(target, base);
    if (window.location.pathname !== path) {
      window.history.pushState(null, "", path + window.location.search);
    }

    setMenuOpen(false);
    stopScroll();
    setMode("invitation");
    setCelebrate(true);
    activeRef.current = target;
    setActive(target);
    navigated.current = false;
    suppressSpy.current = false;
    window.scrollTo(0, 0);
  }, [base, pendingTarget, stopScroll]);

  const go = useCallback(
    (
      n: SceneNumber,
      { push = false, smooth = true }: { push?: boolean; smooth?: boolean } = {},
    ) => {
      if (n === 1) {
        // without an opening, "back to the start" is the top of the invitation
        if (view.features.opening) {
          showEnvelope();
          return;
        }
        n = 2;
      }

      const section = sectionFor(sections, n);
      if (!section) return;
      navigated.current = true;
      settling.current = false;
      setMenuOpen(false);
      activeRef.current = n;
      setActive(n);

      const path = pathFor(n, base);
      if (window.location.pathname !== path) {
        const url = path + window.location.search;
        if (push) window.history.pushState(null, "", url);
        else window.history.replaceState(null, "", url);
      }

      const el = document.getElementById(section.id);
      if (!el) return;
      const targetY = el.getBoundingClientRect().top + window.scrollY;
      if (smooth) glideTo(targetY);
      else {
        stopScroll();
        window.scrollTo(0, targetY);
      }
    },
    [base, glideTo, sections, showEnvelope, stopScroll, view.features.opening],
  );

  /* Stop an in-flight glide if the guest takes over. */
  useEffect(() => {
    const cancel = () => {
      if (scrollRaf.current) stopScroll();
    };
    window.addEventListener("wheel", cancel, { passive: true });
    window.addEventListener("touchstart", cancel, { passive: true });
    window.addEventListener("keydown", cancel);
    return () => {
      window.removeEventListener("wheel", cancel);
      window.removeEventListener("touchstart", cancel);
      window.removeEventListener("keydown", cancel);
    };
  }, [stopScroll]);

  useEffect(
    () => () => {
      if (scrollRaf.current) window.cancelAnimationFrame(scrollRaf.current);
    },
    [],
  );

  /* A shared /our-story or /the-couple link still opens the envelope first for
     a new guest session; the requested section is restored after opening. */
  useEffect(() => {
    if (pendingTarget > 0 && window.location.pathname !== pathFor(1, base)) {
      window.history.replaceState(null, "", pathFor(1, base) + window.location.search);
    }
  }, [base, pendingTarget]);

  /* Land on the right section when opening a shared /our-story or /rsvp link.
     Re-align once fonts/dynamic sections settle, unless the guest takes over. */
  useEffect(() => {
    if (mode !== "invitation") return undefined;
    if (initialised.current) {
      ready.current = true;
      return undefined;
    }
    initialised.current = true;

    if (initial <= 1) {
      ready.current = true;
      return undefined;
    }

    const section = sectionFor(sections, initial);
    let userMoved = false;
    const markMoved = () => {
      userMoved = true;
      settling.current = false;
    };

    const jump = () => {
      if (userMoved || navigated.current || !section) return;
      const el = document.getElementById(section.id);
      if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY);
    };

    const first = window.setTimeout(() => {
      jump();
      ready.current = true;
    }, 120);
    const settle = window.setTimeout(jump, 700);
    const finish = window.setTimeout(() => {
      if (userMoved || navigated.current) return;
      jump();
      settling.current = false;
      window.dispatchEvent(new Event("scroll"));
    }, 1200);

    // Images, fonts and the RSVP card can change the page height after the
    // first jump. Re-align until the guest starts interacting.
    const observer =
      "ResizeObserver" in window
        ? new ResizeObserver(() => {
            if (!userMoved && !navigated.current) jump();
          })
        : null;
    const pageEl = document.querySelector(".page");
    if (observer && pageEl) observer.observe(pageEl);

    const options = { passive: true, once: true } as const;
    window.addEventListener("wheel", markMoved, options);
    window.addEventListener("touchstart", markMoved, options);
    window.addEventListener("keydown", markMoved, { once: true });
    window.addEventListener("pointerdown", markMoved, { once: true });
    void document.fonts?.ready.then(jump);

    return () => {
      window.clearTimeout(first);
      window.clearTimeout(settle);
      window.clearTimeout(finish);
      observer?.disconnect();
      window.removeEventListener("wheel", markMoved);
      window.removeEventListener("touchstart", markMoved);
      window.removeEventListener("keydown", markMoved);
      window.removeEventListener("pointerdown", markMoved);
    };
  }, [initial, mode, sections]);

  /* Scroll spy: keep the URL and navigation in sync with the invitation page. */
  useEffect(() => {
    if (mode !== "invitation") return undefined;

    let frame = 0;
    let timer = 0;

    const update = () => {
      if (!ready.current || suppressSpy.current || settling.current) return;
      const marker = window.innerHeight * 0.4;
      let current: SceneNumber = 2;

      for (const section of MAIN_SECTIONS) {
        const el = document.getElementById(section.id);
        if (el && el.getBoundingClientRect().top <= marker) current = section.n;
      }

      if (current === activeRef.current) return;
      activeRef.current = current;
      setActive(current);

      const path = pathFor(current, base);
      if (window.location.pathname !== path) {
        window.history.replaceState(null, "", path + window.location.search);
      }
    };

    const onScroll = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    timer = window.setTimeout(update, 250);

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [MAIN_SECTIONS, base, mode]);

  /* Back / forward between the envelope and invitation sections. */
  useEffect(() => {
    const onPop = () => {
      const n = sceneFromPath(window.location.pathname, base);
      navigated.current = true;
      settling.current = false;
      stopScroll();

      if (n === 1) {
        setMode("opening");
        activeRef.current = 2;
        setActive(2);
        ready.current = true;
        window.scrollTo(0, 0);
        return;
      }

      const section = sectionFor(sections, n);
      if (!section) return;
      setMode("invitation");
      activeRef.current = n;
      setActive(n);
      ready.current = true;

      // Wait for the invitation page to mount when coming from the envelope.
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          const el = document.getElementById(section.id);
          if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY);
        });
      });
    };

    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [base, sections, stopScroll]);

  const details = useCallback(() => go(6), [go]);
  const rsvp = useCallback(() => go(8, { push: true }), [go]);
  const replay = useCallback(
    () => (view.features.opening ? showEnvelope() : go(2, { push: true })),
    [go, showEnvelope, view.features.opening],
  );
  const navigate = useCallback((n: SceneNumber) => go(n, { push: true }), [go]);

  if (mode === "opening") {
    return (
      <main
        className={`opening-page opening-page--${view.template.slug}`}
        style={themeStyle(view.content.theme)}
        data-couple-colours={view.content.theme?.accent ? "" : undefined}
      >
        {view.features.cinematicEntrance ? (
          <Scene01Entrance3D onOpened={openInvitation} webgl={boot.webgl} />
        ) : (
          <Scene01EntranceCard onOpened={openInvitation} />
        )}
      </main>
    );
  }

  const idFor = (n: SceneNumber) => sectionFor(sections, n)?.id;
  const dateId = idFor(3);
  const storyId = idFor(4);
  const galleryId = idFor(7);
  const rsvpId = idFor(8);
  // the couple may switch replies off: then no RSVP section and no buttons to it
  const replies = view.features.rsvp;

  return (
    <div className={view.template.pageClass} style={themeStyle(view.content.theme)}>
      <ScrollProgress />
      {celebrate && <Confetti onDone={endCelebration} />}

      <TopBar
        active={active}
        showRsvp={replies && active !== 8}
        onExplore={() => setMenuOpen(true)}
        onNavigate={navigate}
        onRsvp={rsvp}
      />

      <main className="page">
        <div id={idFor(2)} data-section="2" className="page-section">
          <Scene02Card onNext={details} onRsvp={rsvp} />
        </div>

        {dateId && (
          <div id={dateId} data-section="3" className="page-section">
            <Scene03SaveDate />
          </div>
        )}

        {storyId && (
          <div id={storyId} data-section="4" className="page-section">
            <Scene04Letters />
          </div>
        )}

        <div id={idFor(6)} data-section="6" className="page-section">
          <Scene06Details />
        </div>

        {galleryId && (
          <div id={galleryId} data-section="7" className="page-section">
            <Scene07Gallery />
          </div>
        )}

        {rsvpId && (
          <div id={rsvpId} data-section="8" className="page-section">
            <Scene08Rsvp onDetails={details} onNext={details} />
          </div>
        )}

        <div id={idFor(9)} data-section="9" className="page-section">
          <Scene09Closing onDetails={details} onReplay={replay} />
        </div>
      </main>

      <ExploreMenu
        open={menuOpen}
        active={active}
        onClose={() => setMenuOpen(false)}
        onNavigate={navigate}
      />

      {replies && <RsvpDock visible={active > 2 && active < 8} onRsvp={rsvp} />}
    </div>
  );
}
