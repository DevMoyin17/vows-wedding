import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell, authLinkClass } from "@/features/auth/AuthShell";
import { OnboardingNote } from "@/features/onboarding/OnboardingNote";
import { SignUpForm } from "@/features/auth/forms";
import { safeNext } from "@/lib/auth/validation";

export const metadata: Metadata = { title: "Create your account" };

async function WithQuery({ searchParams }: PageProps<"/signup">) {
  const query = await searchParams;
  return (
    <>
      <OnboardingNote />
      <SignUpForm next={safeNext(typeof query.next === "string" ? query.next : undefined)} />
    </>
  );
}

export default function SignUpPage(props: PageProps<"/signup">) {
  return (
    <AuthShell
      title="Create your account"
      lede="Save your invitation and come back to it any time. Creating and previewing is free."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/signin" className={authLinkClass}>
            Sign in
          </Link>
        </>
      }
    >
      <Suspense fallback={<SignUpForm next="/dashboard" />}>
        <WithQuery {...props} />
      </Suspense>
    </AuthShell>
  );
}
