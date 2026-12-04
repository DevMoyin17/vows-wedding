import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell, authLinkClass } from "@/features/auth/AuthShell";
import { OnboardingNote } from "@/features/onboarding/OnboardingNote";
import { Alert, SignInForm } from "@/features/auth/forms";
import { safeNext } from "@/lib/auth/validation";

export const metadata: Metadata = { title: "Sign in" };

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

/** Messages that arrive in the URL: after sign-out, from an email link, … */
function Banner({ query }: { query: Record<string, string | string[] | undefined> }) {
  if (one(query.link) === "expired")
    return (
      <Alert tone="error" clear={["link", "signedout"]}>
        That link has expired. Sign in, or ask for a new one.
      </Alert>
    );
  if (one(query.link) === "invalid")
    return (
      <Alert tone="notice" clear={["link", "signedout"]}>
        That link opened in a different browser or was already used. If you have just verified your
        email, sign in below.
      </Alert>
    );
  if (one(query.signedout))
    return (
      <Alert tone="notice" clear={["link", "signedout"]}>
        You have signed out.
      </Alert>
    );
  return null;
}

async function WithQuery({ searchParams }: PageProps<"/signin">) {
  const query = await searchParams;
  const next = safeNext(one(query.next));
  return (
    <div className="space-y-5">
      <Banner query={query} />
      <OnboardingNote />
      <SignInForm next={next} />
      <p className="text-center text-sm text-muted">
        New to VOWS?{" "}
        <Link
          href={next === "/dashboard" ? "/signup" : `/signup?next=${encodeURIComponent(next)}`}
          className={authLinkClass}
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}

export default function SignInPage(props: PageProps<"/signin">) {
  return (
    <AuthShell title="Welcome back" lede="Sign in to continue with your invitation.">
      <Suspense fallback={<SignInForm next="/dashboard" />}>
        <WithQuery {...props} />
      </Suspense>
    </AuthShell>
  );
}
