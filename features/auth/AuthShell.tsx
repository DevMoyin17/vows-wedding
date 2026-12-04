import Image from "next/image";
import Link from "next/link";
import { BrandMark } from "@/features/brand/BrandMark";

/**
 * The frame around every sign-in page: a photograph and a line of copy on
 * wide screens, the form alone on phones.
 */
export function AuthShell({
  title,
  lede,
  children,
  footer,
}: {
  title: React.ReactNode;
  lede?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <aside className="relative hidden overflow-hidden bg-plum lg:block" aria-hidden="true">
        <Image
          src="/assets/photos/prewedding-burgundy-traditional.jpg"
          alt=""
          fill
          sizes="50vw"
          className="object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-plum via-plum/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-12 xl:p-16">
          <p className="font-display text-4xl leading-tight text-cream xl:text-5xl">
            Every love story deserves an <em className="text-gold-soft">extraordinary</em>{" "}
            invitation.
          </p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-cream/70">
            Design it, personalise it and share it in one link. Pay only when you go live.
          </p>
        </div>
      </aside>

      <main className="flex flex-col px-5 py-8 sm:px-10 lg:px-16">
        <Link
          href="/"
          className="inline-flex items-center font-display text-2xl tracking-[0.3em] text-ink"
          aria-label="VOWS home"
        >
          <BrandMark size={30} className="mr-2.5" />
          VOWS<span className="text-wine">.</span>
        </Link>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="font-display text-4xl leading-tight font-medium text-ink sm:text-5xl">
            {title}
          </h1>
          {lede && <p className="mt-3 text-base leading-relaxed text-muted">{lede}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 text-center text-sm text-muted">{footer}</div>}
        </div>
      </main>
    </div>
  );
}

export const authLinkClass =
  "font-semibold text-wine underline decoration-wine/30 underline-offset-4 hover:decoration-wine";
