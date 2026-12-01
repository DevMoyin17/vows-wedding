import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell, authLinkClass } from "@/features/auth/AuthShell";
import { ResendVerificationForm } from "@/features/auth/forms";
import { pendingEmail } from "@/lib/auth/pending-email";

export const metadata: Metadata = { title: "Check your email" };

async function Address() {
  const email = await pendingEmail();
  return email ? (
    <>
      We sent a link to <strong className="font-semibold text-ink">{email}</strong>.
    </>
  ) : (
    <>We sent you a link.</>
  );
}

export default function CheckEmailPage() {
  return (
    <AuthShell
      title="Check your email"
      lede={
        <>
          <Suspense fallback="We sent you a link.">
            <Address />
          </Suspense>{" "}
          Open it on this device to verify your email and continue.
        </>
      }
      footer={
        <>
          Wrong address?{" "}
          <Link href="/signup" className={authLinkClass}>
            Start again
          </Link>
        </>
      }
    >
      <div className="space-y-6">
        <ul className="space-y-2 text-sm leading-relaxed text-muted">
          <li>• It can take a minute to arrive.</li>
          <li>• Look in your spam or promotions folder.</li>
          <li>• The link works once and expires after an hour.</li>
        </ul>
        <ResendVerificationForm next="/dashboard" />
      </div>
    </AuthShell>
  );
}
